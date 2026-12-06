#!/usr/bin/env node
// `./wf pull`: fast-forward the current branch from the remote with the same borrowed credentials as `preflight` and
// `push` (git-remote.mjs: prompts off, a timeout, and the Windows Git Credential Manager in WSL when WSL git
// has no helper of its own; plain git credentials elsewhere).
// In order:
//   1. refuse on a detached HEAD or a dirty tree (untracked files count);
//   2. run `git pull --ff-only <remote> <current branch>` through `remoteGit`; stop if diverged, never rebase or merge;
//   3. report the old and new commit and commit count, and warn to reinstall dependencies when a lockfile changed.
// Exit 0 when pulled (or already up to date), 1 when refused or failed, 2 on a bad argument.

import { spawnSync } from 'node:child_process';

import { remoteGit } from './git-remote.mjs';
import { decidePullResult, isDivergedError, treeRefusal } from './pull-decision.ts';
import { repoRoot as defaultRepoRoot } from './repo-root.mjs';
import { REMOTE } from './settings.mjs';

const PULL_TIMEOUT_MS = 60000;

const args = process.argv.slice(2).filter((a) => a !== '--');
if (args.length) {
  console.error(`pull: unknown argument ${args.join(' ')} (./wf pull takes no flags)`);
  process.exit(2);
}

const repoRoot = defaultRepoRoot();

function git(gitArgs) {
  const r = spawnSync('git', gitArgs, { cwd: repoRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  return { ok: r.status === 0, out: (r.stdout ?? '').trim(), err: (r.stderr ?? '').trim() };
}

const line = (level, name, detail) => console.log(`${level.padEnd(4)}  ${name}: ${detail}`);

function stop(reason) {
  console.log(`Pull refused: ${reason}`);
  process.exit(1);
}

// ---- 1. branch and tree ----

const branch = git(['branch', '--show-current']).out || undefined;
// Raw stdout: an empty porcelain listing means clean, untracked files included.
const clean = git(['status', '--porcelain=v1', '--untracked-files=normal']).out === '';
const refused = treeRefusal({ branch, clean });
if (refused) stop(refused.reason);
line('OK', 'branch', `${branch}, clean`);

// ---- 2. pull (--ff-only) ----

const beforeFull = git(['rev-parse', 'HEAD']).out;
const before = git(['rev-parse', '--short', 'HEAD']).out;

const pulled = await remoteGit(repoRoot, ['pull', '--ff-only', REMOTE, branch], PULL_TIMEOUT_MS);
const pullOutput = `${pulled.stdout}${pulled.stderr}`.trim();
if (pulled.timedOut) {
  line('FAIL', `pull ${REMOTE}`, `no answer after ${PULL_TIMEOUT_MS / 1000}s (probably a hidden login prompt)`);
  stop(`git pull gave no answer after ${PULL_TIMEOUT_MS / 1000}s (probably a hidden login prompt).`);
}
if (!pulled.ok) {
  if (isDivergedError(pullOutput)) {
    line('FAIL', `pull ${REMOTE}`, `diverged from ${REMOTE}/${branch} (fast-forward not possible)`);
    const decision = decidePullResult({ branch, clean, diverged: true, before, after: before, commits: 0, changedFiles: [] });
    if (decision.action === 'refuse') stop(decision.reason);
  }
  const detail = pullOutput.split(/\r?\n/).filter(Boolean).pop() || 'no output';
  line('FAIL', `pull ${REMOTE}`, detail);
  stop(`git pull failed: ${detail}`);
}
line('OK', `pull ${REMOTE}`, `${(pulled.ms / 1000).toFixed(1)}s via ${pulled.via}`);

// ---- 3. summary and lockfile note ----

const afterFull = git(['rev-parse', 'HEAD']).out;
const after = git(['rev-parse', '--short', 'HEAD']).out;
const moved = Boolean(beforeFull && afterFull && beforeFull !== afterFull);
const commits = moved ? Number(git(['rev-list', '--count', `${beforeFull}..${afterFull}`]).out) || 0 : 0;
const changedFiles = moved
  ? git(['diff', '--name-only', `${beforeFull}..${afterFull}`]).out.split(/\r?\n/).filter(Boolean)
  : [];

const decision = decidePullResult({ branch, clean, diverged: false, before, after, commits, changedFiles });
if (decision.action === 'refuse') stop(decision.reason);
for (const note of decision.notes) line('WARN', 'deps', note);
console.log(decision.summary);
