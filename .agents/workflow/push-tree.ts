// The working-tree half of `./wf push`'s first refusal (push.mjs, step 1): which changes block the push.
// Untracked files under the plans and ADR folders don't block, so a planning session's uncommitted spec or
// tickets in a shared checkout don't stop another session's push. Tracked changes (staged or not) and
// untracked files anywhere else still block, and so does an ignored file the pushed commits touch (push.mjs
// checks that once it knows the commits). Written in erasable TypeScript only, so node runs it without a build step.

import { spawnSync } from 'node:child_process';

import { ADR_DIR, PLANS_DIR } from './settings.mjs';

/** Where an untracked file doesn't block a push: planning sessions write here and commit later. */
export const PLANNING_DIRS = [`${PLANS_DIR}/`, `${ADR_DIR}/`];

export type StatusEntry = { code: string; path: string };

export type Tree = {
  /** Changes that refuse the push. */
  blocking: string[];
  /** Untracked planning files the push leaves alone. */
  ignored: string[];
};

/** Splits `git status` changes into those that block a push and the untracked planning files it ignores. */
export function treeBlockers(entries: StatusEntry[]): Tree {
  const tree: Tree = { blocking: [], ignored: [] };
  for (const { code, path } of entries) {
    const planning = code === '??' && PLANNING_DIRS.some((dir) => path.startsWith(dir));
    (planning ? tree.ignored : tree.blocking).push(path);
  }
  return tree;
}

/** The ignored files that the pushed commits touch: these block after all. */
export function touchedPlanningFiles(ignored: string[], touched: string[]): string[] {
  const pushed = new Set(touched);
  return ignored.filter((f) => pushed.has(f));
}

/** `git status --porcelain=v1 -z` output as entries; a rename or copy's second (source) path is dropped. */
export function parseStatus(z: string): StatusEntry[] {
  const fields = z.split('\0');
  const entries: StatusEntry[] = [];
  for (let i = 0; i < fields.length; i++) {
    const field = fields[i];
    if (field.length < 4) continue;
    const code = field.slice(0, 2);
    entries.push({ code, path: field.slice(3) });
    if (code[0] === 'R' || code[0] === 'C') i++;
  }
  return entries;
}

/** The working tree of the repo at `cwd`, every untracked file listed on its own. Throws when git fails. */
export function readTree(cwd: string): Tree {
  const r = spawnSync('git', ['status', '--porcelain=v1', '-z', '--untracked-files=all'], {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  if (r.status !== 0) throw new Error(`git status failed: ${(r.stderr ?? '').trim()}`);
  return treeBlockers(parseStatus(r.stdout ?? ''));
}
