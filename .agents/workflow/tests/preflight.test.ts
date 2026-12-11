import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, it, expect, beforeEach, afterEach } from './_jest.mjs';

const SCRIPT = fileURLToPath(new URL('../preflight.mjs', import.meta.url));
const FIXTURE_CONFIG = fileURLToPath(new URL('./fixtures/config.json', import.meta.url));

let dir: string;
let extras: string[];

function git(cwd: string, ...args: string[]) {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(r.stderr || r.stdout);
  return r.stdout.trim();
}

/** A repo with one commit on `main` and the fixture author configured locally. */
function makeRepo(identity = true) {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'preflight-'));
  // No `git init -b`: git 2.25 (the main PC) lacks it.
  git(repo, 'init', '-q');
  git(repo, 'symbolic-ref', 'HEAD', 'refs/heads/main');
  if (identity) {
    git(repo, 'config', 'user.name', 'Test User');
    git(repo, 'config', 'user.email', 'user@example.com');
  }
  fs.writeFileSync(path.join(repo, 'readme.txt'), 'one\n');
  git(repo, 'add', 'readme.txt');
  git(repo, '-c', 'user.name=Test User', '-c', 'user.email=user@example.com', 'commit', '-q', '-m', 'init');
  return repo;
}

function preflight(cwd: string, extraEnv: Record<string, string> = {}) {
  const env: Record<string, string | undefined> = {
    ...process.env,
    WF_CONFIG: FIXTURE_CONFIG,
    // The machine's own git config and environment must not leak into the lines asserted below.
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_NOSYSTEM: '1',
    PREFLIGHT_ENV: 'local',
    ASSIGNMENT_MACHINE: 'test-machine',
    CLAUDE_CODE_REMOTE: undefined,
    CODESPACES: undefined,
    CI: undefined,
    WF_REPO_ROOT: undefined,
    ...extraEnv,
  };
  for (const key of Object.keys(env)) if (env[key] === undefined) delete env[key];
  const r = spawnSync(process.execPath, [SCRIPT], { cwd, encoding: 'utf8', env: env as NodeJS.ProcessEnv });
  return { status: r.status, lines: r.stdout.split('\n').filter(Boolean), stdout: r.stdout, stderr: r.stderr };
}

const line = (lines: string[], name: string) => lines.find((l) => l.slice(6).startsWith(`${name}:`));

beforeEach(() => {
  extras = [];
  dir = makeRepo();
});

afterEach(() => {
  for (const d of [dir, ...extras]) fs.rmSync(d, { recursive: true, force: true });
});

describe('preflight.mjs: a clean repo with no remote', () => {
  it('prints OK lines, INFO for the missing remote, and ends with Preflight OK, exit 0', () => {
    const r = preflight(dir);
    expect(r.status).toBe(0);
    expect(r.lines.at(-1)).toBe('Preflight OK');
    expect(line(r.lines, 'environment')).toMatch(/^OK {4}environment: local \(test-machine\) · host /);
    expect(line(r.lines, 'git identity')).toBe('OK    git identity: Test User');
    expect(line(r.lines, 'fetch origin')).toMatch(/^INFO {2}fetch origin: .*no remote/);
    expect(line(r.lines, 'branch')).toMatch(/^OK {4}branch: main at [0-9a-f]+$/);
    expect(line(r.lines, 'working tree')).toBe('OK    working tree: clean');
    expect(line(r.lines, 'node')).toMatch(/^OK {4}node: v\d+\./);
    expect(r.lines.some((l) => l.startsWith('FAIL'))).toBe(false);
  });

  it('leaves out the lines the config does not ask for', () => {
    const r = preflight(dir);
    expect(line(r.lines, 'deps')).toBeUndefined();
    expect(line(r.lines, 'env file')).toBeUndefined();
    expect(r.lines.some((l) => /^\S+\s+port \d+:/.test(l))).toBe(false);
    expect(r.lines.some((l) => l.includes('vs origin/'))).toBe(false);
  });

  it('says what herdr and the schedule are', () => {
    const r = preflight(dir);
    expect(line(r.lines, 'herdr')).toMatch(/^(OK {4}herdr: installed|INFO {2}herdr: not installed: \.\/wf dispatch needs it)$/);
    expect(line(r.lines, 'time')).toMatch(/^OK {4}time: .*next run starts .*\.\/wf push/);
  });

  it('warns about a machine the Assignment does not list, and not about one it does', () => {
    fs.mkdirSync(path.join(dir, 'docs', 'agents'), { recursive: true });
    fs.writeFileSync(
      path.join(dir, 'docs', 'agents', 'assignment.json'),
      JSON.stringify({
        families: ['opus'],
        retiredModels: ['old-model'],
        notes: {},
        contexts: { local: { 'chief-of-staff': { harness: 'claude', model: 'opus', effort: 'default', rung: 'trusted' } } },
        machines: { 'listed-machine': {} },
      }),
    );
    const unknown = preflight(dir);
    expect(line(unknown.lines, 'machine')).toBe(
      'WARN  machine: new machine: add test-machine under machines in docs/agents/assignment.json and give it a section in docs/agents/environments.md',
    );
    expect(unknown.status).toBe(0);
    const known = preflight(dir, { ASSIGNMENT_MACHINE: 'listed-machine' });
    expect(line(known.lines, 'machine')).toBeUndefined();
  });
});

describe('preflight.mjs: the environment line', () => {
  it('reads cloud from CI, CODESPACES or CLAUDE_CODE_REMOTE, and local with the machine key otherwise', () => {
    for (const name of ['CI', 'CODESPACES', 'CLAUDE_CODE_REMOTE']) {
      const r = preflight(dir, { PREFLIGHT_ENV: '', [name]: '1' });
      expect(line(r.lines, 'environment')).toMatch(new RegExp(`^OK {4}environment: cloud \\(${name}\\)`));
    }
    const local = preflight(dir, { PREFLIGHT_ENV: '' });
    expect(line(local.lines, 'environment')).toMatch(/environment: local \(test-machine\)/);
  });

  it('lets PREFLIGHT_ENV decide, and derives the key from the host name when ASSIGNMENT_MACHINE is unset', () => {
    expect(line(preflight(dir, { PREFLIGHT_ENV: 'cloud' }).lines, 'environment')).toMatch(/environment: cloud \(PREFLIGHT_ENV\)/);
    const key = line(preflight(dir, { ASSIGNMENT_MACHINE: '' }).lines, 'environment');
    expect(key).toMatch(/environment: local \([a-z0-9-]+\)/);
  });
});

describe('preflight.mjs: a dirty working tree', () => {
  it('WARNs on uncommitted and untracked files and still exits 0', () => {
    fs.writeFileSync(path.join(dir, 'readme.txt'), 'changed\n');
    fs.writeFileSync(path.join(dir, 'new-file.txt'), 'x\n');
    const r = preflight(dir);
    expect(line(r.lines, 'uncommitted')).toBe('WARN  uncommitted: 1: readme.txt');
    expect(line(r.lines, 'untracked')).toBe('WARN  untracked: 1: new-file.txt');
    expect(line(r.lines, 'working tree')).toBeUndefined();
    expect(r.lines.at(-1)).toBe('Preflight OK');
    expect(r.status).toBe(0);
  });
});

describe('preflight.mjs: failures', () => {
  it('FAILs outside a git checkout, naming the repo, and stops at once with exit 1', () => {
    const plain = fs.mkdtempSync(path.join(os.tmpdir(), 'preflight-plain-'));
    extras.push(plain);
    const r = preflight(plain);
    expect(r.status).toBe(1);
    expect(r.lines).toEqual([
      'FAIL  repo: not inside a git checkout',
      'Fix first: run this from a checkout of example-repo.',
    ]);
  });

  it('FAILs the git identity of a local session that has none, and ends with Fix first', () => {
    const bare = makeRepo(false);
    extras.push(bare);
    const r = preflight(bare);
    expect(r.status).toBe(1);
    expect(line(r.lines, 'git identity')).toMatch(/^FAIL {2}git identity: user\.name and user\.email are unset/);
    expect(r.lines.at(-1)).toMatch(/^Fix first: git identity: user\.name and user\.email are unset/);
  });

  it('only WARNs the missing identity in a cloud session', () => {
    const bare = makeRepo(false);
    extras.push(bare);
    const r = preflight(bare, { PREFLIGHT_ENV: 'cloud' });
    expect(line(r.lines, 'git identity')).toMatch(/^WARN {2}git identity: /);
    expect(r.status).toBe(0);
  });

  it('FAILs the fetch when the remote cannot be reached', () => {
    const missing = path.join(os.tmpdir(), 'preflight-no-such-remote');
    const r = preflight(dir, { PREFLIGHT_REMOTE: missing, PREFLIGHT_FETCH_TIMEOUT_MS: '5000' });
    expect(r.status).toBe(1);
    expect(r.lines.find((l) => l.startsWith('FAIL') && l.includes('fetch'))).toBeDefined();
    expect(r.lines.at(-1)).toMatch(/^Fix first: fetch /);
  });
});

describe('preflight.mjs: identity against the author this repo allows', () => {
  it('WARNs when the configured identity is not the allowed author, without printing the email', () => {
    git(dir, 'config', 'user.name', 'Someone Else');
    git(dir, 'config', 'user.email', 'someone@example.org');
    const r = preflight(dir);
    const warn = line(r.lines, 'git author');
    expect(warn).toMatch(/^WARN {2}git author: /);
    expect(warn).toContain('Test User <user@example.com>');
    expect(r.stdout).not.toContain('someone@example.org');
    expect(r.status).toBe(0);
  });

  it('is quiet when the identity matches', () => {
    expect(line(preflight(dir).lines, 'git author')).toBeUndefined();
  });
});

describe('preflight.mjs: a remote', () => {
  it('fetches from it, compares with origin/<branch> and origin/main, and says run ./wf pull when behind', () => {
    const upstream = fs.mkdtempSync(path.join(os.tmpdir(), 'preflight-upstream-'));
    extras.push(upstream);
    git(upstream, 'init', '-q', '--bare');
    git(upstream, 'symbolic-ref', 'HEAD', 'refs/heads/main');
    git(dir, 'remote', 'add', 'origin', upstream);
    git(dir, 'push', '-q', 'origin', 'main');
    const other = fs.mkdtempSync(path.join(os.tmpdir(), 'preflight-other-'));
    extras.push(other);
    git(other, 'clone', '-q', upstream, '.');
    fs.writeFileSync(path.join(other, 'later.txt'), 'later\n');
    git(other, 'add', 'later.txt');
    git(other, '-c', 'user.name=Test User', '-c', 'user.email=user@example.com', 'commit', '-q', '-m', 'later');
    git(other, 'push', '-q', 'origin', 'main');

    const r = preflight(dir);
    expect(line(r.lines, 'fetch origin')).toMatch(/^OK {4}fetch origin: /);
    expect(line(r.lines, 'vs origin/main')).toMatch(/^WARN {2}vs origin\/main: 0 ahead, 1 behind .*: run \.\/wf pull$/);
    expect(r.status).toBe(0);
  });
});

describe('preflight.mjs: lines driven by the config', () => {
  it('reads ports, env keys, node major and peers from the PREFLIGHT section', () => {
    const config = JSON.parse(fs.readFileSync(FIXTURE_CONFIG, 'utf8'));
    config.preflight = {
      ports: [{ port: 1, label: 'dev server' }],
      env: { file: '.env', required: ['API_KEY', 'OTHER_KEY'], optional: ['EXTRA'] },
      nodeMajor: 1,
      peers: [{ name: 'desktop', address: 'desktop.invalid' }],
    };
    const cfgDir = fs.mkdtempSync(path.join(os.tmpdir(), 'preflight-cfg-'));
    extras.push(cfgDir);
    const cfgPath = path.join(cfgDir, 'config.json');
    fs.writeFileSync(cfgPath, JSON.stringify(config));
    fs.writeFileSync(path.join(dir, '.env'), 'API_KEY=secret-value-123\nEXTRA=also-secret\n');
    git(dir, 'add', '.env');
    git(dir, '-c', 'user.name=Test User', '-c', 'user.email=user@example.com', 'commit', '-q', '-m', 'env');

    const r = preflight(dir, { WF_CONFIG: cfgPath });
    expect(line(r.lines, 'env file')).toBe('WARN  env file: set: API_KEY, EXTRA; missing: OTHER_KEY');
    expect(r.stdout).not.toContain('secret-value-123');
    expect(r.stdout).not.toContain('also-secret');
    expect(line(r.lines, 'port 1')).toBe('OK    port 1: free');
    expect(line(r.lines, 'node')).toMatch(/^WARN {2}node: v\d+\.\S+ \(repo expects 1\)$/);
    const peer = line(r.lines, 'desktop');
    expect(peer).toMatch(/^WARN {2}desktop: off or asleep/);
    expect(peer).toContain('heavy jobs wait for it or run one at a time here');
    expect(r.status).toBe(0);
  });

  it('compares node_modules with package-lock.json only when the lockfile exists', () => {
    fs.writeFileSync(
      path.join(dir, 'package-lock.json'),
      JSON.stringify({ packages: { '': { version: '1.0.0' }, 'node_modules/alpha': { version: '1.0.0' } } }),
    );
    const r = preflight(dir);
    expect(line(r.lines, 'deps')).toBe('WARN  deps: no node_modules: run npm install');
  });
});
