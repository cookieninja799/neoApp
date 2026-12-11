#!/usr/bin/env node
// `./wf check`: "are the checks green?" in one command. Runs, in order, the plan check (new findings against
// the remote trunk fail, older ones are printed as "already on <remote>/<trunk>"), the agent files check, then
// each repo step from `check.steps` in .agents/workflow/config.json ({ name, cmd, preCommit?, timeoutMinutes?,
// proof? }, `cmd` run through the shell at the repo root, passing when it exits 0 and, with `proof`, prints it). Runs every step even when one fails; prints one summary
// line naming what failed (and, for a repo step, its exit code and the last lines of its output); exits 1 if
// anything failed. The full output of each run is saved to .agents/workflow/check-results/ (gitignored) and the
// summary names the file.
//
// A repo step may set `timeoutMinutes` (default 30): a step that runs longer is killed and fails. It may set
// `proof`, a pattern (multiline) its output must match: a step that exits 0 without printing it fails, so a stub
// in place of the real command cannot pass.
//
// Machine-wide lock: a second check started while one is running prints `waiting for another check (pid N)` and
// waits (lock = mkdir in the OS temp dir; released in `finally` and on SIGINT/SIGTERM; a lock whose pid is gone is
// taken over). `./wf push` runs this check, so it takes the lock too. Logic in check-lock.ts.
//
// Never interactive: every step runs with stdin closed.
//
// `--no-cache` is accepted and ignored: callers (push, land) pass it, and a repo step's cache is its own business.
//
// WF_REPO_ROOT (honoured only for a repo inside the temp dir, see repo-root.mjs) points the check at a fixture repo.

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { acquireCheckLock } from './check-lock.ts';
import { agentsDetail, failureReport, plansDetail, stepResult, summaryLine } from './check-summary.ts';
import { repoRoot } from './repo-root.mjs';
import { CHECK_STEPS, ORIGIN_TRUNK, RESULTS_DIR } from './settings.mjs';
import { ensureWorktreeDeps } from './worktree-deps.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_TIMEOUT_MINUTES = 30;
export const NO_STEPS_NOTE = 'no repo steps configured (check.steps in .agents/workflow/config.json)';

/**
 * Runs one shell command at `cwd`, capturing stdout and stderr together. Resolves with { code, output, timedOut,
 * seconds }; never rejects. A command still running after `timeoutMinutes` is killed (with its children).
 */
export function runShell(cmd, options) {
  return runCommand(cmd, undefined, options);
}

/** `runShell`, or with `args` the program `cmd` run directly (no shell, so no quoting). */
function runCommand(cmd, args, { cwd, env, timeoutMinutes = DEFAULT_TIMEOUT_MINUTES, onOutput = () => {} }) {
  return new Promise((resolve) => {
    const started = Date.now();
    const posix = process.platform !== 'win32';
    const child = spawn(cmd, args ?? [], {
      shell: args === undefined,
      cwd,
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
      detached: posix, // own process group, so a timeout can kill what the shell started too
    });
    let output = '';
    let timedOut = false;
    let done = false;
    // Decoded per stream, so a multi-byte character split across two chunks stays whole.
    const take = (text) => {
      output += text;
      onOutput(text);
    };
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', take);
    child.stderr.on('data', take);
    const finish = (code) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve({ code, output, timedOut, seconds: (Date.now() - started) / 1000 });
    };
    const timer = setTimeout(() => {
      timedOut = true;
      try {
        if (posix) process.kill(-child.pid, 'SIGKILL');
        else spawn('taskkill', ['/pid', String(child.pid), '/T', '/F']);
      } catch { /* already gone */ }
      finish(1);
    }, timeoutMinutes * 60_000);
    child.on('error', (err) => {
      output += `${err.message}\n`;
      finish(1);
    });
    child.on('close', (code, signal) => finish(code ?? (signal ? 1 : 0)));
  });
}

/**
 * Runs a sibling script of this folder with node at `root`, for the plans and agents steps. `WF_REPO_ROOT` makes
 * the script work on the same repo as this check.
 */
function runSibling(root, script, scriptArgs, onOutput) {
  return runCommand(process.execPath, [path.join(HERE, script), ...scriptArgs], {
    cwd: root,
    env: { ...process.env, WF_REPO_ROOT: root },
    timeoutMinutes: DEFAULT_TIMEOUT_MINUTES,
    onOutput,
  });
}

/**
 * The check, without the lock or the log file: the plans step, the agents step, then each repo step, every one run
 * even when an earlier one failed. `runPlans` and `runAgents` are `() => Promise<{ code, output, seconds? }>`
 * (the CLI runs the sibling scripts; tests pass stubs). `log(text)` receives all output as it happens.
 * Returns { ok, results, summary }, where `summary` is the final line for the given `outputFile`.
 */
export async function runCheck({ root, steps = [], runPlans, runAgents, log = () => {}, outputFile = '(no log)' }) {
  const results = [];

  const fixed = [
    { name: 'plans', run: runPlans, detail: plansDetail },
    { name: 'agents', run: runAgents, detail: agentsDetail },
  ];
  for (const step of fixed) {
    log(`\n=== ${step.name}\n`);
    const started = Date.now();
    const r = await step.run();
    results.push({
      name: step.name,
      ok: r.code === 0,
      detail: step.detail(r.output),
      seconds: r.seconds ?? (Date.now() - started) / 1000,
    });
  }

  if (steps.length === 0) log(`\n${NO_STEPS_NOTE}\n`);
  for (const step of steps) {
    log(`\n=== ${step.name}: ${step.cmd}\n`);
    const r = await runShell(step.cmd, { cwd: root, timeoutMinutes: step.timeoutMinutes ?? DEFAULT_TIMEOUT_MINUTES, onOutput: log });
    results.push(stepResult(step.name, { ...r, timeoutMinutes: step.timeoutMinutes ?? DEFAULT_TIMEOUT_MINUTES, proof: step.proof }));
  }

  const report = failureReport(results);
  if (report) log(`\n${report}\n`);
  const summary = summaryLine(results, outputFile);
  log(`\n${summary}\n`);
  return { ok: results.every((r) => r.ok), results, summary };
}

async function main() {
  const root = repoRoot();
  try {
    ensureWorktreeDeps(root, { quietIfNoop: true });
  } catch (error) {
    // Runs before the results log exists, so say plainly why check stopped.
    console.error(`check: worktree:deps failed, no steps ran: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
  // `--no-cache` is accepted and ignored (see the header).
  const resultsDir = path.join(root, RESULTS_DIR);
  fs.mkdirSync(resultsDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const logPath = path.join(resultsDir, `check-${stamp}.log`);
  const outputFile = path.relative(root, logPath).split(path.sep).join('/');
  const logStream = fs.createWriteStream(logPath);
  const write = (text) => {
    process.stdout.write(text);
    logStream.write(text);
  };

  const lock = await acquireCheckLock({ onMessage: (m) => process.stdout.write(m) });
  let outcome;
  try {
    outcome = await runCheck({
      root,
      steps: CHECK_STEPS,
      runPlans: () => runSibling(root, 'check-plans.mjs', ['--baseline', ORIGIN_TRUNK], write),
      runAgents: () => runSibling(root, 'check-agents.mjs', ['--root', root], write),
      log: write,
      outputFile,
    });
  } finally {
    lock.release();
  }
  logStream.end();
  process.exitCode = outcome.ok ? 0 : 1;
}

const isMain = Boolean(process.argv[1]) && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href;
if (isMain) await main();
