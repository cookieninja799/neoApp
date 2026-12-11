import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { describe, it, expect } from './_jest.mjs';

const WORKFLOW_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONFIG = path.join(WORKFLOW_DIR, 'tests', 'fixtures', 'config.json');
const PLAN_FILES_URL = pathToFileURL(path.join(WORKFLOW_DIR, 'plan-files.mjs')).href;
const CHECK_PLANS_PATH = path.join(WORKFLOW_DIR, 'check-plans.mjs');
const BASELINE = 'origin/main';

function makeTempDir(prefix: string): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function writeExecutable(dir: string, name: string, body: string): string {
  const filePath = path.join(dir, name);
  fs.writeFileSync(filePath, `#!/bin/sh\n${body}\n`, { mode: 0o755 });
  return filePath;
}

function runNode(code: string, env: Record<string, string | undefined> = {}) {
  return spawnSync(process.execPath, ['--input-type=module', '-e', code], {
    cwd: WORKFLOW_DIR,
    env: { ...process.env, WF_CONFIG: CONFIG, ...env },
    encoding: 'utf8',
    timeout: 5000,
  });
}

describe('plan-files.mjs git child guards', () => {
  it('passes stdin ignore (/dev/null) to git calls that take no input', () => {
    const dir = makeTempDir('wf-plan-files-stdin-');
    try {
      const logFile = path.join(dir, 'stdin.log');
      writeExecutable(
        dir,
        'git',
        `echo "$1:$(readlink /proc/self/fd/0 2>/dev/null || echo unknown)" >> "${logFile}"
case "$1" in
  rev-parse) exit 0 ;;
  ls-tree|ls-files) printf '' ; exit 0 ;;
  cat-file) cat >/dev/null ; exit 0 ;;
esac`,
      );

      const res = runNode(
        `import { filesAt, stagedFiles } from ${JSON.stringify(PLAN_FILES_URL)};
filesAt(${JSON.stringify(WORKFLOW_DIR)}, 'HEAD');
stagedFiles(${JSON.stringify(WORKFLOW_DIR)});`,
        { PATH: `${dir}:${process.env.PATH ?? ''}` },
      );

      expect(res.status).toBe(0);
      if (fs.existsSync('/proc/self/fd/0')) {
        const lines = fs.readFileSync(logFile, 'utf8').trim().split('\n');
        expect(lines).toContain('rev-parse:/dev/null');
        expect(lines).toContain('ls-tree:/dev/null');
        expect(lines).toContain('ls-files:/dev/null');
      }
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('fails loudly with a timeout message and non-zero exit when a stubbed git child hangs', () => {
    const dir = makeTempDir('wf-plan-files-slow-');
    try {
      writeExecutable(dir, 'git', 'sleep 10');

      const started = Date.now();
      const res = spawnSync(
        process.execPath,
        [CHECK_PLANS_PATH, '--baseline', BASELINE],
        {
          cwd: WORKFLOW_DIR,
          env: {
            ...process.env,
            WF_CONFIG: CONFIG,
            PATH: `${dir}:${process.env.PATH ?? ''}`,
            PLAN_FILES_GIT_TIMEOUT_MS: '150',
          },
          encoding: 'utf8',
          timeout: 5000,
        },
      );
      const elapsed = Date.now() - started;

      expect(res.status).not.toBe(0);
      expect(elapsed).toBeLessThan(3000);
      expect(`${res.stdout}${res.stderr}`).toMatch(/timed out/i);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('times out stagedFiles loudly when git hangs', () => {
    const dir = makeTempDir('wf-plan-files-staged-slow-');
    try {
      writeExecutable(dir, 'git', 'sleep 10');

      const started = Date.now();
      const res = runNode(
        `import { stagedFiles } from ${JSON.stringify(PLAN_FILES_URL)};
try {
  stagedFiles(${JSON.stringify(WORKFLOW_DIR)});
  console.log('NO_ERROR');
} catch (err) {
  console.error(err.code, err.message);
  process.exit(1);
}`,
        {
          PATH: `${dir}:${process.env.PATH ?? ''}`,
          PLAN_FILES_GIT_TIMEOUT_MS: '150',
        },
      );
      const elapsed = Date.now() - started;

      expect(res.status).toBe(1);
      expect(elapsed).toBeLessThan(3000);
      expect(res.stderr).toMatch(/ETIMEDOUT/);
      expect(res.stderr).toMatch(/timed out/i);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('reads committed and staged plan files from a real git repo (cat-file receives input)', () => {
    const dir = makeTempDir('wf-plan-files-repo-');
    try {
      const git = (...args: string[]) => {
        const r = spawnSync('git', args, { cwd: dir, encoding: 'utf8' });
        if (r.status !== 0) throw new Error(`git ${args.join(' ')} failed: ${r.stderr}`);
      };
      git('init', '-q');
      git('config', 'user.name', 'Test');
      git('config', 'user.email', 'test@example.com');

      const planDir = path.join(dir, 'docs', 'plans', 'demo', 'issues');
      fs.mkdirSync(planDir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'docs', 'plans', 'demo', 'spec.md'), '# Demo spec\n');
      fs.writeFileSync(path.join(planDir, '01-first.md'), '# 01\nStatus: ready-for-agent\n');
      const shots = path.join(dir, 'docs', 'plans', 'demo', 'runtime-checks', '2026-12-10-ticket-01');
      fs.mkdirSync(shots, { recursive: true });
      fs.writeFileSync(path.join(shots, 'README.md'), 'What was seen.\n');
      git('add', 'docs/plans');
      git('commit', '-q', '-m', 'init');

      // Stage an updated ticket without committing it.
      fs.writeFileSync(path.join(planDir, '01-first.md'), '# 01\nStatus: done\n');
      git('add', 'docs/plans/demo/issues/01-first.md');

      const res = runNode(
        `import { filesAt, stagedFiles, workingTreeFiles } from ${JSON.stringify(PLAN_FILES_URL)};
const committed = filesAt(${JSON.stringify(dir)}, 'HEAD');
const staged = stagedFiles(${JSON.stringify(dir)});
const tree = workingTreeFiles(${JSON.stringify(dir)});
console.log(JSON.stringify({ committed, staged, tree }));`,
      );
      expect(res.status).toBe(0);
      const parsed = JSON.parse(res.stdout);
      expect(parsed.committed['demo/spec.md']).toBe('# Demo spec\n');
      expect(parsed.committed['demo/issues/01-first.md']).toContain('ready-for-agent');
      expect(parsed.staged['demo/issues/01-first.md']).toContain('done');
      // Runtime-check evidence is listed by path, with no text.
      for (const files of [parsed.committed, parsed.staged, parsed.tree]) {
        expect(files['demo/runtime-checks/2026-12-10-ticket-01/README.md']).toBe('');
      }
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('lists the origin branches as last fetched, without HEAD, and none as undefined', () => {
    const dir = makeTempDir('wf-plan-files-origin-');
    try {
      const git = (...args: string[]) => {
        const r = spawnSync('git', args, { cwd: dir, encoding: 'utf8' });
        if (r.status !== 0) throw new Error(`git ${args.join(' ')} failed: ${r.stderr}`);
      };
      git('init', '-q');
      git('-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '-q', '--allow-empty', '-m', 'init');
      const list = () =>
        runNode(
          `import { originBranches } from ${JSON.stringify(PLAN_FILES_URL)};
const branches = originBranches(${JSON.stringify(dir)});
console.log(JSON.stringify(branches === undefined ? null : [...branches].sort()));`,
        );

      const none = list();
      expect(none.status).toBe(0);
      expect(JSON.parse(none.stdout)).toBeNull();

      git('update-ref', 'refs/remotes/origin/main', 'HEAD');
      git('update-ref', 'refs/remotes/origin/prototype/hide', 'HEAD');
      git('symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/main');
      const some = list();
      expect(some.status).toBe(0);
      expect(JSON.parse(some.stdout)).toEqual(['main', 'prototype/hide']);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('lists the commits on the remote trunk as last fetched, and undefined when it has not been fetched', () => {
    const dir = makeTempDir('wf-plan-files-trunk-');
    try {
      const git = (...args: string[]) => {
        const r = spawnSync('git', args, { cwd: dir, encoding: 'utf8' });
        if (r.status !== 0) throw new Error(`git ${args.join(' ')} failed: ${r.stderr}`);
        return r.stdout.trim();
      };
      git('init', '-q');
      const commit = (m: string) => git('-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '-q', '--allow-empty', '-m', m);
      commit('one');
      commit('two');
      const list = () =>
        runNode(
          `import { trunkCommits } from ${JSON.stringify(PLAN_FILES_URL)};
const commits = trunkCommits(${JSON.stringify(dir)});
console.log(JSON.stringify(commits === undefined ? null : [...commits].sort()));`,
        );

      expect(JSON.parse(list().stdout)).toBeNull();

      git('update-ref', 'refs/remotes/origin/main', 'HEAD');
      commit('three, not fetched');
      const some = list();
      expect(some.status).toBe(0);
      expect(JSON.parse(some.stdout)).toEqual([git('rev-parse', 'HEAD~1'), git('rev-parse', 'HEAD~2')].sort());
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('check-plans.mjs on a fixture repo', () => {
  it('flags a done ticket naming a sha the remote trunk lacks (done-commit-not-on-trunk gets the trunk commits)', () => {
    const root = makeTempDir('wf-check-plans-trunk-');
    try {
      fs.cpSync(WORKFLOW_DIR, path.join(root, '.agents', 'workflow'), {
        recursive: true,
        filter: (src) => !['tests', 'check-results', 'node_modules'].includes(path.basename(src)),
      });
      const git = (...args: string[]) => {
        const r = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
        if (r.status !== 0) throw new Error(`git ${args.join(' ')} failed: ${r.stderr}`);
      };
      const issues = path.join(root, 'docs', 'plans', 'p', 'issues');
      fs.mkdirSync(issues, { recursive: true });
      fs.writeFileSync(path.join(issues, '03-ticket.md'), '# Three\n\n**Status:** done (2026-12-11, merged to main as 9999999)\n');
      git('init', '-q');
      git('add', '.');
      git('-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '-q', '-m', 'init');
      git('update-ref', 'refs/remotes/origin/main', 'HEAD');

      const res = spawnSync(process.execPath, [path.join(root, '.agents', 'workflow', 'check-plans.mjs')], {
        cwd: root,
        env: { ...process.env, WF_CONFIG: CONFIG },
        encoding: 'utf8',
        timeout: 20000,
      });

      expect(res.stdout).toContain('p 03 done-commit-not-on-trunk');
      expect(res.stdout).toContain('9999999');
      expect(res.status).toBe(1);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('check-plans.mjs overall watchdog', () => {
  it('prints "check-plans timed out after N s" and exits non-zero on the plain path (no --baseline)', () => {
    const started = Date.now();
    const res = spawnSync(
      process.execPath,
      [CHECK_PLANS_PATH],
      {
        cwd: WORKFLOW_DIR,
        env: {
          ...process.env,
          WF_CONFIG: CONFIG,
          CHECK_PLANS_TIMEOUT_MS: '10',
        },
        encoding: 'utf8',
        timeout: 5000,
      },
    );
    const elapsed = Date.now() - started;

    expect(res.status).toBe(1);
    expect(elapsed).toBeLessThan(3000);
    expect(res.stderr.trim()).toBe('check-plans timed out after 0.01 s');
  });

  it('prints "check-plans timed out after N s" and exits non-zero on the --baseline path when git hangs', () => {
    const dir = makeTempDir('wf-check-plans-watchdog-');
    try {
      writeExecutable(dir, 'git', 'sleep 2');

      const started = Date.now();
      const res = spawnSync(
        process.execPath,
        [CHECK_PLANS_PATH, '--baseline', BASELINE],
        {
          cwd: WORKFLOW_DIR,
          env: {
            ...process.env,
            WF_CONFIG: CONFIG,
            PATH: `${dir}:${process.env.PATH ?? ''}`,
            CHECK_PLANS_TIMEOUT_MS: '200',
            PLAN_FILES_GIT_TIMEOUT_MS: '5000',
          },
          encoding: 'utf8',
          timeout: 5000,
        },
      );
      const elapsed = Date.now() - started;

      expect(res.status).toBe(1);
      expect(elapsed).toBeLessThan(1500);
      expect(res.stderr.trim()).toBe('check-plans timed out after 0.2 s');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('prints a clean timeout line (no stack trace) when a git child times out before the watchdog', () => {
    const dir = makeTempDir('wf-check-plans-git-timeout-');
    try {
      writeExecutable(dir, 'git', 'sleep 2');

      const res = spawnSync(
        process.execPath,
        [CHECK_PLANS_PATH, '--baseline', BASELINE],
        {
          cwd: WORKFLOW_DIR,
          env: {
            ...process.env,
            WF_CONFIG: CONFIG,
            PATH: `${dir}:${process.env.PATH ?? ''}`,
            CHECK_PLANS_TIMEOUT_MS: '60000',
            PLAN_FILES_GIT_TIMEOUT_MS: '150',
          },
          encoding: 'utf8',
          timeout: 5000,
        },
      );

      expect(res.status).toBe(1);
      // The first git call is the origin branch list, before the baseline's rev-parse.
      expect(res.stderr.trim()).toBe('plan-files: git for-each-ref timed out after 0.15 s');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
