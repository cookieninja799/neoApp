// The push decision of `./wf push` (push.mjs): the time, the run schedule, the latest RUNS.md commit on the
// remote trunk and the branch's state in; push, nothing to push, or refuse with a reason (and, for a run window,
// the next safe time) out. Pure, so tests cover it; the command only runs git and prints. Written in erasable
// TypeScript only, so node runs it without a build step.

import { authorRefusal } from './author-check.mjs';
import { ORIGIN_TRUNK, REMOTE, RUN_SCHEDULE, TRUNK, USER_AUTHOR } from './settings.mjs';

/**
 * The run schedule is written in config.json (`runSchedule`) and read through settings.mjs. Start times are
 * wall-clock times in `timeZone`, whatever the machine's own zone. A run counts as going from `marginMinutes`
 * before its start until a commit touching a RUNS.md lands on the remote trunk after the start; with none
 * `allowanceMinutes` after the start, pushing is allowed with a warning. With no `starts` there is no run
 * window and pushing is never refused for time.
 */
export { RUN_SCHEDULE };

export type RunSchedule = { timeZone: string; starts: string[]; marginMinutes: number; allowanceMinutes: number };

/** The git arguments that read the latest RUNS.md commit time on the remote trunk, for `windowDecision`'s `lastRunsCommit`. */
export const LAST_RUNS_COMMIT_ARGS = ['log', '-1', '--format=%cI', ORIGIN_TRUNK, '--', ':(glob)**/RUNS.md'];

export type PushInput = {
  now: Date;
  /** The latest commit on the remote trunk touching a RUNS.md (its committer time), or undefined when there is none. */
  lastRunsCommit: Date | undefined;
  /** The current branch, or undefined on a detached HEAD. */
  branch: string | undefined;
  /** No staged, unstaged or untracked changes. */
  clean: boolean;
  /** Commits on HEAD not yet on the remote, after the rebase. */
  ahead: number;
  /** Commits on the remote not on HEAD, after the rebase (anything but 0 means the rebase didn't take). */
  behind: number;
  /** Authors of the commits in `ahead` (`Name <email>`, or a `GIT_AUTHOR_IDENT` line). Ignored when `ahead` is 0. */
  authors: string[];
  forceWindow: boolean;
};

export type Refusal = 'author' | 'detached' | 'dirty' | 'diverged' | 'behind' | 'window';

export type PushDecision =
  | { action: 'push' | 'nothing'; warnings: string[] }
  | { action: 'refuse'; refusal: Refusal; reason: string; nextSafe?: Date };

type Refused = Extract<PushDecision, { action: 'refuse' }>;

/**
 * The refusals that need no fetch: detached HEAD, a dirty tree. `--force-window` never lifts these.
 * `blocking`, when given, names the changes that make the tree dirty (up to three, then how many more).
 */
export function treeRefusal({ branch, clean, blocking = [] }: Pick<PushInput, 'branch' | 'clean'> & { blocking?: string[] }): Refused | undefined {
  if (branch === undefined) return { action: 'refuse', refusal: 'detached', reason: 'HEAD is detached: check out the branch to push.' };
  if (!clean) {
    const named = blocking.length ? ` (${listFiles(blocking)})` : '';
    return { action: 'refuse', refusal: 'dirty', reason: `the working tree has uncommitted or untracked changes${named}: commit or stash them first.` };
  }
  return undefined;
}

/** A commit on <remote>/<branch> that HEAD lacks, as `push` finds it before rebasing. */
export type RemoteOnlyCommit = {
  hash: string;
  subject: string;
  /** `git cherry HEAD <remote>/<branch>` marks it `-`: a commit with the same patch is already on HEAD. */
  patchInHead: boolean;
  /** It is on the remote trunk (ignored when the branch is the trunk itself). */
  onTrunk: boolean;
};

/**
 * The commits on <remote>/<branch> that `head` lacks, from `git cherry -v <head> <remote>/<branch>` (`-` marks a
 * patch already on head) and `git rev-list <remote>/<branch> --not <head> <remote>/<trunk>` (those not on the
 * remote trunk; undefined when that list couldn't be read, e.g. no remote trunk, so none counts as on it).
 * Shared by `push` and `land`.
 */
export function parseRemoteOnly(cherry: string, notOnTrunk: string[] | undefined): RemoteOnlyCommit[] {
  const off = new Set(notOnTrunk ?? []);
  return cherry.split('\n').filter(Boolean).map((row) => {
    const [mark, hash, ...subject] = row.split(' ');
    return { hash, subject: subject.join(' '), patchInHead: mark === '-', onTrunk: notOnTrunk !== undefined && !off.has(hash) };
  });
}

/**
 * Whether rebasing onto <remote>/<branch> is safe. It is when every commit there that HEAD lacks is new work
 * someone pushed to the branch (the routine). When any of them is already on HEAD by patch or on the remote
 * trunk, the branch was rebased locally: rebasing again would replay the new trunk commits over the stale
 * copies, so refuse and name the safe options. `push` never runs them, and `--force-window` never lifts this.
 * A mixed case (stale commits plus new ones) refuses too and names the new ones, which a force-push would drop.
 */
export function divergedRefusal({ branch, remoteOnly }: { branch: string; remoteOnly: RemoteOnlyCommit[] }): Refused | undefined {
  const remoteRef = `${REMOTE}/${branch}`;
  const isStale = (c: RemoteOnlyCommit) => c.patchInHead || (branch !== TRUNK && c.onTrunk);
  const stale = remoteOnly.filter(isStale);
  if (!stale.length) return undefined;
  const fresh = remoteOnly.filter((c) => !isStale(c));
  const why =
    branch === TRUNK
      ? 'their patches are already on HEAD'
      : `their patches are already on HEAD or they are on ${ORIGIN_TRUNK}`;
  const reason =
    `${branch} and ${remoteRef} have diverged: the branch looks rebased locally. ${remoteRef} has ${stale.length} ` +
    `stale commit(s) HEAD lacks (${why}: ${listCommits(stale)})` +
    (fresh.length ? `, and ${fresh.length} new commit(s) someone pushed there (${listCommits(fresh)})` : '') +
    `. Rebasing onto ${remoteRef} would replay the rebased commits on top of their old copies, so nothing was rebased ` +
    'or pushed. Pick one, then run ./wf push again if it still applies: ' +
    (fresh.length
      ? `cherry-pick the new commit(s) onto ${branch} (git cherry-pick ${fresh.map(short).join(' ')}), then push the ` +
        `rebased branch yourself with git push --force-with-lease ${REMOTE} ${branch}`
      : `push the rebased branch yourself with git push --force-with-lease ${REMOTE} ${branch}`) +
    ' (push never forces); ' +
    `or reset ${branch} to its remote copy (git reset --hard ${remoteRef}) and redo the work there; ` +
    `or merge it instead of rebasing (git merge ${remoteRef}).`;
  return { action: 'refuse', refusal: 'diverged', reason };
}

const short = (c: RemoteOnlyCommit) => c.hash.slice(0, 7);

/** Up to five commits as `hash subject`, then how many more. */
const listCommits = (commits: RemoteOnlyCommit[]) => listUpTo(commits, 5, (c) => `${short(c)} ${c.subject}`, '; ');

/** The first `limit` items, each formatted, then how many more. */
function listUpTo<T>(items: T[], limit: number, format: (item: T) => string, separator = ', '): string {
  const shown = items.slice(0, limit).map(format).join(separator);
  return items.length > limit ? `${shown} and ${items.length - limit} more` : shown;
}

/** Up to three paths, then how many more. */
export function listFiles(files: string[]): string {
  return listUpTo(files, 3, (f) => f);
}

export function decidePush(input: PushInput, schedule: RunSchedule = RUN_SCHEDULE): PushDecision {
  const tree = treeRefusal(input);
  if (tree) return tree;
  if (input.behind > 0) {
    return {
      action: 'refuse',
      refusal: 'behind',
      reason: `the branch is still ${input.behind} behind its remote after the rebase: rebase onto it, then push again.`,
    };
  }
  if (input.ahead > 0) {
    const author = authorRefusal(input.authors.length ? input.authors : ['']);
    if (author) return { action: 'refuse', refusal: 'author', reason: author };
  }

  const window = windowDecision(input, schedule);
  if (window.action === 'refuse') return window;

  return { action: input.ahead > 0 ? 'push' : 'nothing', warnings: window.warnings };
}

/**
 * The run-window part of the decision, shared by `./wf push` and `./wf land`: refuse while a run counts as
 * going (unless `forceWindow`), warn when one is overdue, otherwise clear. With no run starts it is always clear.
 */
export function windowDecision(
  { now, lastRunsCommit, forceWindow }: Pick<PushInput, 'now' | 'lastRunsCommit' | 'forceWindow'>,
  schedule: RunSchedule = RUN_SCHEDULE,
): { action: 'clear'; warnings: string[] } | Refused {
  const warnings: string[] = [];
  if (!schedule.starts.length) return { action: 'clear', warnings };
  const current = runWindow(now, lastRunsCommit, schedule);
  if (current.state === 'going') {
    const run = `the ${current.name} run`;
    if (!forceWindow) {
      const nextSafe = current.allowanceEnd;
      return {
        action: 'refuse',
        refusal: 'window',
        nextSafe,
        reason:
          `${run} counts as going (from ${schedule.marginMinutes} minutes before its start until a RUNS.md commit lands on ` +
          `${ORIGIN_TRUNK}). Next safe time: once that commit lands, or ${formatTime(nextSafe, schedule.timeZone)} without one. ` +
          `To see whether the run is really still going, check its session status (docs/agents/environments.md, "Run ` +
          `windows"); if it has finished, run ./wf push --force-window (it lifts only this refusal; ` +
          './wf push --dry-run shows the decision without pushing).',
      };
    }
    warnings.push(`--force-window: pushing although ${run} counts as going.`);
  } else if (current.state === 'overdue') {
    warnings.push(
      `no RUNS.md commit on ${ORIGIN_TRUNK} since the ${current.name} run started, more than ${schedule.allowanceMinutes / 60} hours ago: ` +
        'it may have failed or still be going (check its session status).',
    );
  }

  return { action: 'clear', warnings };
}

type Window =
  | { state: 'clear' }
  | { state: 'going' | 'overdue'; name: string; allowanceEnd: Date };

const MINUTE = 60_000;

/** The state of the latest run whose margin has begun: still going, finished (clear), or past its allowance. */
function runWindow(now: Date, lastRunsCommit: Date | undefined, schedule: RunSchedule): Window {
  const margin = schedule.marginMinutes * MINUTE;
  // Every start from yesterday to tomorrow in the schedule's zone; the latest whose margin has begun is the one that matters
  // (starts are hours apart, so an earlier run is past its allowance).
  const today = calendarDay(now, schedule.timeZone);
  const starts = [-1, 0, 1].flatMap((offset) =>
    schedule.starts.map((hhmm) => ({ hhmm, at: zonedTime(addDays(today, offset), hhmm, schedule.timeZone) })),
  );
  const current = starts
    .filter((s) => s.at.getTime() - margin <= now.getTime())
    .reduce<(typeof starts)[number] | undefined>((latest, s) => (!latest || s.at > latest.at ? s : latest), undefined);
  if (!current) return { state: 'clear' };

  if (lastRunsCommit && lastRunsCommit.getTime() >= current.at.getTime()) return { state: 'clear' };
  let allowanceEnd = new Date(current.at.getTime() + schedule.allowanceMinutes * MINUTE);
  const name = `${formatClock(current.hhmm)} ${zoneName(current.at, schedule.timeZone)}`;
  const going = now < allowanceEnd;
  // The allowance end can land inside a later run's window (a daylight-saving change shortens the gap between starts):
  // the next safe time moves on to the end of that window, so the time named is one when push is open.
  for (const later of starts.filter((s) => s.at > current.at).sort((a, b) => a.at.getTime() - b.at.getTime())) {
    if (allowanceEnd.getTime() >= later.at.getTime() - margin) {
      allowanceEnd = new Date(Math.max(allowanceEnd.getTime(), later.at.getTime() + schedule.allowanceMinutes * MINUTE));
    }
  }
  return { state: going ? 'going' : 'overdue', name, allowanceEnd };
}

type Day = { year: number; month: number; day: number };

function parts(date: Date, timeZone: string) {
  const fields = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: string) => Number(fields.find((f) => f.type === type)?.value);
  return { year: get('year'), month: get('month'), day: get('day'), hour: get('hour'), minute: get('minute') };
}

/** The zone's short name at that instant (`EST`, `EDT`, `UTC`, `GMT+1`). */
function zoneName(date: Date, timeZone: string): string {
  const fields = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'short' }).formatToParts(date);
  return fields.find((f) => f.type === 'timeZoneName')?.value ?? timeZone;
}

function calendarDay(date: Date, timeZone: string): Day {
  const { year, month, day } = parts(date, timeZone);
  return { year, month, day };
}

function addDays({ year, month, day }: Day, days: number): Day {
  const d = new Date(Date.UTC(year, month - 1, day + days));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

/** The instant a wall-clock time on `day` happens in `timeZone` (the schedule's times are never in a DST gap). */
function zonedTime(day: Day, hhmm: string, timeZone: string): Date {
  const [hour, minute] = hhmm.split(':').map(Number);
  const wall = Date.UTC(day.year, day.month - 1, day.day, hour, minute);
  // Guess the instant as if the zone were UTC, read the zone's clock at that guess, and shift by the difference; once
  // more in case the shift crossed a DST change.
  let instant = wall;
  for (let i = 0; i < 2; i++) {
    const p = parts(new Date(instant), timeZone);
    const seen = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
    instant += wall - seen;
  }
  return new Date(instant);
}

/** `19:30` → `7:30 PM`. */
function formatClock(hhmm: string): string {
  const [hour, minute] = hhmm.split(':').map(Number);
  return `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
}

/** An instant as the schedule's zone shows it, e.g. `Thu, Nov 19, 9:30 PM EST`. */
export function formatTime(date: Date, timeZone = RUN_SCHEDULE.timeZone): string {
  const text = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
  return `${text} ${zoneName(date, timeZone)}`;
}

/** The first run start after `now`. Only called with at least one start. */
export function nextRunStart(now: Date, schedule: RunSchedule = RUN_SCHEDULE): Date {
  const today = calendarDay(now, schedule.timeZone);
  const starts = [0, 1].flatMap((offset) => schedule.starts.map((hhmm) => zonedTime(addDays(today, offset), hhmm, schedule.timeZone)));
  return starts.filter((s) => s > now).reduce((first, s) => (s < first ? s : first));
}

/** What the preflight prints: the time in the schedule's zone with AM/PM, the next run, and whether `./wf push` is open. */
export function scheduleSummary(now: Date, lastRunsCommit: Date | undefined, schedule: RunSchedule = RUN_SCHEDULE): string {
  if (!schedule.starts.length) return `${formatTime(now, schedule.timeZone)} · no routine schedule is set (runSchedule in .agents/workflow/config.json) · ./wf push is open`;
  const decision = decidePush(
    { now, lastRunsCommit, branch: TRUNK, clean: true, ahead: 1, behind: 0, forceWindow: false, authors: USER_AUTHOR ? [USER_AUTHOR] : [] },
    schedule,
  );
  const push =
    decision.action === 'refuse' && decision.refusal === 'window' && decision.nextSafe
      ? `./wf push refused until ${formatTime(decision.nextSafe, schedule.timeZone)} (or a RUNS.md commit on ${ORIGIN_TRUNK})`
      : './wf push is open';
  return `${formatTime(now, schedule.timeZone)} · next run starts ${formatTime(nextRunStart(now, schedule), schedule.timeZone)} · ${push}`;
}

/**
 * The pushed files that need the whole `./wf check`: anything outside docs/ except Markdown (READMEs, skills),
 * which no repo check step reads. Each once, in the order given. Empty means the plan check alone.
 */
export function codeFiles(files: string[]): string[] {
  return [...new Set(files.filter((f) => !f.startsWith('docs/') && !f.endsWith('.md')))];
}
