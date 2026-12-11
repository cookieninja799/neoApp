# 34: `./wf land` goes through when only docs commits arrived during its check

Parent spec: [../spec.md](../spec.md). Filed 2026-12-11 by `mac-coord9` on the user's "Yes, file it" ([permissions.md](../../../agents/permissions.md), "On return, 2026-12-11", item 3), relayed by `cos37`.

## What to build

`./wf land <branch>` rebases the branch onto `origin/master`, runs `./wf check` (minutes), then fetches again. If `origin/master` moved meanwhile, it refuses: "origin/master moved while the check ran, so the checked result is out of date: nothing was landed" (`.agents/workflow/land.mjs:349-354`). On 2026-12-11 that refused 5 lands, each time because coordinators' report and digest commits (Markdown under `docs/`) landed during the check. The rerun costs another full check and often meets the same race.

Change step 7: when the refetch shows `origin/master` moved, list the files the new commits touch (`<old origin/master>..<new origin/master>`). If `codeFiles()` (`.agents/workflow/push-decision.ts:318`, push's own rule: anything outside `docs/` except Markdown) returns none for them:

1. Rebase the land's temp branch onto the new `origin/master`. If the rebase conflicts, abort it and refuse as today (nothing landed, temp branch dropped).
2. Run the plan check against the new `origin/master`, as `./wf push` does for docs-only commits (`push.mjs:222-223`), not the whole `./wf check`. A plan-check failure refuses as today.
3. Look again (window, fetch), and repeat at most 3 times in all; then refuse as today.
4. Fast-forward and push as now. Print one `OK` line naming the docs-only commits it rebased past and that the full check was not rerun.

If any new commit touches a file `codeFiles()` keeps, refuse exactly as today. Keep the decision pure (a function in `.agents/workflow/land-decision.ts` taking the file list and returning rebase-and-recheck-plans or refuse), and `land.mjs` only runs git.

Files: `.agents/workflow/land.mjs`, `.agents/workflow/land-decision.ts`, `.agents/workflow/tests/land-decision.test.ts`, `.agents/workflow/tests/land.test.ts`; `docs/agents/merge-danger.md` or the land section of the workflow docs if they describe this refusal.

**Blocked by:** None. Queued after [33](33-selftest-four-failures-left-on-the-main-pc.md).

**Stops at:** None.

**Where:** local

**Removes:** Nothing.

**Size:** S. One decision function, one branch in step 7, tests. Sonnet may build it (the user: "we can use sonnet for well spec ed smaller tickets").

**Status:** ready-for-agent

- [ ] Tests first, seen failing: the decision returns rebase for docs-only and Markdown-only file lists, and refuse for any other file (e.g. `package.json`, `.agents/workflow/land.mjs`).
- [ ] End to end (`land.test.ts`, temp repos as its neighbours): a docs commit pushed to the remote while a stub check runs lands the branch on top of it, without a second full check; a code commit in the same spot refuses as today; a docs commit that conflicts with the branch refuses, master unchanged; a remote that moves on every look refuses after 3.
- [ ] `./wf land --dry-run` and `--help` say so.
- [ ] `./wf check` passes (on the Mac mini, all but the known build failure in a worktree).

## Comments
