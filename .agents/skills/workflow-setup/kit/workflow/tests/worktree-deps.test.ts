import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, beforeEach, describe, expect, it } from './_jest.mjs';
import {
  decideGenericInstall,
  decideWorktreeDeps,
  isPlainFileName,
  secretsToLink,
  type WorktreeDepsInput,
} from '../worktree-deps-decision.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WORKTREE_DEPS_SCRIPT = path.resolve(HERE, '..', 'worktree-deps.mjs');
const FIXTURE_CONFIG = path.join(HERE, 'fixtures', 'config.json');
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

function baseInput(overrides: Partial<WorktreeDepsInput> = {}): WorktreeDepsInput {
  return {
    isWorktree: true,
    mainNodeModulesPath: '/repo/example-repo/node_modules',
    mainHasNodeModules: true,
    existing: 'none',
    worktreeLockfile: '{"lockfileVersion":3,"packages":{"":{"name":"example"}}}',
    mainLockfile: '{"lockfileVersion":3,"packages":{"":{"name":"example"}}}',
    ...overrides,
  };
}

describe('decideWorktreeDeps (the npm adapter)', () => {
  it('symlinks the main checkout node_modules when in a fresh worktree with an identical lockfile', () => {
    const decision = decideWorktreeDeps(baseInput());
    expect(decision).toEqual({
      action: 'symlink',
      target: '/repo/example-repo/node_modules',
      replaceExisting: false,
      reason: expect.stringMatching(/matches main checkout/i),
    });
  });

  it('runs npm ci when the worktree lockfile differs from the main checkout', () => {
    const decision = decideWorktreeDeps(
      baseInput({
        worktreeLockfile: '{"lockfileVersion":3,"packages":{"node_modules/a":{"version":"2.0.0"}}}',
        mainLockfile: '{"lockfileVersion":3,"packages":{"node_modules/a":{"version":"1.0.0"}}}',
      }),
    );
    expect(decision).toEqual({
      action: 'npm-ci',
      removeSymlinkFirst: false,
      reason: expect.stringMatching(/differs from main checkout/i),
    });
  });

  it('removes an existing symlink to main and runs npm ci when the lockfile later diverges', () => {
    const decision = decideWorktreeDeps(
      baseInput({
        existing: 'symlink-to-main',
        worktreeLockfile: '{"lockfileVersion":3,"packages":{"node_modules/a":{"version":"2.0.0"}}}',
        mainLockfile: '{"lockfileVersion":3,"packages":{"node_modules/a":{"version":"1.0.0"}}}',
      }),
    );
    expect(decision).toEqual({
      action: 'npm-ci',
      removeSymlinkFirst: true,
      reason: expect.stringMatching(/differs from main checkout/i),
    });
  });

  it('noops when already symlinked to main and lockfiles still match', () => {
    const decision = decideWorktreeDeps(baseInput({ existing: 'symlink-to-main' }));
    expect(decision.action).toBe('noop');
  });

  it('noops when the worktree already has its own node_modules directory', () => {
    const decision = decideWorktreeDeps(baseInput({ existing: 'directory' }));
    expect(decision.action).toBe('noop');
  });

  it('falls back to npm ci when the main checkout has no node_modules', () => {
    const decision = decideWorktreeDeps(baseInput({ mainHasNodeModules: false }));
    expect(decision).toEqual({
      action: 'npm-ci',
      removeSymlinkFirst: false,
      reason: expect.stringMatching(/main checkout has no node_modules/i),
    });
  });

  it('removes a dangling symlink to main and runs npm ci when main loses node_modules', () => {
    const decision = decideWorktreeDeps(baseInput({ existing: 'symlink-to-main', mainHasNodeModules: false }));
    expect(decision).toEqual({
      action: 'npm-ci',
      removeSymlinkFirst: true,
      reason: expect.stringMatching(/main checkout has no node_modules/i),
    });
  });

  it('leaves a symlink pointing elsewhere alone', () => {
    const decision = decideWorktreeDeps(baseInput({ existing: 'symlink-other' }));
    expect(decision.action).toBe('noop');
  });

  it('noops in the main checkout when node_modules is already present', () => {
    const decision = decideWorktreeDeps(baseInput({ isWorktree: false, existing: 'directory' }));
    expect(decision.action).toBe('noop');
  });

  it('runs npm ci in the main checkout when node_modules is missing', () => {
    const decision = decideWorktreeDeps(baseInput({ isWorktree: false, existing: 'none' }));
    expect(decision).toEqual({
      action: 'npm-ci',
      removeSymlinkFirst: false,
      reason: expect.stringMatching(/missing/i),
    });
  });
});

describe('decideGenericInstall (any other repo)', () => {
  it('runs the install command once in a linked worktree that has never run it', () => {
    expect(decideGenericInstall({ isWorktree: true, installCmd: 'uv sync', markerExists: false })).toEqual({
      action: 'install',
      cmd: 'uv sync',
      reason: expect.stringContaining('uv sync'),
    });
  });

  it('does nothing once the marker is there', () => {
    expect(decideGenericInstall({ isWorktree: true, installCmd: 'uv sync', markerExists: true }).action).toBe('noop');
  });

  it('does nothing in the main checkout', () => {
    expect(decideGenericInstall({ isWorktree: false, installCmd: 'uv sync', markerExists: false }).action).toBe('noop');
  });

  it('does nothing, and says so, with no install command', () => {
    const d = decideGenericInstall({ isWorktree: true, installCmd: null, markerExists: false });
    expect(d.action).toBe('noop');
    expect(d.reason).toMatch(/no install command configured/);
  });
});

describe('which secrets files a worktree gets', () => {
  it('treats a name with a glob character as not plain', () => {
    expect(isPlainFileName('.env')).toBe(true);
    expect(isPlainFileName('config/secrets.json')).toBe(true);
    expect(isPlainFileName('.env*')).toBe(false);
    expect(isPlainFileName('*.pem')).toBe(false);
    expect(isPlainFileName('keys/[ab].txt')).toBe(false);
    expect(isPlainFileName('{a,b}.env')).toBe(false);
    expect(isPlainFileName('')).toBe(false);
  });

  it('links the plain entries the main checkout has and the worktree lacks', () => {
    const inMain = (n: string) => ['.env', '.env.local', 'both'].includes(n);
    const inWorktree = (n: string) => n === 'both';
    expect(secretsToLink(['.env', '.env.local', 'both', 'absent', '.env*'], inMain, inWorktree)).toEqual(['.env', '.env.local']);
  });
});

describe('worktree-deps.mjs end-to-end', () => {
  let root: string;
  let mainRepo: string;

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'worktree-deps-e2e-'));
    mainRepo = path.join(root, 'main');
    fs.mkdirSync(mainRepo);

    git(mainRepo, 'init', '-q');
    git(mainRepo, 'symbolic-ref', 'HEAD', 'refs/heads/main');
    // The ignore rules a repo using worktrees needs: dependency folders and the agent worktrees folder.
    fs.writeFileSync(path.join(mainRepo, '.gitignore'), 'node_modules\n.env\n.claude/worktrees/\n');
    fs.writeFileSync(path.join(mainRepo, 'README.md'), 'hello\n');
  });

  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  function commitAll() {
    git(mainRepo, 'add', '-A');
    git(mainRepo, '-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-q', '-m', 'init');
  }

  function runWorktreeDeps(cwd: string, extraEnv: Record<string, string> = {}) {
    return spawnSync(process.execPath, [WORKTREE_DEPS_SCRIPT], {
      cwd,
      env: cleanEnv(extraEnv),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  }

  /** A config file with the given check.install and secretsFiles, for the WF_CONFIG of one run. */
  function configWith(install: string | null, secretsFiles: string[] = ['.env']) {
    const file = path.join(root, `config-${Math.random().toString(36).slice(2)}.json`);
    fs.writeFileSync(file, JSON.stringify({ repo: 'example-repo', check: { install, steps: [] }, secretsFiles }));
    return file;
  }

  describe('a repo with package-lock.json', () => {
    beforeEach(() => {
      fs.writeFileSync(path.join(mainRepo, 'package.json'), '{"name":"fixture","version":"1.0.0"}\n');
      fs.writeFileSync(path.join(mainRepo, 'package-lock.json'), '{"lockfileVersion":3,"packages":{}}\n');
      fs.mkdirSync(path.join(mainRepo, 'node_modules', '.bin'), { recursive: true });
      fs.writeFileSync(path.join(mainRepo, 'node_modules', '.package-lock.json'), '{"lockfileVersion":3,"packages":{}}\n');
      commitAll();
    });

    it('ignores .claude/worktrees/ in the main checkout and symlinks node_modules cleanly inside an isolation worktree', () => {
      const wt = path.join(mainRepo, '.claude', 'worktrees', 'agent-1');
      fs.mkdirSync(path.dirname(wt), { recursive: true });
      git(mainRepo, 'worktree', 'add', '-q', wt, '-b', 'agent-1');

      // Main checkout stays completely clean while the isolation worktree exists.
      expect(git(mainRepo, 'status', '--short')).toBe('');

      const res = runWorktreeDeps(wt);
      expect(res.status).toBe(0);
      expect(res.stdout).toMatch(/warning:.*unlink.*rm node_modules.*npm install/i);

      const nmPath = path.join(wt, 'node_modules');
      expect(fs.lstatSync(nmPath).isSymbolicLink()).toBe(true);
      expect(fs.realpathSync(nmPath)).toBe(fs.realpathSync(path.join(mainRepo, 'node_modules')));

      // Symlinked node_modules must not show up as untracked in the worktree either.
      expect(git(wt, 'status', '--short')).toBe('');
    });

    it('runs npm ci (not symlink) when the worktree package-lock.json differs from the main checkout', () => {
      const wt = path.join(root, 'wt-diverged');
      git(mainRepo, 'worktree', 'add', '-q', wt, '-b', 'diverged');
      fs.writeFileSync(path.join(wt, 'package-lock.json'), '{"lockfileVersion":3,"packages":{"node_modules/x":{"version":"1.0.0"}}}\n');

      // Fake npm binary that records its invocation and creates a real node_modules directory.
      const fakeBin = path.join(root, 'bin');
      fs.mkdirSync(fakeBin);
      const logFile = path.join(root, 'npm-calls.log');
      const fakeNpm = path.join(fakeBin, 'npm');
      fs.writeFileSync(
        fakeNpm,
        `#!/usr/bin/env sh\necho "$*" >> "${logFile}"\nmkdir -p node_modules\n`,
        { mode: 0o755 },
      );

      const res = runWorktreeDeps(wt, { PATH: `${fakeBin}:${process.env.PATH ?? ''}` });
      expect(res.status).toBe(0);
      expect(fs.readFileSync(logFile, 'utf8').trim()).toBe('ci');
      expect(fs.lstatSync(path.join(wt, 'node_modules')).isDirectory()).toBe(true);
      expect(fs.lstatSync(path.join(wt, 'node_modules')).isSymbolicLink()).toBe(false);
    });

    it('does not run the configured install command: the npm adapter wins', () => {
      const wt = path.join(root, 'wt-npm');
      git(mainRepo, 'worktree', 'add', '-q', wt, '-b', 'npm');
      const res = runWorktreeDeps(wt, { WF_CONFIG: configWith('node -e "require(\'fs\').writeFileSync(\'ran.txt\', \'x\')"') });
      expect(res.status).toBe(0);
      expect(fs.existsSync(path.join(wt, 'ran.txt'))).toBe(false);
      expect(fs.lstatSync(path.join(wt, 'node_modules')).isSymbolicLink()).toBe(true);
    });
  });

  describe('a repo without package-lock.json', () => {
    const INSTALL = `node -e "require('fs').appendFileSync('installs.txt', 'x')"`;
    let wt: string;

    beforeEach(() => {
      commitAll();
      wt = path.join(root, 'wt-generic');
      git(mainRepo, 'worktree', 'add', '-q', wt, '-b', 'generic');
    });

    it('runs the install command once in a linked worktree, then leaves it alone', () => {
      const env = { WF_CONFIG: configWith(INSTALL) };
      const first = runWorktreeDeps(wt, env);
      expect(first.status).toBe(0);
      expect(first.stdout).toContain('first use of this worktree');
      expect(fs.readFileSync(path.join(wt, 'installs.txt'), 'utf8')).toBe('x');

      const gitDir = git(wt, 'rev-parse', '--absolute-git-dir');
      expect(fs.existsSync(path.join(gitDir, 'wf-deps-installed'))).toBe(true);

      const second = runWorktreeDeps(wt, env);
      expect(second.status).toBe(0);
      expect(second.stdout).toContain('already ran the install command');
      expect(fs.readFileSync(path.join(wt, 'installs.txt'), 'utf8')).toBe('x');
    });

    it('does not run the install command in the main checkout', () => {
      const res = runWorktreeDeps(mainRepo, { WF_CONFIG: configWith(INSTALL) });
      expect(res.status).toBe(0);
      expect(fs.existsSync(path.join(mainRepo, 'installs.txt'))).toBe(false);
    });

    it('fails, and writes no marker, when the install command fails', () => {
      const res = runWorktreeDeps(wt, { WF_CONFIG: configWith('node -e "process.exit(3)"') });
      expect(res.status).toBe(1);
      expect(res.stderr).toMatch(/exited with code 3/);
      expect(fs.existsSync(path.join(git(wt, 'rev-parse', '--absolute-git-dir'), 'wf-deps-installed'))).toBe(false);
    });

    it('does nothing, and says so, with no install command', () => {
      const res = runWorktreeDeps(wt, { WF_CONFIG: configWith(null) });
      expect(res.status).toBe(0);
      expect(res.stdout).toMatch(/no install command configured/);
      expect(fs.readdirSync(wt).sort()).toEqual(['.git', '.gitignore', 'README.md']);
    });
  });

  describe('secrets files', () => {
    let wt: string;

    beforeEach(() => {
      commitAll();
      wt = path.join(root, 'wt-secrets');
      git(mainRepo, 'worktree', 'add', '-q', wt, '-b', 'secrets');
      fs.writeFileSync(path.join(mainRepo, '.env'), 'KEY=1\n');
      fs.writeFileSync(path.join(mainRepo, '.env.local'), 'KEY=2\n');
      fs.mkdirSync(path.join(mainRepo, 'config'));
      fs.writeFileSync(path.join(mainRepo, 'config', 'secret.json'), '{}\n');
    });

    it('symlinks a configured plain file the main checkout has and the worktree lacks', () => {
      const res = runWorktreeDeps(wt, { WF_CONFIG: configWith(null, ['.env', 'config/secret.json', 'absent.txt']) });
      expect(res.status).toBe(0);
      expect(fs.lstatSync(path.join(wt, '.env')).isSymbolicLink()).toBe(true);
      expect(fs.readFileSync(path.join(wt, '.env'), 'utf8')).toBe('KEY=1\n');
      expect(fs.lstatSync(path.join(wt, 'config', 'secret.json')).isSymbolicLink()).toBe(true);
      expect(fs.existsSync(path.join(wt, 'absent.txt'))).toBe(false);
      expect(res.stdout).toContain('symlinked .env');
    });

    it('leaves a file the worktree already has, and skips glob entries', () => {
      fs.writeFileSync(path.join(wt, '.env'), 'OWN=1\n');
      const res = runWorktreeDeps(wt, { WF_CONFIG: configWith(null, ['.env', '.env*']) });
      expect(res.status).toBe(0);
      expect(fs.lstatSync(path.join(wt, '.env')).isSymbolicLink()).toBe(false);
      expect(fs.readFileSync(path.join(wt, '.env'), 'utf8')).toBe('OWN=1\n');
      expect(fs.existsSync(path.join(wt, '.env.local'))).toBe(false);
    });

    it('links nothing in the main checkout itself', () => {
      const res = runWorktreeDeps(mainRepo, { WF_CONFIG: configWith(null, ['.env']) });
      expect(res.status).toBe(0);
      expect(fs.lstatSync(path.join(mainRepo, '.env')).isSymbolicLink()).toBe(false);
    });
  });
});
