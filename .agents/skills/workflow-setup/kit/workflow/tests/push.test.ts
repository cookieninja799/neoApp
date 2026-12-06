import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, beforeEach, describe, expect, it } from './_jest.mjs';

// End-to-end tests of `push.mjs` against a bare local "origin" in a temp dir.
// The real run window and check suite stay out of the path (PUSH_SKIP_WINDOW=1, PUSH_SKIP_CHECKS=1);
// `push-decision.test.ts` and `push-tree.test.ts` cover the pure logic.

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PUSH_SCRIPT = path.resolve(HERE, '..', 'push.mjs');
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

function writeFile(dir: string, rel: string, content = 'x\n'): void {
  const full = path.join(dir, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content);
}

const USER = ['-c', 'user.name=Test User', '-c', 'user.email=user@example.com'];

function commitFile(dir: string, rel: string, message: string, content = 'x\n'): void {
  writeFile(dir, rel, content);
  git(dir, 'add', rel);
  git(dir, ...USER, 'commit', '-q', '-m', message);
}

describe('scripts/push.mjs end-to-end', () => {
  let root: string;
  let origin: string;
  let clone: string;

  function runPush(cwd = clone, flags: string[] = []) {
    const r = spawnSync(
      process.execPath,
      [PUSH_SCRIPT, ...flags],
      {
        cwd,
        env: cleanEnv({
          PUSH_REPO_ROOT: cwd,
          PUSH_SKIP_WINDOW: '1',
          PUSH_SKIP_CHECKS: '1',
        }),
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      },
    );
    return {
      status: r.status,
      stdout: r.stdout ?? '',
      stderr: r.stderr ?? '',
      output: `${r.stdout ?? ''}${r.stderr ?? ''}`,
    };
  }

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'push-e2e-'));
    origin = path.join(root, 'origin.git');
    clone = path.join(root, 'clone');
    fs.mkdirSync(origin);
    fs.mkdirSync(clone);

    // No `git init -b`: older git versions lack it.
    git(origin, 'init', '--bare', '-q');
    git(origin, 'symbolic-ref', 'HEAD', 'refs/heads/main');

    git(clone, 'init', '-q');
    git(clone, 'symbolic-ref', 'HEAD', 'refs/heads/main');
    git(clone, 'remote', 'add', 'origin', origin);
    commitFile(clone, 'README.md', 'init', 'hello\n');
    git(clone, 'push', '-q', '-u', 'origin', 'main');
  });

  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('pushes a clean commit to origin', () => {
    commitFile(clone, 'notes.md', 'add notes', 'notes\n');
    const head = git(clone, 'rev-parse', 'HEAD');

    const res = runPush();

    expect(res.status).toBe(0);
    expect(res.stdout).toContain('Pushed 1 commit(s) on main to origin');
    expect(git(origin, 'rev-parse', 'refs/heads/main')).toBe(head);
  });

  it('refuses a commit ahead of origin by another author and names the amend', () => {
    writeFile(clone, 'notes.md', 'notes\n');
    git(clone, 'add', 'notes.md');
    git(clone, '-c', 'user.name=Claude', '-c', 'user.email=noreply@anthropic.com', 'commit', '-q', '-m', 'tool author');

    const res = runPush();

    expect(res.status).toBe(1);
    expect(res.output).toContain('Claude <noreply@anthropic.com>');
    expect(res.output).toContain(
      'git -c user.name="Test User" -c user.email="user@example.com" commit --amend --no-edit --author="Test User <user@example.com>"',
    );
    expect(git(origin, 'rev-parse', 'refs/heads/main')).not.toBe(git(clone, 'rev-parse', 'HEAD'));
  });

  it('does not block on an untracked docs/plans/x.md', () => {
    commitFile(clone, 'notes.md', 'add notes', 'notes\n');
    writeFile(clone, 'docs/plans/x.md', '# Draft plan\n');
    const head = git(clone, 'rev-parse', 'HEAD');

    const res = runPush();

    expect(res.status).toBe(0);
    expect(res.stdout).toContain('leaving 1 untracked planning file(s) under the plans or ADR folder alone');
    expect(res.stdout).toContain('Pushed 1 commit(s) on main to origin');
    expect(git(origin, 'rev-parse', 'refs/heads/main')).toBe(head);
    expect(fs.readFileSync(path.join(clone, 'docs/plans/x.md'), 'utf8')).toBe('# Draft plan\n');
  });

  it('refuses an untracked src/foo.ts and names the file', () => {
    const before = git(origin, 'rev-parse', 'refs/heads/main');
    commitFile(clone, 'notes.md', 'add notes', 'notes\n');
    writeFile(clone, 'src/foo.ts', 'export const foo = 1;\n');

    const res = runPush();

    expect(res.status).toBe(1);
    expect(res.output).toContain('Push refused:');
    expect(res.output).toContain('src/foo.ts');
    expect(git(origin, 'rev-parse', 'refs/heads/main')).toBe(before);
  });

  it('refuses when a pushed commit touches an untracked planning file', () => {
    const before = git(origin, 'rev-parse', 'refs/heads/main');
    commitFile(clone, 'docs/plans/x.md', 'add plan', 'v1\n');
    git(clone, 'rm', '-q', 'docs/plans/x.md');
    git(clone, ...USER, 'commit', '-q', '-m', 'remove plan');
    writeFile(clone, 'docs/plans/x.md', 'untracked local draft\n');

    const res = runPush();

    expect(res.status).toBe(1);
    expect(res.output).toContain('Push refused:');
    expect(res.output).toContain('touch untracked planning file(s)');
    expect(res.output).toContain('docs/plans/x.md');
    expect(git(origin, 'rev-parse', 'refs/heads/main')).toBe(before);
  });

  it('prints the nothing-was-rebased message when origin adds a file that is untracked here', () => {
    const other = path.join(root, 'other');
    git(root, 'clone', '-q', origin, other);
    commitFile(other, 'docs/plans/shared.md', 'remote adds plan', 'from remote\n');
    git(other, 'push', '-q', 'origin', 'main');
    const remoteHead = git(origin, 'rev-parse', 'refs/heads/main');

    commitFile(clone, 'notes.md', 'local commit', 'local\n');
    writeFile(clone, 'docs/plans/shared.md', 'untracked local copy\n');

    const res = runPush();

    expect(res.status).toBe(1);
    expect(res.output).toContain('Push refused:');
    expect(res.output).toContain('Nothing was rebased.');
    expect(res.output).toContain('Commit, move or delete it');
    expect(res.output).not.toContain('git rebase --continue');
    expect(git(origin, 'rev-parse', 'refs/heads/main')).toBe(remoteHead);
  });

  describe('a branch rebased locally onto a newer main', () => {
    let other: string;
    const commitIn = (dir: string, rel: string, message: string) => commitFile(dir, rel, message, `${message}\n`);

    beforeEach(() => {
      // The feature branch is pushed; main then moves on (another session), and this clone rebases onto it.
      git(clone, 'checkout', '-q', '-b', 'feature');
      commitIn(clone, 'feature.md', 'feature work');
      git(clone, 'push', '-q', '-u', 'origin', 'feature');
      other = path.join(root, 'other');
      git(root, 'clone', '-q', origin, other);
      commitIn(other, 'trunk.md', 'trunk moves on');
      git(other, 'push', '-q', 'origin', 'main');
      git(clone, 'fetch', '-q', 'origin');
    });

    function rebaseOntoMaster() {
      git(clone, '-c', 'user.name=t', '-c', 'user.email=t@example.com', 'rebase', '-q', 'origin/main');
    }

    it.each([[[]], [['--force-window']], [['--dry-run']]])('refuses before any rebase (flags %j), leaving the branch and remote as they were', (flags) => {
      rebaseOntoMaster();
      const localHead = git(clone, 'rev-parse', 'HEAD');
      const remoteHead = git(origin, 'rev-parse', 'refs/heads/feature');
      const stale = git(clone, 'rev-parse', '--short=7', 'origin/feature');

      const res = runPush(clone, flags);

      expect(res.status).toBe(1);
      expect(res.output).toContain('Push refused: feature and origin/feature have diverged');
      expect(res.output).toContain(`${stale} feature work`);
      expect(res.output).toContain('git push --force-with-lease origin feature');
      expect(git(clone, 'rev-parse', 'HEAD')).toBe(localHead);
      expect(git(origin, 'rev-parse', 'refs/heads/feature')).toBe(remoteHead);
      expect(fs.existsSync(path.join(clone, '.git', 'rebase-merge'))).toBe(false);
    });

    it('refuses a rebased branch that also got a new remote commit, and names it', () => {
      git(other, 'checkout', '-q', '-b', 'feature', 'origin/feature');
      commitIn(other, 'routine.md', 'routine work');
      git(other, 'push', '-q', 'origin', 'feature');
      rebaseOntoMaster();
      const remoteHead = git(origin, 'rev-parse', 'refs/heads/feature');

      const res = runPush();

      expect(res.status).toBe(1);
      expect(res.output).toContain('new commit(s) someone pushed there');
      expect(res.output).toContain('routine work');
      expect(git(origin, 'rev-parse', 'refs/heads/feature')).toBe(remoteHead);
    });

    it('still rebases onto a remote copy that only got new work, then pushes', () => {
      git(other, 'checkout', '-q', '-b', 'feature', 'origin/feature');
      commitIn(other, 'routine.md', 'routine work');
      git(other, 'push', '-q', 'origin', 'feature');
      commitIn(clone, 'more.md', 'more local work');

      const res = runPush();

      expect(res.status).toBe(0);
      expect(res.stdout).toContain('rebase: onto origin/feature');
      expect(res.stdout).toContain('Pushed 1 commit(s) on feature to origin');
      expect(git(origin, 'log', '--format=%s', 'refs/heads/feature').split('\n')).toEqual(['more local work', 'routine work', 'feature work', 'init']);
    });
  });

  it('refuses when a test hook env var is set outside os.tmpdir()', () => {
    const env = cleanEnv({ PUSH_SKIP_WINDOW: '1' });
    delete env.PUSH_REPO_ROOT;
    delete env.PUSH_SKIP_CHECKS;

    const r = spawnSync(
      process.execPath,
      [PUSH_SCRIPT],
      { cwd: clone, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
    const output = `${r.stdout ?? ''}${r.stderr ?? ''}`;

    expect(r.status).toBe(1);
    expect(output).toContain('Push refused:');
    expect(output).toContain('PUSH_SKIP_WINDOW');
    expect(output).toContain(os.tmpdir());
  });
});
