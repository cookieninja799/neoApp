import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it, jest } from "./_jest.mjs";
import {
  DEFAULT_LOCK_DIR,
  acquireCheckLock,
  isPidAlive,
  readStartTime,
} from "../check-lock.ts";

function makeTempLockDir(): string {
  const parent = fs.mkdtempSync(
    path.join(os.tmpdir(), "wf-check-lock-test-"),
  );
  return path.join(parent, "check.lock");
}

function cleanupLockDir(lockDir: string): void {
  fs.rmSync(path.dirname(lockDir), { recursive: true, force: true });
}

describe("acquireCheckLock", () => {
  it("a second check started while the lock is held waits, prints the holder pid, and runs once released", async () => {
    const lockDir = makeTempLockDir();
    try {
      const first = await acquireCheckLock({
        lockDir,
        pid: process.pid,
        registerSignalHandlers: false,
      });

      const messages: string[] = [];
      let secondAcquired = false;
      const secondPromise = acquireCheckLock({
        lockDir,
        pid: process.pid,
        pollMs: 15,
        onMessage: (msg) => messages.push(msg),
        registerSignalHandlers: false,
      }).then((lock) => {
        secondAcquired = true;
        return lock;
      });

      await new Promise((r) => setTimeout(r, 60));
      expect(secondAcquired).toBe(false);
      expect(messages).toEqual([
        `waiting for another check (pid ${process.pid}, lock ${lockDir})\n`,
      ]);

      first.release();

      const second = await secondPromise;
      expect(secondAcquired).toBe(true);
      expect(fs.existsSync(lockDir)).toBe(true);

      // Calling first.release() again must be a no-op and must not remove the second lock.
      first.release();
      expect(fs.existsSync(lockDir)).toBe(true);

      second.release();
      expect(fs.existsSync(lockDir)).toBe(false);
    } finally {
      cleanupLockDir(lockDir);
    }
  });

  it("takes over a stale lock whose pid is dead", async () => {
    const lockDir = makeTempLockDir();
    try {
      const deadChild = spawnSync(process.execPath, ["-e", ""], {
        stdio: "ignore",
      });
      const deadPid = deadChild.pid ?? 999999;
      expect(isPidAlive(deadPid)).toBe(false);

      fs.mkdirSync(lockDir);
      fs.writeFileSync(path.join(lockDir, "pid"), `${deadPid}\n`);

      const messages: string[] = [];
      const lock = await acquireCheckLock({
        lockDir,
        pid: process.pid,
        pollMs: 15,
        onMessage: (msg) => messages.push(msg),
        registerSignalHandlers: false,
      });

      expect(
        fs.readFileSync(path.join(lockDir, "pid"), "utf8").trim().split(" ")[0],
      ).toBe(String(process.pid));
      expect(messages).toEqual([
        `taking over stale check lock (pid ${deadPid})\n`,
      ]);

      lock.release();
      expect(fs.existsSync(lockDir)).toBe(false);
    } finally {
      cleanupLockDir(lockDir);
    }
  });

  it("two waiters racing for one stale lock: only one holds it, and the loser does not delete the winner", async () => {
    const lockDir = makeTempLockDir();
    try {
      const deadPid =
        spawnSync(process.execPath, ["-e", ""], { stdio: "ignore" }).pid ??
        999999;
      fs.mkdirSync(lockDir);
      fs.writeFileSync(path.join(lockDir, "pid"), `${deadPid}\n`);

      // Waiter A takes the stale lock over in the middle of waiter B's own takeover (after B read the dead pid).
      let winnerPromise: Promise<{ release: () => void }> | undefined;
      const messages: string[] = [];
      let triggered = false;
      const loserPromise = acquireCheckLock({
        lockDir,
        pid: 4242,
        pollMs: 15,
        registerSignalHandlers: false,
        onMessage: (m) => messages.push(m),
        isAlive: (pid) => {
          if (pid !== deadPid) return true;
          if (!triggered) {
            triggered = true;
            winnerPromise = acquireCheckLock({
              lockDir,
              pid: process.pid,
              registerSignalHandlers: false,
              isAlive: (p) => p !== deadPid,
            });
          }
          return false;
        },
        startTimeOf: () => undefined,
      });

      await new Promise((r) => setTimeout(r, 80));
      const winner = await winnerPromise!;
      expect(
        fs.readFileSync(path.join(lockDir, "pid"), "utf8").trim().split(" ")[0],
      ).toBe(String(process.pid));
      expect(
        messages.some((m) =>
          m.startsWith(`waiting for another check (pid ${process.pid}`),
        ),
      ).toBe(true);

      winner.release();
      const loser = await loserPromise;
      expect(
        fs.readFileSync(path.join(lockDir, "pid"), "utf8").trim().split(" ")[0],
      ).toBe("4242");
      loser.release();
      expect(fs.existsSync(lockDir)).toBe(false);
    } finally {
      cleanupLockDir(lockDir);
    }
  });

  it("treats a live pid with a different start time as stale (pid reuse)", async () => {
    const lockDir = makeTempLockDir();
    try {
      fs.mkdirSync(lockDir);
      fs.writeFileSync(path.join(lockDir, "pid"), `${process.pid} 1\n`);
      const messages: string[] = [];
      const lock = await acquireCheckLock({
        lockDir,
        pid: 4242,
        pollMs: 15,
        registerSignalHandlers: false,
        onMessage: (m) => messages.push(m),
        isAlive: () => true,
        startTimeOf: (p) => (p === process.pid ? "999" : undefined),
      });
      expect(messages).toEqual([
        `taking over stale check lock (pid ${process.pid})\n`,
      ]);
      lock.release();
    } finally {
      cleanupLockDir(lockDir);
    }
  });

  it("readStartTime reads the current process start time where /proc exists", () => {
    if (!fs.existsSync("/proc/self/stat")) return;
    expect(readStartTime(process.pid)).toMatch(/^\d+$/);
  });

  it("releases the lock on SIGINT and removes signal listeners on normal release", async () => {
    const lockDir = makeTempLockDir();
    try {
      const beforeSigint = process.listenerCount("SIGINT");
      const beforeSigterm = process.listenerCount("SIGTERM");

      const lock1 = await acquireCheckLock({
        lockDir,
        pid: process.pid,
        registerSignalHandlers: true,
        onSignal: () => {},
      });
      expect(process.listenerCount("SIGINT")).toBe(beforeSigint + 1);
      expect(process.listenerCount("SIGTERM")).toBe(beforeSigterm + 1);

      lock1.release();
      expect(process.listenerCount("SIGINT")).toBe(beforeSigint);
      expect(process.listenerCount("SIGTERM")).toBe(beforeSigterm);

      const signals: string[] = [];
      await acquireCheckLock({
        lockDir,
        pid: process.pid,
        registerSignalHandlers: true,
        onSignal: (sig) => signals.push(sig),
      });
      expect(fs.existsSync(lockDir)).toBe(true);

      process.emit("SIGINT");
      expect(signals).toEqual(["SIGINT"]);
      expect(fs.existsSync(lockDir)).toBe(false);
      expect(process.listenerCount("SIGINT")).toBe(beforeSigint);
      expect(process.listenerCount("SIGTERM")).toBe(beforeSigterm);
    } finally {
      cleanupLockDir(lockDir);
    }
  });
});

// The races a TLA+ model of the lock protocol found.
// Each test steers one interleaving with an isAlive callback or a one-shot fs wrapper, the way the race test above does.
describe("acquireCheckLock under the races found by the TLA+ model", () => {
  const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));

  /** Counts how many checks hold the lock at once. */
  function holdTracker() {
    let holding = 0;
    let maxHolding = 0;
    return {
      track(
        name: string,
        promise: Promise<{ release: () => void }>,
        acquired: string[],
      ) {
        return promise.then((lock) => {
          holding += 1;
          maxHolding = Math.max(maxHolding, holding);
          acquired.push(name);
          return {
            release: () => {
              holding -= 1;
              lock.release();
            },
          };
        });
      },
      get maxHolding() {
        return maxHolding;
      },
    };
  }

  function deadPid(): number {
    return (
      spawnSync(process.execPath, ["-e", ""], { stdio: "ignore" }).pid ?? 999999
    );
  }

  const insideLockDir = (lockDir: string, p: unknown) =>
    typeof p === "string" &&
    (p === lockDir || p.startsWith(lockDir + path.sep));

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("a waiter acting on a stale read never lets a third check in while the new holder runs (mutual exclusion)", async () => {
    const lockDir = makeTempLockDir();
    try {
      // A held the lock; W read A's pid file. A then releases and B acquires before W decides A is dead.
      const a = deadPid();
      fs.mkdirSync(lockDir);
      fs.writeFileSync(path.join(lockDir, "pid"), `${a}\n`);

      const tracker = holdTracker();
      const acquired: string[] = [];
      const liveExceptA = (p: number) => p !== a;
      const common = {
        lockDir,
        pollMs: 10,
        registerSignalHandlers: false,
        startTimeOf: () => undefined,
      };
      let bPromise: Promise<{ release: () => void }> | undefined;
      let cPromise: Promise<{ release: () => void }> | undefined;

      const wPromise = tracker.track(
        "W",
        acquireCheckLock({
          ...common,
          pid: 4242,
          isAlive: (p) => {
            if (p !== a) return true;
            if (!bPromise) {
              fs.rmSync(lockDir, { recursive: true, force: true }); // A's release()
              bPromise = tracker.track(
                "B",
                acquireCheckLock({
                  ...common,
                  pid: 5151,
                  isAlive: liveExceptA,
                }),
                acquired,
              );
              // C starts right after W's first rename of the lock (or of anything in it).
              const realRename = fs.renameSync;
              const spy = jest
                .spyOn(fs, "renameSync")
                .mockImplementation((from, to) => {
                  realRename(from, to);
                  if (insideLockDir(lockDir, from) && !cPromise) {
                    spy.mockRestore();
                    cPromise = tracker.track(
                      "C",
                      acquireCheckLock({
                        ...common,
                        pid: 6161,
                        isAlive: liveExceptA,
                      }),
                      acquired,
                    );
                  }
                });
            }
            return false;
          },
        }),
        acquired,
      );

      await tick(80);
      expect(bPromise).toBeDefined();
      expect(cPromise).toBeDefined();
      expect(acquired).toEqual(["B"]);
      expect(tracker.maxHolding).toBe(1);
      expect(fs.readFileSync(path.join(lockDir, "pid"), "utf8").trim()).toBe(
        "5151",
      );

      (await bPromise!).release();
      // W and C take turns after B; never both at once.
      const pending = new Map<string, Promise<{ release: () => void }>>([
        ["W", wPromise],
        ["C", cPromise!],
      ]);
      while (pending.size > 0) {
        const [name, lock] = await Promise.race(
          [...pending].map(([n, p]) => p.then((l) => [n, l] as const)),
        );
        pending.delete(name);
        await tick(30);
        expect(tracker.maxHolding).toBe(1);
        lock.release();
      }
      expect(acquired.sort()).toEqual(["B", "C", "W"]);
      expect(fs.existsSync(lockDir)).toBe(false);
    } finally {
      cleanupLockDir(lockDir);
    }
  });

  it("a stale takeover landing between the new holder’s directory creation and its pid write does not fail it with ENOENT (line 191)", async () => {
    const lockDir = makeTempLockDir();
    try {
      // A has released; B acquires. W, acting on its read of A, moves the lock dir aside and deletes it (it has no pid file).
      const realWrite = fs.writeFileSync;
      const spy = jest
        .spyOn(fs, "writeFileSync")
        .mockImplementation((...args: Parameters<typeof fs.writeFileSync>) => {
          spy.mockRestore();
          if (fs.existsSync(lockDir)) {
            const staleDir = `${lockDir}.stale.4242.1`;
            fs.renameSync(lockDir, staleDir);
            fs.rmSync(staleDir, { recursive: true, force: true });
          }
          realWrite(...args);
        });

      const lock = await acquireCheckLock({
        lockDir,
        pid: 5151,
        registerSignalHandlers: false,
        startTimeOf: () => undefined,
      });
      expect(fs.readFileSync(path.join(lockDir, "pid"), "utf8").trim()).toBe(
        "5151",
      );
      lock.release();
      expect(fs.existsSync(lockDir)).toBe(false);
    } finally {
      cleanupLockDir(lockDir);
    }
  });

  it("a stale takeover landing between the new holder’s pid write and its confirmation does not fail it with ENOENT (line 197)", async () => {
    const lockDir = makeTempLockDir();
    try {
      // W moves the lock dir aside right after B's pid write, and puts it back (it is not A's) after B's next file call.
      const staleDir = `${lockDir}.stale.4242.1`;
      let moved = false;
      const realWrite = fs.writeFileSync;
      const realRead = fs.readFileSync;
      const realRename = fs.renameSync;
      const putBack = () => {
        if (moved) {
          moved = false;
          try {
            realRename(staleDir, lockDir);
          } catch {
            fs.rmSync(staleDir, { recursive: true, force: true });
          }
        }
      };
      const writeSpy = jest
        .spyOn(fs, "writeFileSync")
        .mockImplementation((...args: Parameters<typeof fs.writeFileSync>) => {
          writeSpy.mockRestore();
          realWrite(...args);
          if (fs.existsSync(lockDir)) {
            realRename(lockDir, staleDir);
            moved = true;
          }
        });
      const readSpy = jest.spyOn(fs, "readFileSync").mockImplementation(((
        ...args: Parameters<typeof fs.readFileSync>
      ) => {
        try {
          return realRead(...args);
        } finally {
          if (moved) {
            readSpy.mockRestore();
            putBack();
          }
        }
      }) as typeof fs.readFileSync);
      const renameSpy = jest
        .spyOn(fs, "renameSync")
        .mockImplementation((from, to) => {
          try {
            realRename(from, to);
          } finally {
            if (moved) {
              renameSpy.mockRestore();
              putBack();
            }
          }
        });

      const lock = await acquireCheckLock({
        lockDir,
        pid: 5151,
        registerSignalHandlers: false,
        startTimeOf: () => undefined,
      });
      putBack();
      expect(fs.readFileSync(path.join(lockDir, "pid"), "utf8").trim()).toBe(
        "5151",
      );
      lock.release();
      expect(fs.existsSync(lockDir)).toBe(false);
    } finally {
      cleanupLockDir(lockDir);
    }
  });

  it("undoes the claim of a check that died mid-takeover, then takes the dead holder’s lock over", async () => {
    const lockDir = makeTempLockDir();
    try {
      const holder = deadPid();
      const claimer = deadPid();
      fs.mkdirSync(lockDir);
      fs.writeFileSync(
        path.join(lockDir, `pid.claim.${claimer}.-.dead-nonce`),
        `${holder}\n`,
      );

      const messages: string[] = [];
      const lock = await acquireCheckLock({
        lockDir,
        pid: process.pid,
        pollMs: 10,
        registerSignalHandlers: false,
        onMessage: (m) => messages.push(m),
      });
      expect(fs.readdirSync(lockDir)).toEqual(["pid"]);
      expect(
        fs.readFileSync(path.join(lockDir, "pid"), "utf8").trim().split(" ")[0],
      ).toBe(String(process.pid));
      expect(messages).toEqual([
        `taking over stale check lock (pid ${holder})\n`,
      ]);
      lock.release();
      expect(fs.existsSync(lockDir)).toBe(false);
    } finally {
      cleanupLockDir(lockDir);
    }
  });

  it("waits while a live check holds a claim on the pid file", async () => {
    const lockDir = makeTempLockDir();
    try {
      fs.mkdirSync(lockDir);
      const claim = path.join(lockDir, `pid.claim.${process.pid}.-.live-nonce`);
      fs.writeFileSync(claim, `${process.pid}\n`);

      let acquired = false;
      const promise = acquireCheckLock({
        lockDir,
        pid: 4242,
        pollMs: 10,
        registerSignalHandlers: false,
      }).then((lock) => {
        acquired = true;
        return lock;
      });
      await tick(60);
      expect(acquired).toBe(false);

      // The claimer finds its holder dead and deletes the lock.
      fs.rmSync(lockDir, { recursive: true, force: true });
      const lock = await promise;
      expect(fs.readFileSync(path.join(lockDir, "pid"), "utf8").trim()).toMatch(
        /^4242\b/,
      );
      lock.release();
    } finally {
      cleanupLockDir(lockDir);
    }
  });

  it("a release while a waiter holds a claim on its pid file leaves the lock for the waiter to judge", async () => {
    const lockDir = makeTempLockDir();
    try {
      const lock = await acquireCheckLock({
        lockDir,
        pid: 5151,
        registerSignalHandlers: false,
        startTimeOf: () => undefined,
      });
      const claim = path.join(lockDir, "pid.claim.4242.-.waiter-nonce");
      fs.renameSync(path.join(lockDir, "pid"), claim);

      lock.release();
      expect(fs.readdirSync(lockDir)).toEqual([
        "pid.claim.4242.-.waiter-nonce",
      ]);
      expect(fs.readFileSync(claim, "utf8").trim()).toBe("5151");
    } finally {
      cleanupLockDir(lockDir);
    }
  });

  it("removes its private directory when acquiring fails on an unexpected error", async () => {
    const lockDir = makeTempLockDir();
    try {
      fs.mkdirSync(lockDir);
      fs.writeFileSync(path.join(lockDir, "pid"), `${process.pid}\n`);
      const realRead = fs.readFileSync;
      jest.spyOn(fs, "readFileSync").mockImplementation(((
        ...args: Parameters<typeof fs.readFileSync>
      ) => {
        if (args[0] === path.join(lockDir, "pid")) {
          throw Object.assign(new Error("EACCES: permission denied"), {
            code: "EACCES",
          });
        }
        return realRead(...args);
      }) as typeof fs.readFileSync);

      await expect(
        acquireCheckLock({
          lockDir,
          pid: 4242,
          registerSignalHandlers: false,
          startTimeOf: () => undefined,
        }),
      ).rejects.toThrow("EACCES");
      expect(fs.readdirSync(path.dirname(lockDir))).toEqual(["check.lock"]);
    } finally {
      cleanupLockDir(lockDir);
    }
  });
});

describe("isPidAlive", () => {
  it("returns true for the current process and false for invalid pids", () => {
    expect(isPidAlive(process.pid)).toBe(true);
    expect(isPidAlive(0)).toBe(false);
    expect(isPidAlive(-1)).toBe(false);
    expect(isPidAlive(Number.NaN)).toBe(false);
  });
});

describe("DEFAULT_LOCK_DIR", () => {
  it("is named after the repo, in the OS temp dir", () => {
    expect(DEFAULT_LOCK_DIR).toBe(path.join(os.tmpdir(), "example-repo-check.lock"));
  });
});
