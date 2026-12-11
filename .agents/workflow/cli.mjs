#!/usr/bin/env node
// `./wf <command> [args]`: maps a command name to a script in this folder and runs it with the same arguments,
// exiting with its code. `./wf help` (or no arguments) lists the commands; an unknown command lists them and
// exits 2. A leading `--` is dropped, so `./wf push -- --dry-run` still works for anyone used to npm's form.
// `./wf selftest` runs the kit's own tests (tests/) under the fixture config (WF_CONFIG), so the code under test
// does not read this repo's settings; the few tests that check this repo's own files (config.json's check steps,
// .claude/settings.json) read them on purpose. It ends with a `wf selftest: N tests passed, M failed` line and
// fails when no test ran.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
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
  // A second reporter writes TAP to a temp file, for its `# pass N` / `# fail N` totals: the closing count line
  // is the proof `./wf check`'s workflow step looks for, and a run of no tests fails.
  const tapDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wf-selftest-'));
  const tapFile = path.join(tapDir, 'report.tap');
  try {
    const result = spawnSync(
      process.execPath,
      ['--test', '--test-reporter=dot', '--test-reporter-destination=stdout', '--test-reporter=tap', `--test-reporter-destination=${tapFile}`, ...files],
      { stdio: 'inherit', env: { ...process.env, WF_CONFIG: path.join(testsDir, 'fixtures', 'config.json') } },
    );
    const tap = fs.existsSync(tapFile) ? fs.readFileSync(tapFile, 'utf8') : '';
    const total = (label) => Number(tap.match(new RegExp(`^# ${label} (\\d+)$`, 'm'))?.[1] ?? 0);
    // Node reports a file that defines no tests as one passing test named by its path: that is not a test run.
    const emptyFiles = files.filter((file) => tap.split('\n').some((line) => /^ok \d+ - /.test(line) && line.replace(/^ok \d+ - /, '') === file)).length;
    const [passed, failed] = [total('pass') - emptyFiles, total('fail')];
    if (passed + failed === 0) {
      console.error('wf selftest: no tests ran');
      return 1;
    }
    console.log(`wf selftest: ${passed} tests passed, ${failed} failed`);
    return result.status ?? 1;
  } finally {
    fs.rmSync(tapDir, { recursive: true, force: true });
  }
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
