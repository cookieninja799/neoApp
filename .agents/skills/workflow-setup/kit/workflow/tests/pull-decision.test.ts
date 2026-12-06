import { describe, expect, it } from './_jest.mjs';
import { decidePullResult, isDivergedError, treeRefusal, type PullResultInput } from '../pull-decision.ts';
import { TRUNK } from '../settings.mjs';

const input = (over: Partial<PullResultInput> = {}): PullResultInput => ({
  branch: TRUNK,
  clean: true,
  diverged: false,
  before: '1111111',
  after: '2222222',
  commits: 3,
  changedFiles: ['src/app.ts'],
  ...over,
});

describe('the pull decision', () => {
  describe('the tree and the branch', () => {
    it('refuses a detached HEAD', () => {
      const d = decidePullResult(input({ branch: undefined }));
      expect(d).toMatchObject({ action: 'refuse', refusal: 'detached' });
      expect(d.action === 'refuse' && d.reason).toMatch(/detached/i);
    });

    it('refuses a dirty tree', () => {
      const d = decidePullResult(input({ clean: false }));
      expect(d).toMatchObject({ action: 'refuse', refusal: 'dirty' });
      expect(d.action === 'refuse' && d.reason).toMatch(/uncommitted or untracked/);
    });

    it('gives the tree refusal on its own, before any network call', () => {
      expect(treeRefusal({ branch: undefined, clean: true })).toMatchObject({ refusal: 'detached' });
      expect(treeRefusal({ branch: TRUNK, clean: false })).toMatchObject({ refusal: 'dirty' });
      expect(treeRefusal({ branch: TRUNK, clean: true })).toBeUndefined();
    });
  });

  describe('diverged branches', () => {
    it('refuses when the branch has diverged and fast-forward is not possible', () => {
      const d = decidePullResult(input({ diverged: true }));
      expect(d).toMatchObject({ action: 'refuse', refusal: 'diverged' });
      expect(d.action === 'refuse' && d.reason).toMatch(new RegExp(`diverged from origin/${TRUNK}`));
      expect(d.action === 'refuse' && d.reason).toMatch(/fast-forward/i);
    });

    it('recognizes git --ff-only divergence messages and ignores other errors', () => {
      expect(isDivergedError('fatal: Not possible to fast-forward, aborting.\n')).toBe(true);
      expect(isDivergedError('hint: Diverging branches can\'t be fast-forwarded\nfatal: Not possible to fast-forward, aborting.\n')).toBe(true);
      expect(isDivergedError('fatal: unable to access \'https://example.com/x/y.git/\': Could not resolve host')).toBe(false);
      expect(isDivergedError('')).toBe(false);
    });
  });

  describe('already up to date', () => {
    it('reports up to date with no lockfile note when HEAD did not move', () => {
      const d = decidePullResult(input({ before: '1111111', after: '1111111', commits: 0, changedFiles: [] }));
      expect(d).toEqual({
        action: 'up-to-date',
        summary: `Already up to date: ${TRUNK} is at 1111111.`,
        lockfileChanged: false,
        notes: [],
      });
    });
  });

  describe('fast-forward pull', () => {
    it('prints old and new commits and commit count with no lockfile note when no lockfile changed', () => {
      const d = decidePullResult(input({ before: 'aaaa111', after: 'bbbb222', commits: 3, changedFiles: ['README.md'] }));
      expect(d).toEqual({
        action: 'pulled',
        summary: `Pulled 3 commits on ${TRUNK} (aaaa111..bbbb222).`,
        lockfileChanged: false,
        notes: [],
      });
    });

    it('uses singular for a single commit', () => {
      const d = decidePullResult(input({ before: 'aaaa111', after: 'bbbb222', commits: 1, changedFiles: ['README.md'] }));
      expect(d.action === 'pulled' && d.summary).toBe(`Pulled 1 commit on ${TRUNK} (aaaa111..bbbb222).`);
    });

    it('tells the caller to reinstall dependencies when package-lock.json changed', () => {
      const d = decidePullResult(
        input({
          before: 'aaaa111',
          after: 'bbbb222',
          commits: 2,
          changedFiles: ['package.json', 'package-lock.json'],
        }),
      );
      expect(d).toMatchObject({
        action: 'pulled',
        summary: `Pulled 2 commits on ${TRUNK} (aaaa111..bbbb222).`,
        lockfileChanged: true,
      });
      expect(d.action === 'pulled' && d.notes).toEqual([
        "package-lock.json changed: reinstall dependencies (this repo's install command)",
      ]);
    });

    it.each(['pnpm-lock.yaml', 'yarn.lock', 'uv.lock', 'Cargo.lock', 'go.sum'])('notes a changed %s', (file) => {
      const d = decidePullResult(input({ changedFiles: [file, 'README.md'] }));
      expect(d.action === 'pulled' && d.lockfileChanged).toBe(true);
      expect(d.action === 'pulled' && d.notes).toEqual([`${file} changed: reinstall dependencies (this repo's install command)`]);
    });

    it('notes a lockfile in a subfolder under its path, once per file', () => {
      const d = decidePullResult(input({ changedFiles: ['web/yarn.lock', 'api/uv.lock'] }));
      expect(d.action === 'pulled' && d.notes).toHaveLength(2);
      expect(d.action === 'pulled' && d.notes[0]).toMatch(/^web\/yarn\.lock changed/);
    });
  });
});
