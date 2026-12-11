// The decisions of `./wf land <branch>` (land.mjs): the checkout's and the branch's state in; a step or a
// refusal out. Pure, so tests cover it; the command only runs git and prints. Written in erasable TypeScript
// only, so node runs it without a build step.
//
// The run-window decision is `windowDecision` in push-decision.ts, shared with `./wf push`.

import { authorRefusal } from './author-check.mjs';
import { ticketStatus, ticketStatusLine } from './plan-check.ts';
import type { RemoteOnlyCommit } from './push-decision.ts';
import { ORIGIN_TRUNK, PLANS_DIR, REMOTE, TRUNK } from './settings.mjs';

export type LandRefusal = { action: 'refuse'; reason: string };

/** The throwaway local branch the rebase happens on. The branch itself and its remote copy are never moved. */
export const tempBranch = (target: string) => `land/${target}`;

const abandonCommands = (target: string) => `git checkout ${TRUNK} && git branch -D ${tempBranch(target)}`;

export type StartInput = {
  /** The branch to land, as given on the command line. */
  target: string;
  /** The branch checked out here, or undefined on a detached HEAD. */
  current: string | undefined;
  /** What makes the tree dirty (staged, unstaged or untracked), listed by push-decision.ts's `listFiles`; empty when clean. */
  blocking: string;
  /** A rebase is in progress in this checkout. */
  rebasing: boolean;
  /** `--continue` was passed. */
  continuing: boolean;
};

/**
 * The refusals that need no fetch. `land` runs from the checkout where the trunk is checked out (it fast-forwards
 * that branch), or with `--continue` from the throwaway branch a stopped land left behind.
 */
export function startRefusal({ target, current, blocking, rebasing, continuing }: StartInput): LandRefusal | undefined {
  const refuse = (reason: string): LandRefusal => ({ action: 'refuse', reason });
  if (target === TRUNK) return refuse(`land puts another branch onto ${TRUNK}; to push ${TRUNK} itself, use ./wf push.`);
  if (target.startsWith('land/')) return refuse(`${target} is a land's own throwaway branch: name the branch it lands (./wf land <branch>).`);
  if (rebasing) {
    return refuse(
      continuing
        ? 'the rebase is still in progress: resolve the conflicted files, git add them and git rebase --continue, then ' +
            `./wf land ${target} --continue.`
        : 'a rebase is in progress in this checkout: finish it (git rebase --continue) or abandon it (git rebase --abort) first.',
    );
  }
  if (blocking) {
    return refuse(`the working tree has uncommitted or untracked changes (${blocking}): commit or stash them first.`);
  }
  if (continuing) {
    if (current !== tempBranch(target)) {
      return refuse(`there is no stopped land of ${target} here (this checkout is on ${current ?? 'a detached HEAD'}, not ${tempBranch(target)}).`);
    }
    return undefined;
  }
  if (current === tempBranch(target)) {
    return refuse(
      `a land of ${target} stopped here: run ./wf land ${target} --continue, or abandon it with ${abandonCommands(target)}.`,
    );
  }
  if (current !== TRUNK) {
    return refuse(
      `run land from the checkout where ${TRUNK} is checked out (this one is on ${current ?? 'a detached HEAD'}): it ` +
        `fast-forwards ${TRUNK} there.`,
    );
  }
  return undefined;
}

export type PlanInput = {
  target: string;
  /** The local branch `<target>` exists. */
  hasLocal: boolean;
  /** `<remote>/<target>` exists. */
  hasRemote: boolean;
  /**
   * With both: the commits on <remote>/<target> the local branch lacks, as push finds them. A commit whose
   * patch is on the local branch or that is on the remote trunk is a stale copy; any other is work the local branch lacks.
   */
  remoteOnly: RemoteOnlyCommit[];
  /** Commits on the local trunk that the remote trunk lacks (`hash subject`). */
  trunkAhead: string[];
  /** Commits of the branch whose patch the remote trunk lacks (`git cherry <remote>/<trunk> <source>` marks them `+`). */
  toLand: number;
  /** The remote trunk is an ancestor of the branch: no rebase is needed. */
  onOriginTrunk: boolean;
  /** Authors of the commits `toLand` counts. Ignored when `toLand` is 0. */
  authors: string[];
};

export type LandPlan =
  | LandRefusal
  | { action: 'nothing'; reason: string }
  | { action: 'land'; source: string; toLand: number; rebase: boolean };

/** What landing `<target>` takes, after the fetch: which ref to land, whether it needs a rebase, or why not. */
export function planLand(input: PlanInput): LandPlan {
  const { target, hasLocal, hasRemote, remoteOnly, trunkAhead, toLand, onOriginTrunk, authors } = input;
  const refuse = (reason: string): LandRefusal => ({ action: 'refuse', reason });
  if (!hasLocal && !hasRemote) return refuse(`there is no branch ${target}, here or on ${REMOTE}.`);
  const source = hasLocal ? target : `${REMOTE}/${target}`;

  const missing = remoteOnly.filter((c) => !c.patchInHead && !c.onTrunk);
  if (hasLocal && missing.length) {
    return refuse(
      `${REMOTE}/${target} has ${missing.length} commit(s) the local ${target} lacks (${missing.map((c) => `${c.hash.slice(0, 7)} ${c.subject}`).join('; ')}): ` +
        `landing the local branch would leave them out. Bring them into ${target} first (on ${target}: git merge ${REMOTE}/${target}), ` +
        `then run ./wf land ${target} again.`,
    );
  }
  if (trunkAhead.length) {
    return refuse(
      `the local ${TRUNK} has ${trunkAhead.length} commit(s) ${ORIGIN_TRUNK} lacks (${trunkAhead.slice(0, 5).join('; ')}` +
        `${trunkAhead.length > 5 ? ` and ${trunkAhead.length - 5} more` : ''}): push them with ./wf push first, so ${TRUNK} can ` +
        `fast-forward to the landed branch.`,
    );
  }
  if (toLand === 0) {
    return { action: 'nothing', reason: `${source} is already on ${ORIGIN_TRUNK}: nothing to land.` };
  }
  const author = authorRefusal(authors.length ? authors : ['']);
  if (author) return refuse(author);
  return { action: 'land', source, toLand, rebase: !onOriginTrunk };
}

/** A ticket a branch builds: its plan's folder name and its number as written (`04`, `7`). */
export type TicketRef = { plan: string; number: string };

/** `<plan>-NN`, the name a ticket branch is given: `workflow-tooling-25`. */
const TICKET_BRANCH = /^([a-z][a-z0-9-]*?)-(\d+)$/;
/** `<Plan> NN:` at the start of a commit subject (docs/agents/issue-tracker.md): `Guided tour 04: ...`. */
const TICKET_SUBJECT = /^([A-Za-z][A-Za-z -]*?)\s+(\d+):/;

/** The docs folder: a commit that changes only files under it files, notes or answers a ticket; it builds nothing. */
const DOCS = 'docs/';

/**
 * The tickets a branch builds: the one its name gives (`<plan>-NN`) and each one named `<Plan> NN:` (the plan as
 * written, `Guided tour` for the folder `guided-tour`) by a commit to land, unless every file that commit lists is
 * under `docs/` (filing a ticket, recording the user's answer): such a commit names no ticket by its subject. A commit
 * that lists no files is not docs-only: its subject counts.
 * Each ticket once; a ticket number written `4` and `04` is one ticket. Whether the plan and the ticket file exist is
 * the caller's to find out.
 */
export function ticketRefs(branch: string, commits: { subject: string; files: string[] }[]): TicketRef[] {
  const refs: TicketRef[] = [];
  const add = (plan: string, number: string) => {
    if (!refs.some((r) => r.plan === plan && Number(r.number) === Number(number))) refs.push({ plan, number });
  };
  const fromBranch = branch.match(TICKET_BRANCH);
  if (fromBranch) add(fromBranch[1], fromBranch[2]);
  for (const { subject, files } of commits) {
    if (files.length > 0 && files.every((f) => f.startsWith(DOCS))) continue;
    const m = subject.match(TICKET_SUBJECT);
    if (m) add(m[1].trim().toLowerCase().replace(/[\s-]+/g, '-'), m[2]);
  }
  return refs;
}

/** The file among a plan's `issues/` file names that is ticket `number` (`NN-<slug>.md`), or undefined. */
export function ticketFileFor(number: string, files: string[]): string | undefined {
  return files.find((f) => {
    const m = f.match(/^(\d+)-[^/]*\.md$/);
    return m !== null && Number(m[1]) === Number(number);
  });
}

/**
 * A ticket branch lands only once the ticket it builds says `done`: the refusal names the first ticket (its path,
 * as read on the branch) whose Status is anything else, and its Status line. The ticket's boxes are the plan check's
 * `done-with-open-boxes`, which the land's `./wf check` runs. No tickets (a chore or docs branch): no refusal.
 */
export function ticketNotDoneRefusal(target: string, tickets: { path: string; text: string }[]): LandRefusal | undefined {
  for (const { path, text } of tickets) {
    if (ticketStatus(text) === 'done') continue;
    const status = ticketStatusLine(text);
    const where = status === undefined ? `${path} has no Status line` : `${path}:${status.line} says "${status.text}"`;
    return {
      action: 'refuse',
      reason:
        `${target} builds a ticket that is not done: ${where}. A ticket branch lands only once its ticket says done: on ` +
        `${target}, set "**Status:** done (<date>, on branch ${target}, not merged)", tick its boxes and commit, then run ` +
        `./wf land ${target} again.`,
    };
  }
  return undefined;
}

/** The message a rebase conflict stops with: the files, and how to resume or abandon. The tree is left as it is. */
export function conflictStop(target: string, files: string[]): string {
  const named = files.length ? `${files.length} conflicted file(s): ${files.join(', ')}` : 'git stopped (git status shows why)';
  return (
    `the rebase of ${target} onto ${ORIGIN_TRUNK} stopped on ${tempBranch(target)}, ${named}. land never resolves a ` +
    `conflict except in a spec's ticket-table Status cells. To resume: resolve the files, git add them, git rebase --continue, ` +
    `then ./wf land ${target} --continue. To abandon: git rebase --abort, then ${abandonCommands(target)}. ` +
    `${target} and ${REMOTE}/${target} are untouched either way.`
  );
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SPEC_PATH = new RegExp(`^${escapeRegExp(PLANS_DIR)}/[^/]+/spec\\.md$`);

/** A plan's spec (<plans dir>/<feature>/spec.md), the one file whose conflicts `land` may resolve. */
export const isSpecPath = (file: string) => SPEC_PATH.test(file);

const ROW = /^\|\s*(\d+)\s*\|.*\|\s*$/;
const TICKET_LINK = /\]\((?:\.\/)?(issues\/\d+-[^)/]*\.md)\)/;
const LAST_CELL = /\|[^|]*\|\s*$/;

type Row = { line: string; number: string; ticket: string | undefined; rest: string };

function parseRow(line: string): Row | undefined {
  const m = line.match(ROW);
  if (!m) return undefined;
  return { line, number: m[1], ticket: line.match(TICKET_LINK)?.[1], rest: line.replace(LAST_CELL, '|').trimEnd() };
}

/**
 * Resolves a spec.md whose conflicts are confined to its ticket table's Status cells (two tickets of one plan
 * landing back to back, each having set its own row). Every conflict hunk must hold the same table rows on both
 * sides, differing only in the last cell; each row then takes the status its ticket's Status line gives
 * (`statusOf`, by the row's `issues/NN-*.md` link). Returns the resolved text, or undefined when any conflict is
 * something else or a status can't be read, so `land` stops as for any conflict.
 */
export function resolveSpecTableConflict(text: string, statusOf: (ticket: string) => string | undefined): string | undefined {
  const lines = text.split('\n');
  const out: string[] = [];
  let found = false;
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].startsWith('<<<<<<< ')) {
      if (/^(=======|>>>>>>> |\|\|\|\|\|\|\| )/.test(lines[i])) return undefined;
      out.push(lines[i]);
      continue;
    }
    found = true;
    const ours: string[] = [];
    const theirs: string[] = [];
    let side: string[] | undefined = ours;
    let j = i + 1;
    for (; j < lines.length && !lines[j].startsWith('>>>>>>> '); j++) {
      if (lines[j].startsWith('||||||| ')) side = undefined; // diff3's base section: not needed
      else if (lines[j] === '=======') side = theirs;
      else if (lines[j].startsWith('<<<<<<< ')) return undefined;
      else side?.push(lines[j]);
    }
    if (j === lines.length) return undefined;
    const resolved = resolveHunk(ours, theirs, statusOf);
    if (!resolved) return undefined;
    out.push(...resolved);
    i = j;
  }
  return found ? out.join('\n') : undefined;
}

function resolveHunk(ours: string[], theirs: string[], statusOf: (ticket: string) => string | undefined): string[] | undefined {
  if (!ours.length || ours.length !== theirs.length) return undefined;
  const ourRows = ours.map(parseRow);
  const theirRows = theirs.map(parseRow);
  const resolved: string[] = [];
  for (let k = 0; k < ourRows.length; k++) {
    const a = ourRows[k];
    const b = theirRows[k];
    if (!a || !b || a.number !== b.number || a.rest !== b.rest || !a.ticket) return undefined;
    const status = statusOf(a.ticket);
    if (!status) return undefined;
    resolved.push(a.line.replace(LAST_CELL, `| ${status} |`));
  }
  return resolved;
}
