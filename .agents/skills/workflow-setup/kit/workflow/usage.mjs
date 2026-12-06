#!/usr/bin/env node
// `./wf usage` (`--json` for JSON): remaining usage for every provider the chief of staff delegates to.
// Probes Grok (`grok usage --json`), Claude (`claude --version`), Codex (`codex --version`) and Antigravity
// (`agy --version`) in parallel, each with a short timeout. Only Grok exposes its quota outside the TUI; the others
// print `unavailable (...)` with how to check by hand. Always exits 0: a missing number is information, not a failure.
// Pure logic lives in `usage-core.ts`.

import { spawn } from 'node:child_process';

import { PROBES, formatUsageReport, grokUsage, interactiveOnlyUsage, usageReportJson } from './usage-core.ts';

function runProbe({ bin, args, timeoutMs }) {
  return new Promise((resolve) => {
    let child;
    try {
      child = spawn(bin, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (error) {
      resolve({ kind: 'error', message: String(error?.message ?? error) });
      return;
    }
    let stdout = '';
    let stderr = '';
    let settled = false;
    const finish = (outcome) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(outcome);
    };
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      finish({ kind: 'timeout', afterMs: timeoutMs });
    }, timeoutMs);
    child.stdout.on('data', (chunk) => (stdout += chunk));
    child.stderr.on('data', (chunk) => (stderr += chunk));
    child.on('error', (error) =>
      finish(error.code === 'ENOENT' ? { kind: 'not-found' } : { kind: 'error', message: error.message }),
    );
    child.on('close', (code, signal) =>
      finish({ kind: 'exited', code: code ?? (signal ? 128 : 1), stdout, stderr }),
    );
  });
}

const json = process.argv.slice(2).includes('--json');

const [grok, claude, codex, antigravity] = await Promise.all([
  runProbe(PROBES.grok),
  runProbe(PROBES.claude),
  runProbe(PROBES.codex),
  runProbe(PROBES.antigravity),
]);

const usages = [
  grokUsage(grok),
  interactiveOnlyUsage('claude', claude),
  interactiveOnlyUsage('codex', codex),
  interactiveOnlyUsage('antigravity', antigravity),
];

process.stdout.write(json ? `${JSON.stringify(usageReportJson(usages, new Date()), null, 2)}\n` : formatUsageReport(usages));
