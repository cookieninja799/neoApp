// Pure core for `./wf baseline <command...>` (baseline.mjs): parse the command, decide whether it needs
// the main checkout's node_modules, map its exit, and the refusal that keeps real worktrees safe: the only path the
// script will ever remove is the one it created this run, directly under os.tmpdir() and named baseline-*.
// Written in erasable TypeScript only, so Node runs it directly without a build step.

import os from 'node:os';
import path from 'node:path';

import { TRUNK } from './settings.mjs';

/** The ref every baseline worktree checks out, detached. */
export const BASELINE_REF = TRUNK;
/** The prefix of every baseline worktree's directory name (fs.mkdtemp adds the random part). */
export const BASELINE_PREFIX = 'baseline-';

const USAGE = `usage: ./wf baseline <command...> (runs the command in a throwaway worktree of ${TRUNK})`;
const BASELINE_NAME = /^baseline-[A-Za-z0-9]+$/;

export type ParsedArgs = { ok: true; command: string[] } | { ok: false; message: string };

export function parseBaselineArgs(argv: string[]): ParsedArgs {
  const command = argv[0] === '--' ? argv.slice(1) : argv;
  if (command.length === 0) return { ok: false, message: USAGE };
  return { ok: true, command };
}

/** A git command reads nothing from node_modules; anything else gets the main checkout's, by symlink. */
export function needsDependencies(command: string[]): boolean {
  return path.basename(command[0]) !== 'git';
}

export interface RemovalInput {
  /** The path about to be removed. */
  target: string;
  /** The directory this run created (fs.mkdtemp's return), or null if it created none. */
  created: string | null;
  /** os.tmpdir() at the time of creation. */
  tmpdir: string;
}

/** One cleanup step: a git command run in the caller's checkout, or removing a directory left behind. */
export type RemovalStep = { git: string[] } | { removeDir: string };

export type RemovalPlan = { ok: true; steps: RemovalStep[] } | { ok: false; reason: string };

export function planRemoval({ target, created, tmpdir }: RemovalInput): RemovalPlan {
  if (created === null) return { ok: false, reason: 'this run created no baseline directory' };
  if (target !== created) return { ok: false, reason: `${target} is not the directory this run created (${created})` };
  if (!path.isAbsolute(target) || !path.isAbsolute(tmpdir)) {
    return { ok: false, reason: `${target} and the temp directory must be absolute paths` };
  }
  if (path.normalize(target) !== target) return { ok: false, reason: `${target} is not a normalized path` };
  if (path.dirname(target) !== path.resolve(tmpdir)) {
    return { ok: false, reason: `${target} is not directly inside the temp directory ${path.resolve(tmpdir)}` };
  }
  if (!BASELINE_NAME.test(path.basename(target))) {
    return { ok: false, reason: `${target} is not named ${BASELINE_PREFIX}*` };
  }
  return {
    ok: true,
    steps: [
      { git: ['worktree', 'remove', '--force', target] },
      // Only does anything when the worktree was never added (git worktree add failed or was interrupted).
      { removeDir: target },
      { git: ['worktree', 'prune'] },
    ],
  };
}

/** The command's exit code, or 128 + the signal's number when a signal ended it (130 for SIGINT). */
export function exitCodeFor({ code, signal }: { code: number | null; signal: NodeJS.Signals | null }): number {
  if (signal) return 128 + (os.constants.signals[signal] ?? 0);
  return code ?? 1;
}
