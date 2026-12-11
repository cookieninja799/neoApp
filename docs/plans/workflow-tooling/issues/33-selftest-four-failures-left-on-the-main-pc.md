# 33: `./wf selftest` still fails 4 tests on the main PC after 30

Parent spec: [../spec.md](../spec.md). Filed 2026-12-11 by `mac-coord8` on the chief of staff's (`cos37`) request, after workflow-tooling 30 landed (`4022d04`). Follows [20](20-selftest-red-on-the-main-pc.md) and [30](30-selftest-fails-and-the-gate-does-not-run-it.md).

## What to build

Since 30, `./wf check` runs `./wf selftest`, so a self-test that fails on one machine turns that machine's `./wf check` (and `./wf land`) red. `cos37` ran `./wf selftest` on the main PC (`desktop-2o35kmv`, WSL2, git 2.25) at `master` `4022d04`: **890 passed, 4 failed** (more than 20 failed before 30). The four:

1. `land.mjs` end-to-end: "says so when the branch names a ticket it does not have; a branch that builds a ticket".
2. `preflight.mjs` failures: "FAILs the git identity of a local session that has none; only WARNs the missing identity in a cloud session".
3. "refuses when a test hook env var is set outside os.tmpdir()".
4. `scripts/push.mjs` end-to-end (ticket 20 saw a `push.test.ts` case fail once and pass another time; may be the same one).

All four pass on the Mac mini (git 2.4x).

Wanted:

1. Reproduce each on the main PC, over `ssh pc`, in a detached temp worktree of `origin/master` (not the main PC's own clone or another agent's worktree); remove it after. Record the failure text and the cause in Comments: git 2.25 behaviour, WSL2 paths or temp dir, the main PC's git config (identity, default branch), or a flaky test.
2. Fix each in the tests or the kit so `./wf selftest` passes on both machines; where the cause is the machine and a fix in code would be wrong, say so as an `Open question (user):` rather than skipping the test. Do not change `.claude/settings.json` or the main PC's global git config.
3. A flaky case is made deterministic, or named with the reason.

**Blocked by:** None. Queued after [31](31-capacity-check-reads-macos-memory.md).

**Stops at:** None.

**Where:** local. Built on the Mac mini (`ai-server`), reproduced and checked on the main PC (`desktop-2o35kmv`) over `ssh pc`; its review runs on the main PC.

**Removes:** What is left of [20](20-selftest-red-on-the-main-pc.md): once this is done, 20 can be closed (its item 1, `git init -b`, was done in 30).

**Size:** S to M. Four tests, cause unknown for each.

**Status:** ready-for-agent

- [ ] Each of the four reproduced on the main PC at `origin/master`, failure text and cause in Comments.
- [ ] Tests first: each fix is seen red on the main PC before it and green after.
- [ ] `./wf selftest` passes on the main PC and on the Mac mini.
- [ ] `./wf check` passes on the main PC, and on the Mac mini but for the known build failure in a worktree.

## Comments

- 2026-12-11, filing (`mac-coord8`): from `cos37`'s run on the main PC at `4022d04`. Nothing was run by the filer. Builder: Opus (diagnosis across two machines, causes unknown; not a well-specified small ticket).
