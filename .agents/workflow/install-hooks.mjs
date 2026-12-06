#!/usr/bin/env node
// `./wf hooks`: sets core.hooksPath to .githooks so the pre-commit hook is on in this clone. It only sets the
// path when none is set. When core.hooksPath already names another folder it changes nothing and says what to
// do. Outside a git work tree (an archive, a copy without .git) or without git, it says so and does nothing.

import { spawnSync } from 'node:child_process';

import { repoRoot as defaultRepoRoot } from './repo-root.mjs';

const repoRoot = defaultRepoRoot();
const git = (args) => spawnSync('git', args, { cwd: repoRoot, encoding: 'utf8' });

if (git(['rev-parse', '--is-inside-work-tree']).stdout?.trim() !== 'true') {
  console.log('install-hooks: not a git work tree (or no git): the pre-commit hook is not installed.');
} else {
  const current = git(['config', '--get', 'core.hooksPath']).stdout?.trim();
  if (!current) {
    const set = git(['config', 'core.hooksPath', '.githooks']);
    console.log(
      set.status === 0
        ? 'install-hooks: core.hooksPath = .githooks (the pre-commit hook is on).'
        : `install-hooks: couldn't set core.hooksPath: ${set.stderr.trim()}`,
    );
  } else if (current === '.githooks') {
    console.log('install-hooks: core.hooksPath is already .githooks (the pre-commit hook is on).');
  } else {
    console.log(
      `install-hooks: core.hooksPath is already ${current}, so nothing was changed. ` +
        'To keep the plan and agent checks in the commit path, call `./wf pre-commit` from the pre-commit hook in that folder.',
    );
  }
}
