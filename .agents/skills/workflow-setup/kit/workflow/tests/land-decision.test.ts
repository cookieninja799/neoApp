import { describe, expect, it } from './_jest.mjs';
import { conflictStop, isSpecPath, planLand, resolveSpecTableConflict, startRefusal, tempBranch } from '../land-decision.ts';
import { windowDecision } from '../push-decision.ts';

// The pure decisions of `./wf land <branch>`. `land.test.ts` runs the sequence on a scratch repo.

const start = (over: Partial<Parameters<typeof startRefusal>[0]> = {}) =>
  startRefusal({ target: 'feature', current: 'main', blocking: '', rebasing: false, continuing: false, ...over });

describe('startRefusal', () => {
  it('lets a clean main checkout start a land', () => {
    expect(start()).toBeUndefined();
  });

  it('refuses the trunk and a land branch as the target', () => {
    expect(start({ target: 'main' })?.reason).toContain('./wf push');
    expect(start({ target: 'land/feature' })?.reason).toContain('throwaway');
  });

  it('refuses a dirty tree and names the files', () => {
    expect(start({ blocking: 'src/a.ts' })?.reason).toContain('src/a.ts');
  });

  it('refuses outside the main checkout, since it fast-forwards main there', () => {
    expect(start({ current: 'other' })?.reason).toContain('where main is checked out');
    expect(start({ current: undefined })?.reason).toContain('detached');
  });

  it('points a fresh run on a stopped land at --continue or the abandon commands', () => {
    const reason = start({ current: tempBranch('feature') })?.reason;
    expect(reason).toContain('./wf land feature --continue');
    expect(reason).toContain('git branch -D land/feature');
  });

  it('refuses while a rebase is in progress, with the next step', () => {
    expect(start({ rebasing: true })?.reason).toContain('git rebase --abort');
    expect(start({ rebasing: true, continuing: true, current: undefined })?.reason).toContain('git rebase --continue, then ./wf land feature --continue');
  });

  it('continues only on the stopped land branch', () => {
    expect(start({ continuing: true, current: 'land/feature' })).toBeUndefined();
    expect(start({ continuing: true, current: 'main' })?.reason).toContain('no stopped land of feature');
  });
});

const plan = (over: Partial<Parameters<typeof planLand>[0]> = {}) =>
  planLand({
    target: 'feature',
    hasLocal: true,
    hasRemote: false,
    remoteOnly: [],
    trunkAhead: [],
    toLand: 2,
    onOriginTrunk: false,
    authors: ['Test User <user@example.com>', 'Test User <user@example.com>'],
    ...over,
  });

describe('planLand', () => {
  it('lands a local branch behind origin/main with a rebase', () => {
    expect(plan()).toEqual({ action: 'land', source: 'feature', toLand: 2, rebase: true });
  });

  it('skips the rebase when the branch is already on origin/main', () => {
    expect(plan({ onOriginTrunk: true })).toMatchObject({ action: 'land', rebase: false });
  });

  it('lands origin/<branch> when there is no local branch', () => {
    expect(plan({ hasLocal: false, hasRemote: true })).toMatchObject({ action: 'land', source: 'origin/feature' });
  });

  it('refuses a branch that exists nowhere', () => {
    expect(plan({ hasLocal: false })).toMatchObject({ action: 'refuse' });
  });

  it('is a no-op with a message when every commit is already on origin/main', () => {
    const p = plan({ toLand: 0 });
    expect(p.action).toBe('nothing');
    expect(p.action === 'nothing' && p.reason).toContain('already on origin/main');
  });

  it('refuses a commit to land by another author and names the amend', () => {
    const p = plan({ authors: ['Other <other@example.com>'] });
    expect(p.action).toBe('refuse');
    if (p.action !== 'refuse') return;
    expect(p.reason).toContain('Other <other@example.com>');
    expect(p.reason).toContain(
      'git -c user.name="Test User" -c user.email="user@example.com" commit --amend --no-edit --author="Test User <user@example.com>"',
    );
    expect(p.reason).not.toContain('warning');
  });

  it('lands when the commits to land name the user', () => {
    expect(plan({ authors: ['Test User <user@example.com>', 'Test User <user@example.com>'] })).toMatchObject({
      action: 'land',
    });
  });

  it('does not apply the author check when nothing is ahead of origin/main', () => {
    const p = plan({ toLand: 0, authors: ['Other <other@example.com>'] });
    expect(p.action).toBe('nothing');
  });

  it('refuses when origin/<branch> has work the local branch lacks, and names it', () => {
    const p = plan({
      hasRemote: true,
      remoteOnly: [
        { hash: 'aaaaaaa111', subject: 'stale copy', patchInHead: true, onTrunk: false },
        { hash: 'bbbbbbb222', subject: 'routine work', patchInHead: false, onTrunk: false },
      ],
    });
    expect(p.action).toBe('refuse');
    expect(p.action === 'refuse' && p.reason).toContain('bbbbbbb routine work');
    expect(p.action === 'refuse' && p.reason).not.toContain('stale copy');
  });

  it('lands over a stale remote copy (the branch was rebased locally)', () => {
    const p = plan({ hasRemote: true, remoteOnly: [{ hash: 'aaaaaaa', subject: 'old', patchInHead: true, onTrunk: false }] });
    expect(p.action).toBe('land');
  });

  it('refuses when the local main has unpushed commits', () => {
    const p = plan({ trunkAhead: ['ccccccc local'] });
    expect(p.action === 'refuse' && p.reason).toContain('./wf push');
  });
});

describe('conflictStop', () => {
  it('names the files and the resume and abandon commands', () => {
    const msg = conflictStop('feature', ['src/a.ts']);
    expect(msg).toContain('src/a.ts');
    expect(msg).toContain('git rebase --continue, then ./wf land feature --continue');
    expect(msg).toContain('git rebase --abort');
  });
});

describe('the shared window check', () => {
  it('refuses inside a run window and --force-window lifts it', () => {
    // 7:20 AM in New York on a winter day (the fixture's zone): 10 minutes before the 7:30 AM run (the 4:30 AM run's
    // allowance ended at 6:30).
    const now = new Date('2026-12-03T12:20:00Z');
    expect(windowDecision({ now, lastRunsCommit: undefined, forceWindow: false })).toMatchObject({ action: 'refuse', refusal: 'window' });
    expect(windowDecision({ now, lastRunsCommit: undefined, forceWindow: true }).action).toBe('clear');
  });
});

describe('resolveSpecTableConflict', () => {
  const header = '| # | Ticket | Blocked by | Status |\n|---|---|---|---|';
  const row = (n: string, status: string) => `| ${n} | [T${n}](issues/${n}-t.md) | None | ${status} |`;
  const statuses: Record<string, string> = { 'issues/21-t.md': 'done', 'issues/22-t.md': 'done' };
  const statusOf = (t: string) => statuses[t];

  it('takes each row status from its ticket when only Status cells conflict', () => {
    const text = [
      header,
      '<<<<<<< HEAD',
      row('21', 'done'),
      row('22', 'ready-for-agent'),
      '=======',
      row('21', 'ready-for-agent'),
      row('22', 'done'),
      '>>>>>>> abc (Feature 22)',
      row('23', 'ready-for-agent'),
      '',
    ].join('\n');
    expect(resolveSpecTableConflict(text, statusOf)).toBe([header, row('21', 'done'), row('22', 'done'), row('23', 'ready-for-agent'), ''].join('\n'));
  });

  it('ignores a diff3 base section', () => {
    const text = ['<<<<<<< HEAD', row('21', 'done'), '||||||| base', row('21', 'x'), '=======', row('21', 'y'), '>>>>>>> abc'].join('\n');
    expect(resolveSpecTableConflict(text, statusOf)).toBe(row('21', 'done'));
  });

  it('stops on a conflict outside the Status cells', () => {
    const other = ['<<<<<<< HEAD', row('21', 'done'), '=======', '| 21 | [Renamed](issues/21-t.md) | None | done |', '>>>>>>> abc'].join('\n');
    expect(resolveSpecTableConflict(other, statusOf)).toBeUndefined();
    const prose = ['<<<<<<< HEAD', 'some prose', '=======', 'other prose', '>>>>>>> abc'].join('\n');
    expect(resolveSpecTableConflict(prose, statusOf)).toBeUndefined();
    const added = ['<<<<<<< HEAD', row('21', 'done'), '=======', row('21', 'done'), row('22', 'done'), '>>>>>>> abc'].join('\n');
    expect(resolveSpecTableConflict(added, statusOf)).toBeUndefined();
  });

  it('stops when a ticket status cannot be read', () => {
    const text = ['<<<<<<< HEAD', row('24', 'done'), '=======', row('24', 'ready-for-agent'), '>>>>>>> abc'].join('\n');
    expect(resolveSpecTableConflict(text, statusOf)).toBeUndefined();
  });

  it('only applies to plan specs', () => {
    expect(isSpecPath('docs/plans/billing/spec.md')).toBe(true);
    expect(isSpecPath('docs/plans/billing/issues/12-x.md')).toBe(false);
    expect(isSpecPath('docs/plans/search.md')).toBe(false);
  });
});
