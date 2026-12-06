// What the pre-commit hook (.githooks/pre-commit, pre-commit.mjs) runs beyond the plan check, which it runs
// always, and which plan findings refuse the commit: the staged files in, the decision out. Pure, so tests cover
// it; the command only asks git and runs the steps. Written in erasable TypeScript only, so node runs it without
// a build step.

import type { Finding } from './plan-check.ts';
import { PLANS_DIR } from './settings.mjs';

export type StagedFile = { path: string; deleted: boolean };

/** A repo check step from config.json (`check.steps`); `preCommit` marks the ones the hook runs too. */
export type RepoStep = { name: string; cmd: string; preCommit?: boolean; timeoutMinutes?: number };

const isDocs = (path: string) => path.startsWith('docs/');

/**
 * A docs-only commit (every staged path under docs/, or nothing staged) runs only the plan and agent files checks.
 * Anything staged outside docs/, a deletion included, adds every configured step marked `preCommit`.
 */
export function preCommitSteps(staged: StagedFile[], configured: RepoStep[] = []): { steps: RepoStep[] } {
  if (staged.every((f) => isDocs(f.path))) return { steps: [] };
  return { steps: configured.filter((s) => s.preCommit === true) };
}

/** Reads `git diff --cached --name-status --no-renames -z`: NUL-separated status and path pairs. */
export function parseNameStatus(output: string): StagedFile[] {
  const parts = output.split('\0');
  const files: StagedFile[] = [];
  for (let i = 0; i + 1 < parts.length; i += 2) {
    if (!parts[i]) continue;
    files.push({ path: parts[i + 1], deleted: parts[i] === 'D' });
  }
  return files;
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const PLANS = escapeRegExp(PLANS_DIR);

/** A file whose findings can refuse the commit (plan-files.mjs lists every file the plan check reads); the group matches Finding.plan. */
const PLAN_FILE = new RegExp(`^${PLANS}/([^/]+)/(?:spec\\.md|issues/[^/]+\\.md)$`);
const QUEUE_REF_FILE = new RegExp(`^${PLANS}/(QUEUE\\.md|findings/INBOX\\.md|[^/]+/HANDOFF\\.md)$`);

const findingGroup = (path: string): string | undefined => PLAN_FILE.exec(path)?.[1] ?? QUEUE_REF_FILE.exec(path)?.[1];

/**
 * The answer for the hook: a finding refuses the commit only when its plan's spec or a ticket of it is staged (or,
 * for queue-row-number findings, when QUEUE.md, findings/INBOX.md or that plan's HANDOFF.md is staged); findings in
 * other plans are warnings. A plan's RUNS.md staged doesn't count: a run reporting a flagged ticket it skipped can
 * still commit its RUNS.md entry. A `review-on-builder-model` finding (read from RUNS.md) only ever warns: the hook
 * has no baseline, and an old entry that broke the rule is history nobody rewrites, so refusing would stop every
 * later commit to that plan. `check` and `push` catch a new one against the remote trunk.
 */
export function splitByStagedPlans(findings: Finding[], staged: StagedFile[]): { refuse: Finding[]; warn: Finding[] } {
  const plans = new Set(staged.map((f) => findingGroup(f.path)).filter((p) => p !== undefined));
  const refuses = (f: Finding) => f.kind !== 'review-on-builder-model' && plans.has(f.plan);
  return { refuse: findings.filter(refuses), warn: findings.filter((f) => !refuses(f)) };
}

/** Every commit names the user as author (when `author` is set in config.json). The pre-commit hook, `./wf push` and `./wf land` refuse any other. */
export { AUTHOR_AMEND, USER_AUTHOR, authorRefusal, commitAuthor } from './author-check.mjs';
