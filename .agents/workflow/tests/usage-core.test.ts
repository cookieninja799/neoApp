import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, it, expect, beforeAll, afterAll } from './_jest.mjs';
import {
  formatUsageReport,
  grokUsage,
  interactiveOnlyUsage,
  usageReportJson,
  type CommandOutcome,
} from '../usage-core.ts';

const USAGE_SCRIPT = fileURLToPath(new URL('../usage.mjs', import.meta.url));

// Shape of `grok usage --json`.
const GROK_JSON = JSON.stringify({
  status: 'ok',
  plan: 'Pro',
  period: 'monthly',
  usedPercent: 34.62222222222222,
  resetsAt: '2026-12-15T16:41:20Z',
  payAsYouGo: { mode: 'limited', usedCents: 2008, limitCents: 2000 },
  partialFailure: null,
});

const ok = (stdout: string): CommandOutcome => ({ kind: 'exited', code: 0, stdout, stderr: '' });

describe('grokUsage', () => {
  it('reports the monthly remaining percent and reset from `grok usage --json`', () => {
    const usage = grokUsage(ok(GROK_JSON));
    expect(usage.status).toBe('ok');
    expect(usage.plan).toBe('Pro');
    expect(usage.quotas).toEqual([{ name: 'monthly', remainingPercent: 65.4, resetsAt: '2026-12-15T16:41:20Z' }]);
    expect(usage.payAsYouGo).toEqual({ usedCents: 2008, limitCents: 2000, remainingCents: 0 });
  });

  it('clamps remaining to zero when the plan is over its limit', () => {
    const usage = grokUsage(ok(JSON.stringify({ status: 'ok', plan: 'Pro', period: 'monthly', usedPercent: 104 })));
    expect(usage.quotas?.[0].remainingPercent).toBe(0);
  });

  it('is unavailable, with how to check, when grok is not installed', () => {
    const usage = grokUsage({ kind: 'not-found' });
    expect(usage.status).toBe('unavailable');
    expect(usage.reason).toMatch(/not installed/);
    expect(usage.howToCheck).toBe('install `grok`, then run `grok usage`');
  });

  it('is unavailable when the probe times out', () => {
    const usage = grokUsage({ kind: 'timeout', afterMs: 8000 });
    expect(usage.status).toBe('unavailable');
    expect(usage.reason).toMatch(/timed out after 8s/);
  });

  it('is unavailable when grok exits non-zero, quoting its first stderr line', () => {
    const usage = grokUsage({ kind: 'exited', code: 1, stdout: '', stderr: 'Not logged in\nmore\n' });
    expect(usage.status).toBe('unavailable');
    expect(usage.reason).toBe('grok usage exited 1: Not logged in');
  });

  it('is unavailable when the JSON is not readable or reports an error status', () => {
    expect(grokUsage(ok('not json')).reason).toMatch(/unreadable/);
    expect(grokUsage(ok(JSON.stringify({ status: 'error', message: 'leader down' }))).reason).toMatch(/leader down/);
    expect(grokUsage(ok(JSON.stringify({ status: 'ok' }))).reason).toMatch(/unreadable/);
  });

  it('keeps a partial failure as a note', () => {
    const json = JSON.stringify({ status: 'ok', plan: 'Pro', period: 'monthly', usedPercent: 10, partialFailure: 'pay-as-you-go unavailable' });
    expect(grokUsage(ok(json)).note).toMatch(/pay-as-you-go unavailable/);
  });
});

describe('interactiveOnlyUsage', () => {
  it('states Claude is unavailable and says to type /usage', () => {
    const usage = interactiveOnlyUsage('claude', ok('2.1.334 (Claude Code)\n'));
    expect(usage).toMatchObject({ provider: 'claude', status: 'unavailable', version: '2.1.334 (Claude Code)' });
    expect(usage.reason).toMatch(/no non-interactive usage command/);
    expect(usage.howToCheck).toMatch(/\/usage/);
  });

  it('states Codex is unavailable the same way and says to type /status', () => {
    const usage = interactiveOnlyUsage('codex', ok('codex-cli 0.1.0\n'));
    expect(usage).toMatchObject({ provider: 'codex', status: 'unavailable', version: 'codex-cli 0.1.0' });
    expect(usage.reason).toMatch(/no non-interactive usage command/);
    expect(usage.howToCheck).toMatch(/codex.*\/status/);
  });

  it('states Antigravity is unavailable and says to type /usage in agy', () => {
    const usage = interactiveOnlyUsage('antigravity', ok('1.5.21\n'));
    expect(usage.howToCheck).toMatch(/agy.*\/usage/);
  });

  it('says not installed when the CLI is missing', () => {
    const usage = interactiveOnlyUsage('claude', { kind: 'not-found' });
    expect(usage.reason).toMatch(/not installed/);
    expect(usage.howToCheck).toMatch(/^install `claude`, then open `claude`/);
    expect(interactiveOnlyUsage('codex', { kind: 'not-found' }).howToCheck).toMatch(/^install `codex`, then open `codex`/);
  });
});

describe('formatUsageReport', () => {
  it('prints one line per provider, exact numbers for grok and the how-to-check for the others', () => {
    const text = formatUsageReport([
      grokUsage(ok(GROK_JSON)),
      interactiveOnlyUsage('claude', ok('2.1.334 (Claude Code)')),
      interactiveOnlyUsage('codex', ok('codex-cli 0.1.0')),
      interactiveOnlyUsage('antigravity', ok('1.5.21')),
    ]);
    const lines = text.trimEnd().split('\n');
    expect(lines).toHaveLength(5);
    expect(lines[1]).toMatch(/^grok\s+Pro: monthly 65\.4% left \(resets 2026-12-15 16:41 UTC\); pay-as-you-go \$0\.00 left of \$20\.00$/);
    expect(lines[2]).toMatch(/^claude\s+unavailable \(no non-interactive usage command; check: .*\/usage.*\)$/);
    expect(lines[3]).toMatch(/^codex\s+unavailable \(/);
    expect(lines[4]).toMatch(/^antigravity\s+unavailable \(/);
  });
});

describe('usageReportJson', () => {
  it('wraps providers with a timestamp', () => {
    const json = usageReportJson([grokUsage(ok(GROK_JSON))], new Date('2026-12-01T12:00:00Z'));
    expect(json.generatedAt).toBe('2026-12-01T12:00:00.000Z');
    expect(json.providers[0].provider).toBe('grok');
  });
});

describe('usage.mjs (CLI)', () => {
  let binDir: string;

  beforeAll(() => {
    binDir = fs.mkdtempSync(path.join(os.tmpdir(), 'usage-bin-'));
    const stub = (name: string, body: string) => {
      const file = path.join(binDir, name);
      fs.writeFileSync(file, `#!/bin/sh\n${body}\n`);
      fs.chmodSync(file, 0o755);
    };
    // Builtins only, and PATH below is just this folder: a real agy on the machine must not be found.
    stub('grok', `printf '%s\\n' '${GROK_JSON}'`);
    stub('claude', 'echo "2.1.334 (Claude Code)"');
    stub('codex', 'echo "codex-cli 0.1.0"');
    // agy is left out, so its probe sees a missing binary.
  });

  afterAll(() => fs.rmSync(binDir, { recursive: true, force: true }));

  const run = (...args: string[]) =>
    spawnSync(process.execPath, [USAGE_SCRIPT, ...args], {
      encoding: 'utf8',
      env: { ...process.env, PATH: binDir },
    });

  it('prints the human summary', () => {
    const r = run();
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/grok\s+Pro: monthly 65\.4% left/);
    expect(r.stdout).toMatch(/claude\s+unavailable/);
    expect(r.stdout).toMatch(/codex\s+unavailable/);
    expect(r.stdout).toMatch(/antigravity\s+unavailable \(agy not installed/);
  });

  it('prints JSON with --json', () => {
    const r = run('--json');
    expect(r.status).toBe(0);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.providers.map((p: { provider: string }) => p.provider)).toEqual(['grok', 'claude', 'codex', 'antigravity']);
    expect(parsed.providers[0].quotas[0].remainingPercent).toBe(65.4);
  });
});
