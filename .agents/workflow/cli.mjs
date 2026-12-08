#!/usr/bin/env node
// `./wf <command> [args]`: maps a command name to a script in this folder and runs it with the same arguments,
// exiting with its code. `./wf help` (or no arguments) lists the commands; an unknown command lists them and
// exits 2. A leading `--` is dropped, so `./wf push -- --dry-run` still works for anyone used to npm's form.
// `./wf selftest` runs the kit's own tests (tests/) under the fixture config, so they pass whatever this
// repo's config says.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));

/** command name -> [file in this folder, one-line description] */
export const COMMANDS = {
  preflight: ['preflight.mjs', 'check this machine, the remote and the run schedule before a session'],
  check: ['check.mjs', 'plans, agent files, then the repo steps in config.json (check.steps)'],
  'check:plans': ['check-plans.mjs', 'check the plans folder (--baseline <ref> fails only on new findings)'],
  'check:agents': ['check-agents.mjs', 'check the agent files'],
  'plan:next': ['plan-next-cmd.mjs', 'name the next ticket to build'],
  push: ['push.mjs', 'rebase, check and push the current branch (--dry-run, --force-window)'],
  pull: ['pull.mjs', 'fast-forward the current branch from the remote'],
  land: ['land.mjs', 'land <branch> on the trunk (--dry-run, --continue, --force-window)'],
  dispatch: ['dispatch.mjs', 'start an agent session on a ticket (skips paused rows; --dry-run shows the pick)'],
  balance: ['balance.mjs', 'show running agent load by provider and whether to steer elsewhere'],
  baseline: ['baseline.mjs', 'run a command in a throwaway worktree of the trunk'],
  usage: ['usage.mjs', 'report agent usage'],
  'worktree:deps': ['worktree-deps.mjs', 'get this worktree ready: secrets files and dependencies'],
  'h2h:judge': ['h2h-judge.mjs', 'judge a head-to-head run'],
  'pre-commit': ['pre-commit.mjs', 'run the pre-commit checks on the staged files'],
  hooks: ['install-hooks.mjs', 'set core.hooksPath to .githooks so the pre-commit hook is on'],
  selftest: [undefined, "run the kit's own tests under the fixture config"],
  help: [undefined, 'list the commands'],
};

export function helpText() {
  const width = Math.max(...Object.keys(COMMANDS).map((name) => name.length));
  const rows = Object.entries(COMMANDS).map(([name, [, description]]) => `  ${name.padEnd(width)}  ${description}`);
  return `usage: ./wf <command> [args]\n\ncommands:\n${rows.join('\n')}\n`;
}

function selftest() {
  const testsDir = path.join(HERE, 'tests');
  const files = fs.existsSync(testsDir)
    ? fs.readdirSync(testsDir).filter((f) => /\.test\.(ts|mjs)$/.test(f)).sort().map((f) => path.join(testsDir, f))
    : [];
  if (files.length === 0) {
    console.error(`wf selftest: no tests found in ${testsDir}`);
    return 1;
  }
  const result = spawnSync(process.execPath, ['--test', '--test-reporter=dot', '--test-reporter-destination=stdout', ...files], {
    stdio: 'inherit',
    env: { ...process.env, WF_CONFIG: path.join(testsDir, 'fixtures', 'config.json') },
  });
  return result.status ?? 1;
}

function main(argv) {
  const [name, ...rest] = argv;
  if (name === undefined || name === 'help' || name === '--help' || name === '-h') {
    process.stdout.write(helpText());
    return 0;
  }
  if (!Object.hasOwn(COMMANDS, name)) {
    process.stderr.write(`wf: unknown command ${name}\n\n${helpText()}`);
    return 2;
  }
  if (name === 'selftest') return selftest();
  const args = rest[0] === '--' ? rest.slice(1) : rest;
  const result = spawnSync(process.execPath, [path.join(HERE, COMMANDS[name][0]), ...args], { stdio: 'inherit' });
  if (result.error) {
    process.stderr.write(`wf: could not run ${COMMANDS[name][0]}: ${result.error.message}\n`);
    return 1;
  }
  return result.status ?? 1;
}

const isMain = Boolean(process.argv[1]) && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
if (isMain) process.exitCode = main(process.argv.slice(2));
