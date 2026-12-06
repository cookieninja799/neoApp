import { describe, expect, it } from './_jest.mjs';
import {
  codeFiles,
  decidePush,
  divergedRefusal,
  formatTime,
  nextRunStart,
  RUN_SCHEDULE,
  scheduleSummary,
  treeRefusal,
  windowDecision,
  type PushInput,
  type RemoteOnlyCommit,
} from '../push-decision.ts';
import { TRUNK, USER_AUTHOR } from '../settings.mjs';

/** A UTC instant from an ISO string; the tests write New York times with their offset (-05:00 EST, -04:00 EDT). */
const at = (iso: string) => new Date(iso);

/** A clean branch one commit ahead of its remote, outside any window unless the test says otherwise. */
const input = (over: Partial<PushInput>): PushInput => ({
  now: at('2026-11-19T14:00:00-05:00'),
  lastRunsCommit: at('2026-11-19T13:50:00-05:00'), // the 1:30 PM run's RUNS.md commit
  branch: TRUNK,
  clean: true,
  ahead: 1,
  behind: 0,
  forceWindow: false,
  authors: [USER_AUTHOR as string],
  ...over,
});

describe('the run schedule', () => {
  it('is read from the config: eight runs three hours apart in New York under the fixture, a 15-minute margin and a 2-hour allowance', () => {
    expect(RUN_SCHEDULE).toEqual({
      timeZone: 'America/New_York',
      starts: ['01:30', '04:30', '07:30', '10:30', '13:30', '16:30', '19:30', '22:30'],
      marginMinutes: 15,
      allowanceMinutes: 120,
    });
  });
});

describe('the push decision', () => {
  it('pushes outside every window when the last run has its RUNS.md commit', () => {
    expect(decidePush(input({}))).toEqual({ action: 'push', warnings: [] });
  });

  describe('window edges (the 7:30 PM run, 2026-11-19 EST)', () => {
    const before = at('2026-11-19T16:50:00-05:00'); // the 4:30 PM run's RUNS.md commit

    it('pushes 16 minutes before the window', () => {
      expect(decidePush(input({ now: at('2026-11-19T19:14:00-05:00'), lastRunsCommit: before }))).toEqual({ action: 'push', warnings: [] });
    });

    it('refuses 14 minutes before the window, naming the run and the next safe time', () => {
      const d = decidePush(input({ now: at('2026-11-19T19:16:00-05:00'), lastRunsCommit: before }));
      expect(d).toMatchObject({ action: 'refuse', refusal: 'window', nextSafe: at('2026-11-19T21:30:00-05:00') });
      expect(d.action === 'refuse' && d.reason).toMatch(/7:30 PM EST run/);
    });

    it('refuses exactly 15 minutes before the window', () => {
      expect(decidePush(input({ now: at('2026-11-19T19:15:00-05:00'), lastRunsCommit: before }))).toMatchObject({ refusal: 'window' });
    });

    it('refuses during the window while no RUNS.md commit has landed since it started', () => {
      expect(decidePush(input({ now: at('2026-11-19T20:10:00-05:00'), lastRunsCommit: before }))).toMatchObject({
        refusal: 'window',
        nextSafe: at('2026-11-19T21:30:00-05:00'),
      });
    });

    it('pushes once the run has a RUNS.md commit after its start', () => {
      expect(
        decidePush(input({ now: at('2026-11-19T20:50:00-05:00'), lastRunsCommit: at('2026-11-19T20:45:00-05:00') })),
      ).toEqual({ action: 'push', warnings: [] });
    });

    it('does not count a RUNS.md commit from before the window start (made in the margin)', () => {
      expect(
        decidePush(input({ now: at('2026-11-19T19:40:00-05:00'), lastRunsCommit: at('2026-11-19T19:20:00-05:00') })),
      ).toMatchObject({ refusal: 'window' });
    });

    it('treats a run with no RUNS.md commit at all (none on the remote trunk) as still going', () => {
      expect(decidePush(input({ now: at('2026-11-19T19:45:00-05:00'), lastRunsCommit: undefined }))).toMatchObject({ refusal: 'window' });
    });
  });

  describe('a run with no RUNS.md commit', () => {
    it('still refuses at 1 hour 59 minutes after the start', () => {
      expect(
        decidePush(input({ now: at('2026-11-19T21:29:00-05:00'), lastRunsCommit: at('2026-11-19T14:30:00-05:00') })),
      ).toMatchObject({ refusal: 'window' });
    });

    it('allows with a warning naming the missing run 2 hours after the start', () => {
      const d = decidePush(input({ now: at('2026-11-19T21:30:00-05:00'), lastRunsCommit: at('2026-11-19T14:30:00-05:00') }));
      expect(d.action).toBe('push');
      expect(d.action === 'push' && d.warnings).toEqual([expect.stringMatching(/no RUNS\.md commit .*7:30 PM EST run/)]);
    });
  });

  it('a run that looked finished early but whose RUNS.md commit came later still counts as going until that commit', () => {
    // A run starting 10:30 AM; its status said finished at 10:35, the run really ended with its RUNS.md commit at 10:46.
    // The status is not an input: only the RUNS.md commit time counts.
    const previous = at('2026-11-06T07:50:00-05:00'); // the 7:30 AM run's commit
    expect(decidePush(input({ now: at('2026-11-06T10:40:00-05:00'), lastRunsCommit: previous }))).toMatchObject({ refusal: 'window' });
    expect(decidePush(input({ now: at('2026-11-06T10:47:00-05:00'), lastRunsCommit: at('2026-11-06T10:46:00-05:00') }))).toEqual({
      action: 'push',
      warnings: [],
    });
  });

  describe('the 1:30 AM window, across midnight', () => {
    const evening = at('2026-11-19T23:40:00-05:00'); // the 10:30 PM run's RUNS.md commit, just before midnight

    it('pushes at 11:50 PM after the 10:30 PM run finished', () => {
      expect(decidePush(input({ now: at('2026-11-19T23:50:00-05:00'), lastRunsCommit: evening }))).toEqual({ action: 'push', warnings: [] });
    });

    it('refuses at 1:20 AM the next day, with the next safe time on that day', () => {
      const d = decidePush(input({ now: at('2026-11-20T01:20:00-05:00'), lastRunsCommit: evening }));
      expect(d).toMatchObject({ refusal: 'window', nextSafe: at('2026-11-20T03:30:00-05:00') });
      expect(d.action === 'refuse' && d.reason).toMatch(/1:30 AM EST run/);
    });

    it('starts the margin at 1:15 AM: 11:59 PM pushes, 1:16 AM refuses', () => {
      expect(decidePush(input({ now: at('2026-11-19T23:59:00-05:00'), lastRunsCommit: evening }))).toMatchObject({ action: 'push' });
      expect(decidePush(input({ now: at('2026-11-20T01:16:00-05:00'), lastRunsCommit: evening }))).toMatchObject({ refusal: 'window' });
    });

    it('pushes after the 1:30 AM run commits', () => {
      expect(
        decidePush(input({ now: at('2026-11-20T02:40:00-05:00'), lastRunsCommit: at('2026-11-20T02:31:00-05:00') })),
      ).toEqual({ action: 'push', warnings: [] });
    });
  });

  describe('daylight saving changes in New York', () => {
    it('spring forward (2026-03-08): the 7:30 AM run starts at 11:30 UTC, not 12:30', () => {
      const night = at('2026-03-08T08:50:00Z'); // 4:50 AM EDT, the 4:30 AM run's commit
      // 7:20 AM EDT. A fixed EST offset would read 6:20 AM and push.
      expect(decidePush(input({ now: at('2026-03-08T11:20:00Z'), lastRunsCommit: night }))).toMatchObject({
        refusal: 'window',
        nextSafe: at('2026-03-08T13:30:00Z'),
      });
      // The 1:30 AM run that night was still on EST (06:30 UTC); its allowance ends at 08:30 UTC, the 4:30 AM EDT start,
      // inside that run's window, so nextSafe moves on to that run's allowance end (10:30 UTC).
      expect(decidePush(input({ now: at('2026-03-08T06:20:00Z'), lastRunsCommit: at('2026-03-08T03:40:00Z') }))).toMatchObject({
        refusal: 'window',
        nextSafe: at('2026-03-08T10:30:00Z'),
      });
    });

    it('fall back (2026-11-01): the 4:30 AM run starts at 09:30 UTC, not 08:30', () => {
      const night = at('2026-11-01T07:10:00Z'); // 2:10 AM EST, the 1:30 AM run's commit
      // 3:20 AM EST. A fixed EDT offset would read 4:20 AM and refuse.
      expect(decidePush(input({ now: at('2026-11-01T08:20:00Z'), lastRunsCommit: night }))).toEqual({ action: 'push', warnings: [] });
      expect(decidePush(input({ now: at('2026-11-01T09:20:00Z'), lastRunsCommit: night }))).toMatchObject({
        refusal: 'window',
        nextSafe: at('2026-11-01T11:30:00Z'),
      });
    });

    it('fall back (2026-11-01): the 1:30 AM run, still on EDT, starts at 05:30 UTC and its allowance ends at 2:30 AM EST', () => {
      expect(decidePush(input({ now: at('2026-11-01T05:20:00Z'), lastRunsCommit: at('2026-10-31T16:50:00-04:00') }))).toMatchObject({
        refusal: 'window',
        nextSafe: at('2026-11-01T07:30:00Z'),
      });
    });

    it('names a run by the zone short name in force at its start (EDT in summer, EST in winter)', () => {
      const summer = decidePush(input({ now: at('2026-07-15T19:40:00-04:00'), lastRunsCommit: at('2026-07-15T14:30:00-04:00') }));
      expect(summer.action === 'refuse' && summer.reason).toMatch(/7:30 PM EDT run/);
      const winter = decidePush(input({ now: at('2026-01-15T19:40:00-05:00'), lastRunsCommit: at('2026-01-15T14:30:00-05:00') }));
      expect(winter.action === 'refuse' && winter.reason).toMatch(/7:30 PM EST run/);
    });
  });

  describe('a schedule in another zone', () => {
    const utcSchedule = { timeZone: 'UTC', starts: ['06:00'], marginMinutes: 15, allowanceMinutes: 120 };

    it('reads the start times as wall-clock times in that zone and names the zone', () => {
      const d = decidePush(input({ now: at('2026-11-19T06:10:00Z'), lastRunsCommit: undefined }), utcSchedule);
      expect(d).toMatchObject({ refusal: 'window', nextSafe: at('2026-11-19T08:00:00Z') });
      expect(d.action === 'refuse' && d.reason).toMatch(/6:00 AM UTC run/);
    });
  });

  describe('no run schedule', () => {
    const none = { timeZone: 'UTC', starts: [] as string[], marginMinutes: 15, allowanceMinutes: 120 };

    it('never refuses for time, with or without a RUNS.md commit', () => {
      for (const hour of [0, 1, 7, 13, 19, 22]) {
        const now = new Date(Date.UTC(2026, 10, 19, hour, 35));
        expect(decidePush(input({ now, lastRunsCommit: undefined }), none)).toEqual({ action: 'push', warnings: [] });
      }
      expect(windowDecision({ now: at('2026-11-19T19:40:00-05:00'), lastRunsCommit: undefined, forceWindow: false }, none)).toEqual({
        action: 'clear',
        warnings: [],
      });
    });

    it('says in the summary that no routine schedule is set', () => {
      const line = scheduleSummary(at('2026-11-22T12:24:00Z'), undefined, none);
      expect(line).toContain('no routine schedule is set');
      expect(line).toContain('./wf push is open');
    });
  });

  describe('the tree and the branch', () => {
    it('refuses a dirty tree', () => {
      expect(decidePush(input({ clean: false }))).toMatchObject({ action: 'refuse', refusal: 'dirty' });
    });

    it('allows the trunk', () => {
      expect(decidePush(input({ branch: TRUNK }))).toEqual({ action: 'push', warnings: [] });
    });

    it('refuses a detached HEAD', () => {
      expect(decidePush(input({ branch: undefined }))).toMatchObject({ action: 'refuse', refusal: 'detached' });
    });

    it('refuses a branch still behind its remote after the rebase', () => {
      expect(decidePush(input({ behind: 2 }))).toMatchObject({ action: 'refuse', refusal: 'behind' });
    });

    it('has nothing to do when the branch is not ahead', () => {
      expect(decidePush(input({ ahead: 0 }))).toEqual({ action: 'nothing', warnings: [] });
    });

    it('refuses a commit ahead of the remote by another author and names the amend', () => {
      const d = decidePush(input({ authors: ['Other <other@example.com> 1795192054 -0500'] }));
      expect(d).toMatchObject({ action: 'refuse', refusal: 'author' });
      if (d.action !== 'refuse') return;
      expect(d.reason).toContain('Other <other@example.com>');
      expect(d.reason).toContain(
        'git -c user.name="Test User" -c user.email="user@example.com" commit --amend --no-edit --author="Test User <user@example.com>"',
      );
      expect(d.reason).not.toContain('warning');
    });

    it('pushes when the commits ahead of the remote name the user', () => {
      expect(decidePush(input({ authors: [USER_AUTHOR as string] }))).toEqual({ action: 'push', warnings: [] });
    });

    it('does not apply the author check when nothing is ahead of the remote', () => {
      expect(decidePush(input({ ahead: 0, authors: ['Other <other@example.com>'] }))).toEqual({
        action: 'nothing',
        warnings: [],
      });
    });

    it('gives the tree refusal on its own, before any fetch', () => {
      expect(treeRefusal({ branch: undefined, clean: true })).toMatchObject({ refusal: 'detached' });
      expect(treeRefusal({ branch: TRUNK, clean: false })).toMatchObject({ refusal: 'dirty' });
      expect(treeRefusal({ branch: TRUNK, clean: true })).toBeUndefined();
      expect(treeRefusal({ branch: TRUNK, clean: false, blocking: ['a', 'b', 'c', 'd', 'e'] })?.reason).toBe(
        'the working tree has uncommitted or untracked changes (a, b, c and 2 more): commit or stash them first.',
      );
    });
  });

  describe('--force-window', () => {
    const inWindow = { now: at('2026-11-19T19:40:00-05:00'), lastRunsCommit: at('2026-11-19T14:30:00-05:00') };

    it('lifts the window refusal, with a warning that says so', () => {
      const d = decidePush(input({ ...inWindow, forceWindow: true }));
      expect(d.action).toBe('push');
      expect(d.action === 'push' && d.warnings).toEqual([expect.stringMatching(/--force-window.*7:30 PM EST run/)]);
    });

    it('lifts nothing else: dirty, detached, behind and another author still refuse', () => {
      expect(decidePush(input({ ...inWindow, forceWindow: true, clean: false }))).toMatchObject({ refusal: 'dirty' });
      expect(decidePush(input({ ...inWindow, forceWindow: true, branch: undefined }))).toMatchObject({ refusal: 'detached' });
      expect(decidePush(input({ ...inWindow, forceWindow: true, behind: 1 }))).toMatchObject({ refusal: 'behind' });
      expect(decidePush(input({ ...inWindow, forceWindow: true, authors: ['Other <other@example.com>'] }))).toMatchObject({
        refusal: 'author',
      });
    });

    it('changes nothing outside a window', () => {
      expect(decidePush(input({ forceWindow: true }))).toEqual({ action: 'push', warnings: [] });
    });
  });

  it('says how to check the run is really going, and offers --force-window and --dry-run, in a window refusal', () => {
    const d = decidePush(input({ now: at('2026-11-19T19:40:00-05:00'), lastRunsCommit: undefined }));
    expect(d.action === 'refuse' && d.reason).toContain('docs/agents/environments.md, "Run windows"');
    expect(d.action === 'refuse' && d.reason).toMatch(/--force-window/);
    expect(d.action === 'refuse' && d.reason).toContain('./wf push --dry-run');
  });
});

describe('the schedule summary (the preflight line)', () => {
  it('reads 12:24 PM as the afternoon, names the next run and says push is open', () => {
    const line = scheduleSummary(at('2026-11-22T12:24:00-05:00'), at('2026-11-22T11:00:00-05:00'));
    expect(line).toBe('Sun, Nov 22, 12:24 PM EST · next run starts Sun, Nov 22, 1:30 PM EST · ./wf push is open');
  });

  it('says push is refused until the allowance ends inside a run window with no RUNS.md commit yet', () => {
    const line = scheduleSummary(at('2026-11-22T19:20:00-05:00'), at('2026-11-22T11:00:00-05:00'));
    expect(line).toContain('7:20 PM EST');
    expect(line).toContain('refused until Sun, Nov 22, 9:30 PM EST (or a RUNS.md commit on origin/main)');
  });

  it('finds the next start across midnight', () => {
    expect(nextRunStart(at('2026-11-22T23:00:00-05:00')).toISOString()).toBe(at('2026-11-23T01:30:00-05:00').toISOString());
  });

  it('formats a time with the zone short name', () => {
    expect(formatTime(at('2026-07-04T12:00:00Z'), 'America/New_York')).toBe('Sat, Jul 4, 8:00 AM EDT');
    expect(formatTime(at('2026-07-04T12:00:00Z'), 'UTC')).toBe('Sat, Jul 4, 12:00 PM UTC');
  });
});

describe('which pushed files need the whole check', () => {
  it('counts everything outside docs/ except Markdown', () => {
    expect(codeFiles(['CLAUDE.md', 'docs/agents/environments.md', '.claude/skills/retro/SKILL.md', 'docs/plans/x/spec.md'])).toEqual([]);
  });

  it('keeps code, config and data, once each', () => {
    expect(codeFiles(['src/push.mjs', 'README.md', 'package.json', 'src/push.mjs', 'docs/fixtures/a.csv'])).toEqual([
      'src/push.mjs',
      'package.json',
    ]);
  });
});

describe('a branch diverged from its remote copy', () => {
  const commit = (hash: string, over: Partial<RemoteOnlyCommit> = {}): RemoteOnlyCommit => ({
    hash: hash.padEnd(40, '0'),
    subject: `commit ${hash}`,
    patchInHead: false,
    onTrunk: false,
    ...over,
  });

  it('refuses a branch rebased onto the trunk whose remote commits are already on HEAD by patch, naming the commits and --force-with-lease', () => {
    const d = divergedRefusal({
      branch: 'search-box',
      remoteOnly: [commit('7085e8a', { patchInHead: true }), commit('28bbc9d', { patchInHead: true })],
    });
    expect(d).toMatchObject({ action: 'refuse', refusal: 'diverged' });
    expect(d?.reason).toContain('origin/search-box');
    expect(d?.reason).toContain('7085e8a commit 7085e8a; 28bbc9d commit 28bbc9d');
    expect(d?.reason).toContain('git push --force-with-lease origin search-box');
    expect(d?.reason).toContain('git reset --hard origin/search-box');
    expect(d?.reason).toContain('git merge origin/search-box');
    expect(d?.reason).toContain('nothing was rebased or pushed');
  });

  it('refuses when the remote commits HEAD lacks are all on the remote trunk', () => {
    const d = divergedRefusal({ branch: 'feature', remoteOnly: [commit('aaaaaaa', { onTrunk: true }), commit('bbbbbbb', { onTrunk: true })] });
    expect(d).toMatchObject({ refusal: 'diverged' });
    expect(d?.reason).toContain('aaaaaaa commit aaaaaaa; bbbbbbb commit bbbbbbb');
  });

  it('refuses a mixed case and names the new commit, which a force-push would drop', () => {
    const d = divergedRefusal({ branch: 'feature', remoteOnly: [commit('aaaaaaa', { patchInHead: true }), commit('ccccccc')] });
    expect(d).toMatchObject({ refusal: 'diverged' });
    expect(d?.reason).toContain('1 new commit(s) someone pushed there (ccccccc commit ccccccc)');
    expect(d?.reason).toContain('git cherry-pick ccccccc');
  });

  it('lets a remote with a genuinely new commit rebase as before', () => {
    expect(divergedRefusal({ branch: 'feature', remoteOnly: [commit('ccccccc')] })).toBeUndefined();
  });

  it('lets a plain behind-by-one with no divergence rebase as before', () => {
    expect(divergedRefusal({ branch: 'feature', remoteOnly: [commit('ddddddd')] })).toBeUndefined();
    expect(divergedRefusal({ branch: 'feature', remoteOnly: [] })).toBeUndefined();
  });

  it('on the trunk, does not count commits as stale for being on the remote trunk (they are its own)', () => {
    expect(divergedRefusal({ branch: TRUNK, remoteOnly: [commit('eeeeeee', { onTrunk: true })] })).toBeUndefined();
    expect(divergedRefusal({ branch: TRUNK, remoteOnly: [commit('eeeeeee', { onTrunk: true, patchInHead: true })] })).toMatchObject({
      refusal: 'diverged',
    });
  });

  it('lists five commits, then how many more', () => {
    const many = ['1111111', '2222222', '3333333', '4444444', '5555555', '6666666', '7777777'].map((h) => commit(h, { patchInHead: true }));
    const d = divergedRefusal({ branch: 'feature', remoteOnly: many });
    expect(d?.reason).toContain('7 stale commit(s)');
    expect(d?.reason).toContain('5555555 commit 5555555 and 2 more');
    expect(d?.reason).not.toContain('6666666');
  });
});
