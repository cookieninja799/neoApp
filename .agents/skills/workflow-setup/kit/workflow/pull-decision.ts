// The pull decision of `./wf pull` (pull.mjs): branch/tree state and pull outcome in; refuse with a reason,
// already up to date, or pulled summary (with a note when a lockfile changed) out. Pure, so tests cover it; the
// command only runs git and prints. Written in erasable TypeScript only, so node runs it without a build step.

import { INSTALL_CMD, REMOTE } from './settings.mjs';

/** Lockfiles whose change means the installed dependencies are out of date. */
export const LOCKFILES = ['package-lock.json', 'pnpm-lock.yaml', 'yarn.lock', 'uv.lock', 'Cargo.lock', 'go.sum'];

export type PullResultInput = {
  /** The current branch, or undefined on a detached HEAD. */
  branch: string | undefined;
  /** No staged, unstaged or untracked changes. */
  clean: boolean;
  /** True when `git pull --ff-only` failed because the branch diverged from its remote. */
  diverged: boolean;
  /** Short commit hash before the pull. */
  before: string;
  /** Short commit hash after the pull. */
  after: string;
  /** Commits fast-forwarded (0 when already up to date). */
  commits: number;
  /** Repo-relative paths changed between before and after. */
  changedFiles: string[];
};

export type PullRefusal = 'detached' | 'dirty' | 'diverged';

export type PullDecision =
  | { action: 'refuse'; refusal: PullRefusal; reason: string }
  | { action: 'up-to-date'; summary: string; lockfileChanged: false; notes: string[] }
  | { action: 'pulled'; summary: string; lockfileChanged: boolean; notes: string[] };

type Refused = Extract<PullDecision, { action: 'refuse' }>;

/** The refusals that need no network: detached HEAD, a dirty tree. */
export function treeRefusal({ branch, clean }: Pick<PullResultInput, 'branch' | 'clean'>): Refused | undefined {
  if (branch === undefined) return { action: 'refuse', refusal: 'detached', reason: 'HEAD is detached: check out the branch to pull.' };
  if (!clean) return { action: 'refuse', refusal: 'dirty', reason: 'the working tree has uncommitted or untracked changes: commit or stash them first.' };
  return undefined;
}

export function isDivergedError(stderr: string): boolean {
  return /not possible to fast-forward|diverging branches/i.test(stderr);
}

export function decidePullResult(input: PullResultInput): PullDecision {
  const tree = treeRefusal(input);
  if (tree) return tree;

  const branch = input.branch as string;
  if (input.diverged) {
    return {
      action: 'refuse',
      refusal: 'diverged',
      reason: `${branch} has diverged from ${REMOTE}/${branch}: fast-forward is not possible. Rebase or merge by hand; pull never does either on its own.`,
    };
  }

  if (input.commits <= 0 || input.before === input.after) {
    return {
      action: 'up-to-date',
      summary: `Already up to date: ${branch} is at ${input.after}.`,
      lockfileChanged: false,
      notes: [],
    };
  }

  const changedLocks = input.changedFiles.filter((f) => LOCKFILES.includes(f.split('/').pop() as string));
  const lockfileChanged = changedLocks.length > 0;
  const install = INSTALL_CMD ?? "this repo's install command";
  const notes = changedLocks.map((f) => `${f} changed: reinstall dependencies (${install})`);
  const count = `${input.commits} ${input.commits === 1 ? 'commit' : 'commits'}`;
  return {
    action: 'pulled',
    summary: `Pulled ${count} on ${branch} (${input.before}..${input.after}).`,
    lockfileChanged,
    notes,
  };
}
