import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, beforeEach, describe, expect, it } from './_jest.mjs';
import {
  exitCodeFor,
  needsDependencies,
  parseBaselineArgs,
  planRemoval,
} from '../baseline-core.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE_CONFIG = path.join(HERE, 'fixtures', 'config.json');

const TMP = '/tmp/session/scratchpad';
const CREATED = `${TMP}/baseline-a1B2c3`;

describe('planRemoval', () => {
  it('removes the worktree it created this run, under the temp directory and named baseline-*', () => {
    expect(planRemoval({ target: CREATED, created: CREATED, tmpdir: TMP })).toEqual({
      ok: true,
      steps: [
        { git: ['worktree', 'remove', '--force', CREATED] },
        { removeDir: CREATED },
        { git: ['worktree', 'prune'] },
      ],
    });
  });

  it('accepts a temp directory given with a trailing slash', () => {
    expect(planRemoval({ target: CREATED, created: CREATED, tmpdir: `${TMP}/` }).ok).toBe(true);
  });

  const refused: [string, { target: string; created: string | null; tmpdir: string }][] = [
    ['a sibling checkout of the repo', { target: '/srv/u/example-repo-feature', created: CREATED, tmpdir: TMP }],
    [
      'a worktree next to the repo, even if it were the created path',
      {
        target: '/srv/u/projects/example-repo-x',
        created: '/srv/u/projects/example-repo-x',
        tmpdir: TMP,
      },
    ],
    ['a relative path', { target: 'baseline-a1B2c3', created: 'baseline-a1B2c3', tmpdir: TMP }],
    ['a path outside the temp directory', { target: '/var/tmp/baseline-a1B2c3', created: '/var/tmp/baseline-a1B2c3', tmpdir: TMP }],
    ['a path nested deeper in the temp directory', { target: `${TMP}/x/baseline-a1B2c3`, created: `${TMP}/x/baseline-a1B2c3`, tmpdir: TMP }],
    ['a path with .. segments', { target: `${CREATED}/../example-repo`, created: `${CREATED}/../example-repo`, tmpdir: TMP }],
    ['a temp-dir path not named baseline-*', { target: `${TMP}/trunk-wt`, created: `${TMP}/trunk-wt`, tmpdir: TMP }],
    ['baseline- with no suffix', { target: `${TMP}/baseline-`, created: `${TMP}/baseline-`, tmpdir: TMP }],
    ['the temp directory itself', { target: TMP, created: TMP, tmpdir: TMP }],
    ['another baseline-* path than the one created this run', { target: `${TMP}/baseline-zzzzzz`, created: CREATED, tmpdir: TMP }],
    ['any path when nothing was created this run', { target: CREATED, created: null, tmpdir: TMP }],
    ['a relative temp directory', { target: 'tmp/baseline-a1B2c3', created: 'tmp/baseline-a1B2c3', tmpdir: 'tmp' }],
  ];

  it.each(refused)('refuses %s without any step', (_label, input) => {
    const result = planRemoval(input);
    expect(result.ok).toBe(false);
    expect(result).not.toHaveProperty('steps');
    if (!result.ok) expect(result.reason).toMatch(/\S/);
  });
});

describe('parseBaselineArgs', () => {
  it('takes everything after the script as the command', () => {
    expect(parseBaselineArgs(['git', 'log', '-1', '--format=%H'])).toEqual({
      ok: true,
      command: ['git', 'log', '-1', '--format=%H'],
    });
  });

  it('drops one leading -- separator', () => {
    expect(parseBaselineArgs(['--', 'make', 'test', '--', '-k', 'x'])).toEqual({
      ok: true,
      command: ['make', 'test', '--', '-k', 'x'],
    });
  });

  it('refuses an empty command with the usage line', () => {
    const result = parseBaselineArgs([]);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/\.\/wf baseline <command/);
    expect(parseBaselineArgs(['--']).ok).toBe(false);
  });
});

describe('needsDependencies', () => {
  it('skips node_modules for a git command', () => {
    expect(needsDependencies(['git', 'log'])).toBe(false);
    expect(needsDependencies(['/usr/bin/git', 'log'])).toBe(false);
  });

  it('links node_modules for anything else', () => {
    expect(needsDependencies(['make', 'eval'])).toBe(true);
    expect(needsDependencies(['npx', 'vitest', 'x'])).toBe(true);
    expect(needsDependencies(['bash', '-c', 'git log'])).toBe(true);
  });
});

describe('exitCodeFor', () => {
  it('passes the command exit code through', () => {
    expect(exitCodeFor({ code: 0, signal: null })).toBe(0);
    expect(exitCodeFor({ code: 3, signal: null })).toBe(3);
  });

  it('maps a signal to 128 + its number', () => {
    expect(exitCodeFor({ code: null, signal: 'SIGINT' })).toBe(130);
    expect(exitCodeFor({ code: null, signal: 'SIGTERM' })).toBe(143);
  });
});

// End to end: baseline.mjs against a throwaway repo, with TMPDIR pointed at a fresh directory.

const SCRIPT = path.resolve(HERE, '..', 'baseline.mjs');
const GIT_ENV = ['GIT_DIR', 'GIT_INDEX_FILE', 'GIT_WORK_TREE'];

function cleanEnv(extra: Record<string, string> = {}): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env, WF_CONFIG: FIXTURE_CONFIG, ...extra };
  for (const key of GIT_ENV) delete env[key];
  return env;
}

function git(cwd: string, ...args: string[]): string {
  const r = spawnSync('git', args, { cwd, env: cleanEnv(), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')} (in ${cwd}): ${r.stderr || r.stdout}`);
  return (r.stdout ?? '').trim();
}

describe('baseline.mjs end to end', () => {
  let root: string;
  let repo: string;
  let tmp: string;
  let trunkHead: string;

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'baseline-e2e-'));
    repo = path.join(root, 'example-repo');
    tmp = path.join(root, 'scratchpad');
    fs.mkdirSync(repo);
    fs.mkdirSync(tmp);

    git(repo, 'init', '-q');
    git(repo, 'symbolic-ref', 'HEAD', 'refs/heads/main');
    fs.writeFileSync(path.join(repo, '.gitignore'), 'node_modules\n');
    fs.writeFileSync(path.join(repo, 'file.txt'), 'trunk\n');
    git(repo, 'add', '.');
    git(repo, '-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-q', '-m', 'on trunk');
    trunkHead = git(repo, 'rev-parse', 'main');

    // The caller sits on another branch, one commit ahead, so a baseline that ran here would print the wrong hash.
    git(repo, 'switch', '-q', '-c', 'feature');
    fs.writeFileSync(path.join(repo, 'file.txt'), 'feature\n');
    git(repo, '-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-q', '-am', 'on feature');

    fs.mkdirSync(path.join(repo, 'node_modules'));
    fs.writeFileSync(path.join(repo, 'node_modules', 'marker'), 'keep me\n');
  });

  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  function runSync(command: string[]) {
    return spawnSync(process.execPath, [SCRIPT, ...command], {
      cwd: repo,
      env: cleanEnv({ TMPDIR: tmp }),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  }

  function expectNoTrace(worktreesBefore: string) {
    expect(git(repo, 'worktree', 'list')).toBe(worktreesBefore);
    expect(fs.readdirSync(tmp)).toEqual([]);
    expect(fs.readFileSync(path.join(repo, 'node_modules', 'marker'), 'utf8')).toBe('keep me\n');
  }

  it("prints the trunk's head, exits 0 and leaves no worktree", () => {
    const before = git(repo, 'worktree', 'list');
    const res = runSync(['git', 'log', '-1', '--format=%H']);
    expect(res.stderr).not.toMatch(/refus/i);
    expect(res.status).toBe(0);
    expect(res.stdout.trim()).toBe(trunkHead);
    expectNoTrace(before);
  });

  it("exits with the command's non-zero code, through the linked node_modules, and still cleans up", () => {
    const before = git(repo, 'worktree', 'list');
    const res = runSync([
      process.execPath,
      '-e',
      "const fs = require('fs'); process.exit(fs.readFileSync('node_modules/marker', 'utf8') === 'keep me\\n' && fs.readFileSync('file.txt', 'utf8') === 'trunk\\n' ? 3 : 4)",
    ]);
    expect(res.status).toBe(3);
    expectNoTrace(before);
  });

  it('runs without node_modules when the main checkout has none', () => {
    fs.rmSync(path.join(repo, 'node_modules'), { recursive: true });
    const before = git(repo, 'worktree', 'list');
    const res = runSync([process.execPath, '-e', "process.exit(require('fs').existsSync('node_modules') ? 4 : 0)"]);
    expect(res.status).toBe(0);
    expect(git(repo, 'worktree', 'list')).toBe(before);
    expect(fs.readdirSync(tmp)).toEqual([]);
  });

  it('prints the usage line and creates nothing when no command is given', () => {
    const before = git(repo, 'worktree', 'list');
    const res = runSync([]);
    expect(res.status).toBe(2);
    expect(res.stderr).toMatch(/\.\/wf baseline <command/);
    expectNoTrace(before);
  });

  it('says to run it from a checkout of this repo when there is no trunk branch', () => {
    const other = path.join(root, 'empty');
    fs.mkdirSync(other);
    git(other, 'init', '-q');
    const res = spawnSync(process.execPath, [SCRIPT, 'git', 'log'], { cwd: other, env: cleanEnv({ TMPDIR: tmp }), encoding: 'utf8' });
    expect(res.status).toBe(2);
    expect(res.stderr).toMatch(/run this from a checkout of this repo/);
  });

  it('cleans up and exits 130 when interrupted', async () => {
    const before = git(repo, 'worktree', 'list');
    const child = spawn(
      process.execPath,
      [SCRIPT, process.execPath, '-e', 'setInterval(() => {}, 1000)'],
      { cwd: repo, env: cleanEnv({ TMPDIR: tmp }), stdio: ['ignore', 'pipe', 'pipe'] },
    );
    let stderr = '';
    child.stderr.on('data', (chunk) => (stderr += chunk));
    const exited = new Promise<number | null>((resolve) => child.on('exit', (code) => resolve(code)));

    // Wait until the command is running inside the baseline worktree.
    const deadline = Date.now() + 10000;
    while (!/running in /.test(stderr)) {
      if (Date.now() > deadline) throw new Error(`baseline never started the command: ${stderr}`);
      await new Promise((r) => setTimeout(r, 50));
    }
    await new Promise((r) => setTimeout(r, 200));
    child.kill('SIGINT');

    expect(await exited).toBe(130);
    expectNoTrace(before);
  }, 20000);
});
