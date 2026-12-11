import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, beforeEach, describe, expect, it } from './_jest.mjs';
import { COMMANDS } from '../cli.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const KIT = path.resolve(HERE, '..');
// In the kit the shim sits beside workflow/; installed, it is at the repo root, two folders up.
const WF_SHIM = [path.resolve(KIT, '..', 'wf'), path.resolve(KIT, '..', '..', 'wf')].find((p) => fs.existsSync(p)) ?? path.resolve(KIT, '..', 'wf');

const STUB = 'console.log(JSON.stringify({ file: import.meta.url.split("/").pop(), args: process.argv.slice(2) }));\nprocess.exit(Number(process.env.STUB_EXIT ?? 0));\n';
const FILES = Object.entries(COMMANDS).filter(([, [file]]) => file !== undefined) as [string, [string, string]][];

describe('./wf', () => {
  let root: string;
  let folder: string;

  beforeEach(() => {
    // A copy of the layout the kit installs into: <repo>/wf and <repo>/.agents/workflow/{cli.mjs, scripts}.
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'wf-cli-'));
    folder = path.join(root, '.agents', 'workflow');
    fs.mkdirSync(folder, { recursive: true });
    fs.copyFileSync(path.join(KIT, 'cli.mjs'), path.join(folder, 'cli.mjs'));
    fs.copyFileSync(path.join(KIT, 'package.json'), path.join(folder, 'package.json'));
    for (const [, [file]] of FILES) fs.writeFileSync(path.join(folder, file), STUB);
    fs.copyFileSync(WF_SHIM, path.join(root, 'wf'));
    fs.chmodSync(path.join(root, 'wf'), 0o755);
  });
  afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

  const cli = (args: string[], env: Record<string, string> = {}) => {
    // Inside `node --test` this variable makes a nested `node --test` run its file as a plain script.
    const base = { ...process.env };
    delete base.NODE_TEST_CONTEXT;
    return spawnSync(process.execPath, [path.join(folder, 'cli.mjs'), ...args], { encoding: 'utf8', env: { ...base, ...env } });
  };

  it('lists every command with a line each on `help` and with no arguments', () => {
    for (const args of [['help'], []]) {
      const r = cli(args);
      expect(r.status).toBe(0);
      expect(r.stdout).toContain('usage: ./wf <command>');
      for (const name of Object.keys(COMMANDS)) {
        expect(r.stdout.split('\n').some((line) => line.trim().startsWith(`${name} `))).toBe(true);
      }
    }
  });

  it('knows these commands', () => {
    expect(Object.keys(COMMANDS).sort()).toEqual(
      [
        'balance', 'baseline', 'check', 'check:agents', 'check:plans', 'dispatch', 'h2h:judge', 'help', 'hooks', 'land', 'plan:next',
        'pre-commit', 'preflight', 'pull', 'push', 'selftest', 'usage', 'worktree:deps',
      ].sort(),
    );
  });

  it('maps each command to a script that exists in the kit', () => {
    for (const [name, [file]] of FILES) {
      expect(fs.existsSync(path.join(KIT, file))).toBe(true);
      expect(name).toMatch(/^[a-z0-9:-]+$/);
    }
  });

  it('prints the list and exits 2 for an unknown command', () => {
    const r = cli(['nope']);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('wf: unknown command nope');
    expect(r.stderr).toContain('usage: ./wf <command>');
    expect(r.stderr).toContain('push');
  });

  it('does not treat an inherited property name as a command', () => {
    expect(cli(['constructor']).status).toBe(2);
    expect(cli(['toString']).status).toBe(2);
  });

  it.each(FILES.map(([name, [file]]) => [name, file]))('runs %s as %s', (name, file) => {
    const r = cli([name]);
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout)).toEqual({ file, args: [] });
  });

  it('passes the arguments through', () => {
    const r = cli(['land', 'feature/x', '--dry-run']);
    expect(JSON.parse(r.stdout)).toEqual({ file: 'land.mjs', args: ['feature/x', '--dry-run'] });
  });

  it('drops one leading -- so the old npm form still works', () => {
    expect(JSON.parse(cli(['push', '--', '--dry-run']).stdout).args).toEqual(['--dry-run']);
    expect(JSON.parse(cli(['baseline', '--', 'git', 'log']).stdout).args).toEqual(['git', 'log']);
    expect(JSON.parse(cli(['baseline', 'echo', '--', 'x']).stdout).args).toEqual(['echo', '--', 'x']);
  });

  it('exits with the script exit code', () => {
    expect(cli(['check'], { STUB_EXIT: '0' }).status).toBe(0);
    expect(cli(['check'], { STUB_EXIT: '1' }).status).toBe(1);
    expect(cli(['check'], { STUB_EXIT: '7' }).status).toBe(7);
  });

  describe('selftest', () => {
    const setUpTests = (testBody: string) => {
      const tests = path.join(folder, 'tests');
      fs.mkdirSync(path.join(tests, 'fixtures'), { recursive: true });
      fs.writeFileSync(path.join(tests, 'fixtures', 'config.json'), '{}');
      fs.writeFileSync(path.join(tests, 'a.test.mjs'), testBody);
    };

    it('runs the tests in tests/ under the fixture config', () => {
      setUpTests(
        "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\n" +
          "test('sees the fixture config', () => { assert.ok(process.env.WF_CONFIG.endsWith('tests/fixtures/config.json')); });\n",
      );
      const r = cli(['selftest'], { WF_CONFIG: '/not/this' });
      expect(r.status).toBe(0);
      // The dot reporter prints one dot per passing test; the test itself asserts on WF_CONFIG.
      expect(r.stdout).toContain('.');
      // The closing count is what `./wf check`'s workflow step takes as proof that tests ran.
      expect(r.stdout.trimEnd().split('\n').pop()).toBe('wf selftest: 1 tests passed, 0 failed');
    });

    it('exits non-zero when a test fails', () => {
      setUpTests("import { test } from 'node:test';\ntest('breaks', () => { throw new Error('boom'); });\n");
      const r = cli(['selftest']);
      expect(r.status).toBe(1);
      expect(r.stdout).toContain('wf selftest: 0 tests passed, 1 failed');
    });

    it('fails when the test files hold no tests', () => {
      setUpTests('// no tests here\n');
      const r = cli(['selftest']);
      expect(r.status).toBe(1);
      expect(r.stderr).toContain('wf selftest: no tests ran');
    });

    it('says so when there are no tests', () => {
      const r = cli(['selftest']);
      expect(r.status).toBe(1);
      expect(r.stderr).toContain('no tests found');
    });
  });

  describe('the sh shim', () => {
    const sh = (args: string[], env: Record<string, string> = {}) =>
      spawnSync('sh', [path.join(root, 'wf'), ...args], { cwd: os.tmpdir(), encoding: 'utf8', env: { ...process.env, ...env } });

    it('finds cli.mjs from its own folder, whatever the working directory, and passes arguments and exit code through', () => {
      const r = sh(['pull', 'a b', '--x'], { STUB_EXIT: '4' });
      expect(r.status).toBe(4);
      expect(JSON.parse(r.stdout)).toEqual({ file: 'pull.mjs', args: ['a b', '--x'] });
    });

    it('lists the commands on help', () => {
      expect(sh(['help']).stdout).toContain('usage: ./wf <command>');
    });

    it('says Node 22.18 is needed, and exits 1, when node cannot run TypeScript', () => {
      const bin = path.join(root, 'bin');
      fs.mkdirSync(bin);
      fs.writeFileSync(path.join(bin, 'node'), '#!/bin/sh\nif [ "$1" = "--version" ]; then echo v18.0.0; exit 0; fi\nexit 1\n', { mode: 0o755 });
      const r = sh(['help'], { PATH: `${bin}:/usr/bin:/bin` });
      expect(r.status).toBe(1);
      expect(r.stderr).toContain('Node v18.0.0');
      expect(r.stderr).toContain('22.18');
    });
  });
});

// The main PC runs git 2.25, which has no `git init -b` / `--initial-branch` (git 2.28): a test that needs a
// branch name runs `git init`, then `git symbolic-ref HEAD refs/heads/<name>`.
describe("the kit's tests on git 2.25", () => {
  it('never pass -b or --initial-branch to git init, nor set init.defaultBranch', () => {
    const own = path.basename(fileURLToPath(import.meta.url));
    const offending = fs
      .readdirSync(HERE)
      .filter((file) => /\.test\.(ts|mjs)$/.test(file) && file !== own)
      .flatMap((file) =>
        fs
          .readFileSync(path.join(HERE, file), 'utf8')
          .split('\n')
          .map((line, i) => ({ where: `${file}:${i + 1}`, line }))
          .filter(({ line }) => /\binit\b/.test(line) && /(['"\s]-b['"\s]|--initial-branch|init\.defaultBranch)/.test(line)),
      )
      .map(({ where }) => where);
    expect(offending).toEqual([]);
  });
});
