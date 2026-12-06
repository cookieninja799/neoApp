#!/usr/bin/env node
// `./wf baseline <command...>`: runs a command against a throwaway worktree of the trunk, so a builder can compare
// its branch with the trunk (a baseline eval, a test run) without making and force-removing a worktree by hand.
// Creates a detached worktree of the trunk in a fresh `baseline-<random>` directory inside os.tmpdir() (the caller's
// scratchpad when TMPDIR points there), symlinks the main checkout's node_modules when it has one (unless the
// command is git), runs the command there with stdout and stderr passed through, and exits with its code. The
// worktree is always removed afterwards (success, failure, SIGINT) with `git worktree remove --force` and
// `git worktree prune`. It takes no path argument: the only path it removes is the one it created, a rule held in
// baseline-core.ts.

import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  BASELINE_PREFIX,
  BASELINE_REF,
  exitCodeFor,
  needsDependencies,
  parseBaselineArgs,
  planRemoval,
} from './baseline-core.ts';

const log = (line) => process.stderr.write(`baseline: ${line}\n`);

function git(cwd, args) {
  return spawnSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

/** The main checkout's node_modules (a linked worktree shares its git common dir with the main checkout). */
function mainNodeModules(cwd) {
  const res = git(cwd, ['rev-parse', '--git-common-dir']);
  if (res.status !== 0) return null;
  const commonDir = path.resolve(cwd, res.stdout.trim());
  return path.join(path.dirname(commonDir), 'node_modules');
}

const parsed = parseBaselineArgs(process.argv.slice(2));
if (!parsed.ok) {
  log(parsed.message);
  process.exit(2);
}
const { command } = parsed;
const cwd = process.cwd();
const tmpdir = path.resolve(os.tmpdir());

const head = git(cwd, ['rev-parse', '--verify', '--quiet', `${BASELINE_REF}^{commit}`]);
if (head.status !== 0) {
  log(`no ${BASELINE_REF} branch here (${cwd}); run this from a checkout of this repo.`);
  process.exit(2);
}

let interrupted = null;
let child = null;
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  process.on(signal, () => {
    interrupted ??= signal;
    if (child && child.exitCode === null && child.signalCode === null) child.kill(signal);
  });
}

let created = null;
let linkedNodeModules = null;

function cleanup() {
  if (created === null) return;
  const plan = planRemoval({ target: created, created, tmpdir });
  if (!plan.ok) {
    log(`refusing to remove ${created}: ${plan.reason}`);
    return;
  }
  // Unlink our node_modules symlink first, so nothing below can reach the main checkout's packages.
  if (linkedNodeModules) fs.rmSync(linkedNodeModules, { force: true });
  for (const step of plan.steps) {
    if ('removeDir' in step) {
      fs.rmSync(step.removeDir, { recursive: true, force: true });
      continue;
    }
    const res = git(cwd, step.git);
    if (res.status !== 0 && fs.existsSync(created)) log(`git ${step.git.join(' ')}: ${res.stderr.trim()}`);
  }
}

function runCommand(dir) {
  return new Promise((resolve) => {
    child = spawn(command[0], command.slice(1), { cwd: dir, stdio: 'inherit' });
    child.on('error', (error) => {
      log(`could not start ${command[0]}: ${error.message}`);
      resolve(127);
    });
    child.on('exit', (code, signal) => resolve(exitCodeFor({ code, signal })));
  });
}

let exitCode = 1;
try {
  created = fs.mkdtempSync(path.join(tmpdir, BASELINE_PREFIX));
  const add = git(cwd, ['worktree', 'add', '--detach', '--quiet', created, BASELINE_REF]);
  if (add.status !== 0) throw new Error(`git worktree add failed: ${add.stderr.trim()}`);

  if (needsDependencies(command)) {
    const source = mainNodeModules(cwd);
    if (source && fs.existsSync(source)) {
      linkedNodeModules = path.join(created, 'node_modules');
      fs.symlinkSync(source, linkedNodeModules, 'dir');
    }
  }

  if (interrupted) {
    exitCode = exitCodeFor({ code: null, signal: interrupted });
  } else {
    log(`running in ${created} (${BASELINE_REF} at ${head.stdout.trim().slice(0, 7)}): ${command.join(' ')}`);
    exitCode = await runCommand(created);
    if (interrupted && exitCode === 0) exitCode = exitCodeFor({ code: null, signal: interrupted });
  }
} catch (error) {
  log(error instanceof Error ? error.message : String(error));
  exitCode = 1;
} finally {
  cleanup();
}
process.exit(exitCode);
