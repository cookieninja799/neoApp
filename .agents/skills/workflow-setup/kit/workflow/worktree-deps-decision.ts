// Pure decisions for `./wf worktree:deps` (worktree-deps.mjs). Written in erasable TypeScript only, so Node runs it
// directly without a build step.
//
// Three decisions:
//   - decideWorktreeDeps: the npm adapter, used only when the repo has a package-lock.json. Given whether cwd is a
//     linked git worktree, what sits at node_modules, whether the main checkout has a completed node_modules, and both
//     package-lock.json files, symlink the main checkout's node_modules, run `npm ci`, or do nothing.
//   - decideGenericInstall: any other repo. Run the configured install command once in a linked worktree.
//   - secretsToLink: which of the configured secrets files a new worktree should get as symlinks.

export type ExistingNodeModules = 'none' | 'directory' | 'symlink-to-main' | 'symlink-other';

export interface WorktreeDepsInput {
  /** True when cwd is a linked git worktree (not the main checkout). */
  isWorktree: boolean;
  /** Path to the main checkout's node_modules, when known. */
  mainNodeModulesPath?: string;
  /** Whether the main checkout has a completed node_modules install. */
  mainHasNodeModules: boolean;
  /** What currently exists at `<cwd>/node_modules`. */
  existing: ExistingNodeModules;
  /** Raw contents of `<cwd>/package-lock.json`, or null if missing. */
  worktreeLockfile: string | null;
  /** Raw contents of `<main>/package-lock.json`, or null if missing. */
  mainLockfile: string | null;
}

export type WorktreeDepsAction =
  | { action: 'noop'; reason: string }
  | { action: 'symlink'; target: string; replaceExisting: boolean; reason: string }
  | { action: 'npm-ci'; removeSymlinkFirst: boolean; reason: string };

export function decideWorktreeDeps(input: WorktreeDepsInput): WorktreeDepsAction {
  if (!input.isWorktree) {
    if (input.existing === 'none') {
      return {
        action: 'npm-ci',
        removeSymlinkFirst: false,
        reason: 'node_modules is missing; running npm ci',
      };
    }
    return {
      action: 'noop',
      reason: 'not a linked worktree and node_modules is already present',
    };
  }

  if (input.existing === 'directory') {
    return {
      action: 'noop',
      reason: 'worktree already has its own node_modules directory',
    };
  }

  if (input.existing === 'symlink-other') {
    return {
      action: 'noop',
      reason: 'node_modules is already a symlink to another location; leaving it alone',
    };
  }

  const lockfilesMatch =
    input.worktreeLockfile !== null &&
    input.mainLockfile !== null &&
    input.worktreeLockfile === input.mainLockfile;

  const canSymlink = lockfilesMatch && input.mainHasNodeModules && Boolean(input.mainNodeModulesPath);

  if (input.existing === 'symlink-to-main') {
    if (canSymlink) {
      return {
        action: 'noop',
        reason: 'node_modules is already symlinked to the main checkout and package-lock.json matches',
      };
    }
    return {
      action: 'npm-ci',
      removeSymlinkFirst: true,
      reason: `${npmCiCause(input)}; removing symlink and running npm ci`,
    };
  }

  // existing === 'none'
  if (canSymlink && input.mainNodeModulesPath) {
    return {
      action: 'symlink',
      target: input.mainNodeModulesPath,
      replaceExisting: false,
      reason: 'package-lock.json matches main checkout; symlinking node_modules',
    };
  }

  return {
    action: 'npm-ci',
    removeSymlinkFirst: false,
    reason: `${npmCiCause(input)}; running npm ci`,
  };
}

function npmCiCause(input: WorktreeDepsInput): string {
  if (!input.mainHasNodeModules) return 'main checkout has no node_modules';
  if (input.worktreeLockfile === null || input.mainLockfile === null) return 'package-lock.json is missing';
  return 'package-lock.json differs from main checkout';
}

export interface GenericInstallInput {
  /** True when cwd is a linked git worktree (not the main checkout). */
  isWorktree: boolean;
  /** `check.install` from config.json, or null. */
  installCmd: string | null;
  /** The worktree's git directory holds the marker file: the install already ran here. */
  markerExists: boolean;
}

export type GenericInstallAction =
  | { action: 'noop'; reason: string }
  | { action: 'install'; cmd: string; reason: string };

/** For a repo without package-lock.json: a linked worktree that has never run the install command runs it once. */
export function decideGenericInstall(input: GenericInstallInput): GenericInstallAction {
  if (!input.installCmd) {
    return { action: 'noop', reason: 'no install command configured (check.install in .agents/workflow/config.json); nothing to do' };
  }
  if (!input.isWorktree) return { action: 'noop', reason: 'not a linked worktree; the install command is not run here' };
  if (input.markerExists) return { action: 'noop', reason: 'this worktree already ran the install command' };
  return { action: 'install', cmd: input.installCmd, reason: `first use of this worktree; running ${input.installCmd}` };
}

/** Whether a configured secrets entry is a plain path rather than a glob. */
export const isPlainFileName = (entry: string): boolean => entry.length > 0 && !/[*?[\]{}]/.test(entry);

/** The plain entries the main checkout has and the worktree lacks: these get a symlink. */
export function secretsToLink(entries: string[], inMain: (name: string) => boolean, inWorktree: (name: string) => boolean): string[] {
  return entries.filter(isPlainFileName).filter((name) => inMain(name) && !inWorktree(name));
}
