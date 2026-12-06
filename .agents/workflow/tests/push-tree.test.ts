import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from './_jest.mjs';
import { readTree, touchedPlanningFiles, treeBlockers } from '../push-tree.ts';

const REPO_GITIGNORE = fileURLToPath(new URL('../../../.gitignore', import.meta.url));

// `./wf push` ignores untracked files under the plans and ADR folders that the pushed commits don't touch, so a
// planning session's uncommitted spec in the shared checkout doesn't block another session's push.

describe('push tree: the pure classification', () => {
  it('lets untracked planning files through and blocks everything else', () => {
    const { blocking, ignored } = treeBlockers([
      { code: '??', path: 'docs/plans/x/spec.md' },
      { code: '??', path: 'docs/adr/0009-new.md' },
      { code: '??', path: 'src/foo.ts' },
      { code: ' M', path: 'docs/plans/billing/spec.md' },
      { code: 'A ', path: 'docs/plans/y/spec.md' },
      { code: '??', path: 'docs/plansish/z.md' },
    ]);
    expect(ignored).toEqual(['docs/plans/x/spec.md', 'docs/adr/0009-new.md']);
    expect(blocking).toEqual(['src/foo.ts', 'docs/plans/billing/spec.md', 'docs/plans/y/spec.md', 'docs/plansish/z.md']);
  });

  it('names the ignored files the pushed commits touch', () => {
    expect(touchedPlanningFiles(['docs/plans/x/spec.md', 'docs/adr/a.md'], ['docs/adr/a.md', 'src/b.ts'])).toEqual(['docs/adr/a.md']);
    expect(touchedPlanningFiles(['docs/plans/x/spec.md'], ['src/b.ts'])).toEqual([]);
  });
});

describe('push tree: a fixture repo', () => {
  let dir: string;
  // A test run from inside a git hook would inherit these and point git at the real repo.
  const saved: Record<string, string | undefined> = {};
  const GIT_ENV = ['GIT_DIR', 'GIT_INDEX_FILE', 'GIT_WORK_TREE'];
  beforeAll(() => GIT_ENV.forEach((k) => ((saved[k] = process.env[k]), delete process.env[k])));
  afterAll(() => GIT_ENV.forEach((k) => saved[k] !== undefined && (process.env[k] = saved[k])));
  const git = (...args: string[]) => {
    const r = spawnSync('git', args, { cwd: dir, encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
  };
  const write = (file: string, text = 'x\n') => {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), text);
  };

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'push-tree-'));
    git('init', '-q');
    write('docs/plans/billing/spec.md');
    write('src/app.ts');
    git('add', '.');
    git('-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-q', '-m', 'init');
  });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  it('a clean tree has nothing blocking or ignored', () => {
    expect(readTree(dir)).toEqual({ blocking: [], ignored: [] });
  });

  it('an untracked docs/plans/x/spec.md does not block', () => {
    write('docs/plans/x/spec.md');
    write('docs/plans/x/issues/01-a.md');
    write('docs/adr/0009-new.md');
    expect(readTree(dir)).toEqual({
      blocking: [],
      ignored: ['docs/adr/0009-new.md', 'docs/plans/x/issues/01-a.md', 'docs/plans/x/spec.md'],
    });
  });

  it('an untracked src/foo.ts does', () => {
    write('docs/plans/x/spec.md');
    write('src/foo.ts');
    expect(readTree(dir)).toEqual({ blocking: ['src/foo.ts'], ignored: ['docs/plans/x/spec.md'] });
  });

  it('a modified tracked plan file does', () => {
    write('docs/plans/billing/spec.md', 'changed\n');
    expect(readTree(dir).blocking).toEqual(['docs/plans/billing/spec.md']);
  });

  it('a staged new plan file does', () => {
    write('docs/plans/y/spec.md');
    git('add', 'docs/plans/y/spec.md');
    expect(readTree(dir).blocking).toEqual(['docs/plans/y/spec.md']);
  });

  it('reads paths with spaces and non-ASCII names unquoted', () => {
    write('docs/plans/x/a b é.md');
    expect(readTree(dir)).toEqual({ blocking: [], ignored: ['docs/plans/x/a b é.md'] });
  });

  it('treats a leftover .claude/worktrees/ subagent worktree as clean with the repo .gitignore', () => {
    fs.copyFileSync(REPO_GITIGNORE, path.join(dir, '.gitignore'));
    git('add', '.gitignore');
    git('-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-q', '-m', 'gitignore');
    git('worktree', 'add', '-q', '-b', 'wt-agent', path.join(dir, '.claude/worktrees/agent-abc'));

    expect(readTree(dir)).toEqual({ blocking: [], ignored: [] });
  });

  it('still blocks on another untracked path when .claude/worktrees/ is present', () => {
    fs.copyFileSync(REPO_GITIGNORE, path.join(dir, '.gitignore'));
    git('add', '.gitignore');
    git('-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-q', '-m', 'gitignore');
    git('worktree', 'add', '-q', '-b', 'wt-agent', path.join(dir, '.claude/worktrees/agent-abc'));
    write('src/foo.ts');

    expect(readTree(dir)).toEqual({ blocking: ['src/foo.ts'], ignored: [] });
  });
});
