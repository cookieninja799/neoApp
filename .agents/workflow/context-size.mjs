#!/usr/bin/env node
// UserPromptSubmit hook. Reads the tail of the hook's transcript, sums the
// last main-chain assistant message's input usage, and prints one line once that sum is past the
// smart zone (`smartZoneTokens` in config.json); a chief-of-staff pane is told to rely on compaction, every
// other role to hand over. Below the threshold, and on any error, it prints
// nothing and exits 0. A hook must never block a prompt.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { Buffer } from 'node:buffer';
import { pathToFileURL } from 'node:url';

import { SMART_ZONE_TOKENS } from './settings.mjs';

const TAIL_BYTES = 256 * 1024;

const USAGE_FIELDS = ['input_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens'];

function inputTokens(usage) {
  if (!usage || typeof usage !== 'object') return null;
  let sum = 0;
  let seen = false;
  for (const field of USAGE_FIELDS) {
    const value = usage[field];
    if (typeof value === 'number' && Number.isFinite(value)) {
      sum += value;
      seen = true;
    }
  }
  return seen ? sum : null;
}

function isCompact(row) {
  return row?.isCompactSummary === true || row?.subtype === 'compact_boundary';
}

function lastAssistantTokens(text) {
  let tokens = null;
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    let row;
    try {
      row = JSON.parse(trimmed);
    } catch {
      continue;
    }
    if (isCompact(row)) {
      tokens = null;
      continue;
    }
    if (row?.type !== 'assistant') continue;
    if (row.isSidechain === true) continue;
    if (row.isApiErrorMessage === true) continue;
    if (row.message?.model === '<synthetic>') continue;
    const tokensHere = inputTokens(row.message?.usage ?? row.usage);
    if (tokensHere == null || tokensHere === 0) continue;
    tokens = tokensHere;
  }
  return tokens;
}

// A chief of staff runs one long session (permissions.md, "Before going away, 2026-12-11"): past the smart
// zone it relies on compaction. Its Herdr pane label starts with "cos" or "chief" (chief-of-staff.md).
const CHIEF_LABEL = /^(cos|chief)/i;

export function isChiefOfStaffLabel(label) {
  return typeof label === 'string' && CHIEF_LABEL.test(label.trim());
}

function paneIsChiefOfStaff() {
  const pane = process.env.HERDR_PANE_ID;
  if (!pane) return false;
  try {
    const out = spawnSync('herdr', ['pane', 'get', pane], { encoding: 'utf8', timeout: 2000 });
    return isChiefOfStaffLabel(JSON.parse(out.stdout)?.result?.pane?.label);
  } catch {
    return false;
  }
}

export function smartZoneLine(tokens, threshold = SMART_ZONE_TOKENS, chief = false) {
  if (tokens == null || tokens <= threshold) return '';
  const rounded = Math.round(tokens / 1000);
  const zone = Math.round(threshold / 1000);
  if (chief) {
    return `Context ~${rounded}k tokens: past the ~${zone}k smart zone. A chief of staff stays: rely on compaction, with the wiki and the lead coordinator's digest as memory; delegate heavy reads (docs/agents/roles/chief-of-staff.md).\n`;
  }
  return `Context ~${rounded}k tokens: past the ~${zone}k smart zone. At the next phase boundary, commit and push, then write the retro and the handoff (docs/agents/roles/chief-of-staff.md).\n`;
}

function readTail(transcriptPath) {
  const fd = fs.openSync(transcriptPath, 'r');
  try {
    const { size } = fs.fstatSync(fd);
    const start = size > TAIL_BYTES ? size - TAIL_BYTES : 0;
    const length = size - start;
    const buf = Buffer.alloc(length);
    if (length > 0) fs.readSync(fd, buf, 0, length, start);
    let text = buf.toString('utf8');
    if (start > 0) {
      const nl = text.indexOf('\n');
      text = nl === -1 ? '' : text.slice(nl + 1);
    }
    return text;
  } finally {
    fs.closeSync(fd);
  }
}

function readStdin() {
  return new Promise((resolve, reject) => {
    let raw = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => {
      raw += chunk;
    });
    process.stdin.on('end', () => resolve(raw));
    process.stdin.on('error', reject);
  });
}

async function main() {
  const raw = await readStdin();
  const input = JSON.parse(raw);
  const transcriptPath = input?.transcript_path;
  if (typeof transcriptPath !== 'string' || transcriptPath.length === 0) return;
  const tokens = lastAssistantTokens(readTail(transcriptPath));
  const line = smartZoneLine(tokens, SMART_ZONE_TOKENS, smartZoneLine(tokens) !== '' && paneIsChiefOfStaff());
  if (line) process.stdout.write(line);
}

const isDirect = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirect) {
  main()
    .catch(() => {})
    .finally(() => {
      process.exitCode = 0;
    });
}
