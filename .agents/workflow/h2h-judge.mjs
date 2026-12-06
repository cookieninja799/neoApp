#!/usr/bin/env node
// `./wf h2h:judge`: map two builds onto neutral branches and write a blinded judge prompt.
//   ./wf h2h:judge --ticket 03 --build opus=h2h-03-opus --build neon=h2h-03-neon \
//     --worktree opus=/path/to/worktree --worktree neon=/path/to/other
// A coin flip (`--flip 1` forces the second --build onto Build A) assigns `h2h-<ticket>-a` and `h2h-<ticket>-b`,
// then `git branch -f` points those names at the source commits. The key, which records the harness, the source
// branch and any worktree, is `h2h-<ticket>-key.json` in the common git dir (`git rev-parse --git-common-dir`,
// the main `.git`, not a linked worktree's private one: that path names the worktree, and `git worktree remove`
// would delete the key). The prompt is `h2h-<ticket>-judge.md` beside it and never receives those names. It tells
// the judge to read files with `git show <branch>:<path>`. Stdout prints the two paths and nothing else.
// If either neutral branch or the key already exists, the command stops before moving either branch unless `--force`.
// Pure logic: h2h-judge-core.ts.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { assignSides, judgePrompt, keyText, parseH2hArgs } from './h2h-judge-core.ts';

function fail(message) {
  console.error(`h2h-judge: ${message}`);
  process.exit(1);
}

function git(args) {
  const result = spawnSync('git', args, { encoding: 'utf8' });
  if (result.error) throw new Error(result.error.message);
  if (result.status !== 0) {
    const detail = (result.stderr || result.stdout || '').trim();
    throw new Error(detail || `git ${args.join(' ')} failed`);
  }
  return (result.stdout || '').trim();
}

function gitCommonDir() {
  // Same resolution as dispatch.mjs: a relative common dir is from the cwd; an absolute one stands as it is.
  const dir = git(['rev-parse', '--git-common-dir']);
  if (!dir) throw new Error('git rev-parse --git-common-dir returned nothing');
  return path.resolve(dir);
}

function refExists(name) {
  const result = spawnSync('git', ['show-ref', '--verify', '--quiet', `refs/heads/${name}`], { encoding: 'utf8' });
  if (result.error) throw new Error(result.error.message);
  if (result.status === 0) return true;
  if (result.status === 1) return false;
  const detail = (result.stderr || result.stdout || '').trim();
  throw new Error(detail || `git show-ref --verify refs/heads/${name} failed`);
}

let parsed;
try {
  parsed = parseH2hArgs(process.argv.slice(2));
} catch (error) {
  fail(error.message);
}

let assignment;
try {
  const flip = parsed.flip === null ? Math.random() < 0.5 : parsed.flip;
  assignment = assignSides(parsed.ticket, parsed.builds, flip);
} catch (error) {
  fail(error.message);
}

let prompt;
try {
  prompt = judgePrompt(assignment);
} catch (error) {
  fail(error.message);
}

try {
  const dir = gitCommonDir();
  const promptPath = path.join(dir, `h2h-${assignment.ticket}-judge.md`);
  const keyPath = path.join(dir, `h2h-${assignment.ticket}-key.json`);
  const tipA = git(['rev-parse', '--verify', `${assignment.a.branch}^{commit}`]);
  const tipB = git(['rev-parse', '--verify', `${assignment.b.branch}^{commit}`]);
  if (!parsed.force) {
    const present = [];
    if (refExists(assignment.a.neutral)) present.push(assignment.a.neutral);
    if (refExists(assignment.b.neutral)) present.push(assignment.b.neutral);
    if (fs.existsSync(keyPath)) present.push(path.basename(keyPath));
    if (present.length > 0) {
      const verb = present.length === 1 ? 'already exists' : 'already exist';
      throw new Error(`${present.join(' and ')} ${verb}; pass --force to replace`);
    }
  }
  git(['branch', '-f', assignment.a.neutral, tipA]);
  git(['branch', '-f', assignment.b.neutral, tipB]);
  fs.writeFileSync(keyPath, keyText(assignment));
  fs.writeFileSync(promptPath, prompt);
  process.stdout.write(`prompt: ${promptPath}\nkey: ${keyPath}\n`);
} catch (error) {
  fail(error.message);
}
