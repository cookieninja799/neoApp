// Machine-wide lock for `./wf check` (check.mjs), so checks and pushes on one machine run one after the other.
// Written in erasable TypeScript only, so Node runs it without a build step.

import { randomUUID } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { REPO_NAME } from "./settings.mjs";

const safeName = REPO_NAME.replace(/[^A-Za-z0-9._-]+/g, "-");
export const DEFAULT_LOCK_DIR = path.join(os.tmpdir(), `${safeName}-check.lock`);

export type AcquireLockOptions = {
  lockDir?: string;
  pid?: number;
  pollMs?: number;
  isAlive?: (pid: number) => boolean;
  /** Process start time (Linux: /proc/<pid>/stat field 22); undefined when unknown. Guards against pid reuse. */
  startTimeOf?: (pid: number) => string | undefined;
  onMessage?: (message: string) => void;
  registerSignalHandlers?: boolean;
  onSignal?: (signal: "SIGINT" | "SIGTERM") => void;
};

export type CheckLock = {
  lockDir: string;
  release: () => void;
};

const sleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

/** True when a process with this PID exists (EPERM means it exists under another user). */
export function isPidAlive(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err: unknown) {
    return (err as NodeJS.ErrnoException)?.code === "EPERM";
  }
}

/** Process start time from /proc (field 22 of /proc/<pid>/stat), or undefined where /proc is missing. */
export function readStartTime(pid: number): string | undefined {
  try {
    const stat = fs.readFileSync(`/proc/${pid}/stat`, "utf8");
    // The command name (field 2) is in parentheses and may contain spaces; fields after the last ')' start at field 3.
    const fields = stat.slice(stat.lastIndexOf(")") + 2).split(" ");
    return fields[19] || undefined;
  } catch {
    return undefined;
  }
}

type LockInfo = { pid: number; startTime?: string };

// The lock is a directory holding one file, `pid` ("<pid> <start time>"). Whoever renames `pid` to a claim file
// (`pid.claim.<pid>.<start time or ->.<nonce>`) holds the right to move the directory: only one rename can win,
// so a takeover or a release never moves a lock another process is moving or has just made.
const PID_FILE = "pid";
const CLAIM_PREFIX = "pid.claim.";

function parseLockInfo(raw: string): LockInfo | undefined {
  const [rawPid, startTime] = raw.trim().split(/\s+/);
  if (!/^\d+$/.test(rawPid ?? "")) return undefined;
  const pid = Number(rawPid);
  return Number.isInteger(pid) && pid > 0 ? { pid, startTime } : undefined;
}

/** The file's contents, or undefined when it does not exist (or its directory has gone). */
function readIfPresent(file: string): string | undefined {
  try {
    return fs.readFileSync(file, "utf8");
  } catch (err: unknown) {
    if (isMissing(err)) return undefined;
    throw err;
  }
}

function isMissing(err: unknown): boolean {
  const code = (err as NodeJS.ErrnoException)?.code;
  return code === "ENOENT" || code === "ENOTDIR";
}

/** Renames `from` to `to`; false when `from` is gone (someone else got there first). */
function renameIfPresent(from: string, to: string): boolean {
  try {
    fs.renameSync(from, to);
    return true;
  } catch (err: unknown) {
    if (isMissing(err)) return false;
    throw err;
  }
}

function claimerOf(claimName: string): LockInfo | undefined {
  const [pid, startTime] = claimName.slice(CLAIM_PREFIX.length).split(".");
  return parseLockInfo(
    `${pid ?? ""} ${startTime === "-" ? "" : (startTime ?? "")}`,
  );
}

/**
 * Acquires a machine-wide directory lock. The pid file is written into a private directory first and renamed to
 * `lockDir` in one step, so a lock never exists without its pid file. If another live check holds it, prints
 * `waiting for another check (pid N)` and waits until released. If the holder's PID is gone, takes the lock over.
 * Releases in `release()` and on SIGINT/SIGTERM.
 */
export async function acquireCheckLock(
  options: AcquireLockOptions = {},
): Promise<CheckLock> {
  const lockDir = options.lockDir ?? DEFAULT_LOCK_DIR;
  const pid = options.pid ?? process.pid;
  const pollMs = options.pollMs ?? 200;
  const isAlive = options.isAlive ?? isPidAlive;
  const startTimeOf = options.startTimeOf ?? readStartTime;
  const onMessage = options.onMessage;
  const registerSignalHandlers = options.registerSignalHandlers ?? true;
  const onSignal =
    options.onSignal ??
    ((signal: "SIGINT" | "SIGTERM") => {
      process.exit(signal === "SIGINT" ? 130 : 143);
    });

  const ownStart = startTimeOf(pid);
  const content = `${pid} ${ownStart ?? ""}`.trim();
  const nonce = randomUUID();
  const pidFile = path.join(lockDir, PID_FILE);
  const claimFile = path.join(
    lockDir,
    `${CLAIM_PREFIX}${pid}.${ownStart ?? "-"}.${nonce}`,
  );
  const newDir = `${lockDir}.new.${pid}.${nonce}`;
  let asideCount = 0;

  /** A live pid with a different start time is an unrelated process that reused a dead check's pid. */
  const isLive = (info: LockInfo): boolean => {
    const nowStart =
      info.startTime === undefined ? undefined : startTimeOf(info.pid);
    const reused = nowStart !== undefined && nowStart !== info.startTime;
    return isAlive(info.pid) && !reused;
  };

  /** Moves the lock directory out of the way and deletes it. Only the holder of the claim calls this. */
  const removeLockDir = () => {
    const aside = `${lockDir}.stale.${pid}.${nonce}.${asideCount++}`;
    if (renameIfPresent(lockDir, aside))
      fs.rmSync(aside, { recursive: true, force: true });
  };

  /**
   * Claims the pid file, then judges the holder again: what we read before the claim may be stale (it may have
   * released, and another check acquired). While we hold the claim nobody else can move the directory, so a dead
   * holder stays dead and its lock is safe to delete; a live one gets its pid file back.
   */
  const takeOver = () => {
    if (!renameIfPresent(pidFile, claimFile)) return;
    const raw = readIfPresent(claimFile);
    if (raw === undefined) return;
    const holder = parseLockInfo(raw);
    if (holder !== undefined && isLive(holder)) {
      renameIfPresent(claimFile, pidFile);
      return;
    }
    removeLockDir();
  };

  const prepareNewDir = () => {
    fs.rmSync(newDir, { recursive: true, force: true });
    fs.mkdirSync(newDir);
    fs.writeFileSync(path.join(newDir, PID_FILE), `${content}\n`);
  };

  let lastReportedPid: number | undefined;
  let reportedForeign = false;
  prepareNewDir();

  try {
    while (true) {
      try {
        // rename(2) succeeds when lockDir is absent (or an empty directory) and fails when it holds a lock.
        fs.renameSync(newDir, lockDir);
        break;
      } catch (err: unknown) {
        const code = (err as NodeJS.ErrnoException)?.code;
        if (code === "ENOENT" && !fs.existsSync(newDir)) {
          prepareNewDir();
          continue;
        }
        if (code !== "ENOTEMPTY" && code !== "EEXIST") throw err;
      }

      const raw = readIfPresent(pidFile);
      if (raw !== undefined) {
        const holder = parseLockInfo(raw);
        if (holder !== undefined && isLive(holder)) {
          if (lastReportedPid !== holder.pid) {
            lastReportedPid = holder.pid;
            onMessage?.(
              `waiting for another check (pid ${holder.pid}, lock ${lockDir})\n`,
            );
          }
          await sleep(pollMs);
          continue;
        }
        onMessage?.(
          `taking over stale check lock (pid ${holder?.pid ?? raw.trim()})\n`,
        );
        takeOver();
        continue;
      }

      // No pid file: another check holds a claim on it (a takeover or a release in progress), or the lock just went.
      let names: string[];
      try {
        names = fs.readdirSync(lockDir);
      } catch (err: unknown) {
        if (isMissing(err)) continue;
        throw err;
      }
      if (names.includes(PID_FILE) || names.length === 0) continue;
      const claimName = names.find((name) => name.startsWith(CLAIM_PREFIX));
      if (claimName !== undefined) {
        const claimer = claimerOf(claimName);
        if (claimer === undefined || !isLive(claimer)) {
          // The claimer died mid-takeover or mid-release: undo its claim so the lock can be judged again.
          renameIfPresent(path.join(lockDir, claimName), pidFile);
          continue;
        }
      } else if (!reportedForeign) {
        reportedForeign = true;
        onMessage?.(
          `waiting: ${lockDir} has no pid file; if no check is running, delete it\n`,
        );
      }
      await sleep(pollMs);
    }
  } catch (err: unknown) {
    // Never leave our private directory behind when acquiring fails.
    fs.rmSync(newDir, { recursive: true, force: true });
    throw err;
  }

  // The lock is ours. Release deletes it only through a claim, so it never moves a lock another check made.
  let released = false;
  const onSigint = () => {
    release();
    onSignal("SIGINT");
  };
  const onSigterm = () => {
    release();
    onSignal("SIGTERM");
  };
  const release = () => {
    if (released) return;
    released = true;
    if (registerSignalHandlers) {
      process.off("SIGINT", onSigint);
      process.off("SIGTERM", onSigterm);
    }
    // A waiter may hold a claim on our pid file right now; it finds us alive (gives it back) or gone (deletes it).
    if (!renameIfPresent(pidFile, claimFile)) return;
    if (readIfPresent(claimFile)?.trim() === content) {
      removeLockDir();
    } else {
      renameIfPresent(claimFile, pidFile);
    }
  };

  if (registerSignalHandlers) {
    process.once("SIGINT", onSigint);
    process.once("SIGTERM", onSigterm);
  }

  return { lockDir, release };
}
