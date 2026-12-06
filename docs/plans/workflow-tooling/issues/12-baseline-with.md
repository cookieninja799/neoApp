# 12: `./wf baseline --with`: show red for a new or extended test file

Parent spec: [../spec.md](../spec.md).

## What to build

The Coordinator card ([coordinator.md](../../../agents/roles/coordinator.md), "May not touch") holds any ticket whose new test was not seen failing on `master` and passing on the branch, and points at `./wf baseline -- <the test command>`. Seen 2026-12-06: `./wf baseline` cannot show red for a new test file (the file does not exist on `master`, so a command that names it fails with "no tests found" or a missing path, which is not the red of a failing assertion) or for an extended one (the `master` copy lacks the new cases, so it passes). Coordinators wrote a wrapper by hand each time. `baseline.mjs` makes a detached worktree of the trunk and runs the command there.

What to change (`baseline.mjs`, `baseline-core.ts`, `tests/baseline.test.ts`):

1. A flag `--with <ref> <path>...` before the command (`./wf baseline --with HEAD src/lib/x.test.ts -- npx vitest run src/lib/x.test.ts`): after making the worktree and before running the command, copy each named path as it is at `<ref>` into the worktree (`git show <ref>:<path>`, creating directories). The paths must be test files by name pattern (`*.test.*`, `*.spec.*`, or under a `tests/` or `__tests__/` directory); anything else is refused, so the trunk's code is never replaced by the branch's and the run is the branch's tests against the trunk's code.
2. The run's output says which files were overlaid and whether each is new on the branch (absent on the trunk) or changed. A path absent at `<ref>` is an error.
3. Cleanup is unchanged: the worktree is removed as before and the path rule in `planRemoval` holds. Without `--with` nothing changes.
4. The command's exit code is passed through, so red is exit 1 from a failing assertion. When the overlaid file is new and the command failed because the file was not found (the overlay did not take), say so rather than passing the code off as red.
5. `docs/agents/roles/builder.md` and `coordinator.md` name `./wf baseline`; do not edit them (ticket 15 does).

**Blocked by:** None.

**Stops at:** None.

**Where:** local.

**Removes:** The hand-written wrapper.

**Status:** ready-for-agent

- [ ] Tests first, seen failing (`.agents/workflow/tests/baseline.test.ts`): the argument parser reads `--with <ref> <paths>... -- <command>`; a non-test path is refused; a path absent at the ref is refused; the overlay copies a new file and an extended file into the throwaway worktree (fixture repo) and the command sees them; no `--with` behaves as today.
- [ ] Run for real in this repo: on a scratch branch add a new test file with one failing assertion against current code (then also the case of a passing new test and of an extended existing test file with one new case); `./wf baseline --with HEAD <file> -- <the repo's test command on that file>` exits 1 with the assertion failure for the failing case, exits 0 for the passing case run on the branch, and the new-file case no longer reads "no tests found". Paste the three runs in Comments and delete the scratch branch.
- [ ] `./wf baseline -- git status` (no `--with`) still works, and the throwaway worktree is gone after every run (`git worktree list`).
- [ ] `./wf check` passes, and `./wf selftest` passes.

## Comments
