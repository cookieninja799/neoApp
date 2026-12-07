# 08: `./wf cleanup` and `./wf land`: close the ticket's panes and tab, its worktree and stale sessions

Parent spec: [../spec.md](../spec.md).

## What to build

On 2026-12-06 `./wf land` closed nothing: the ticket's panes were closed by hand, and so were its worktree and local branch (`docs/plans/workflow-tooling/RUNS.md`, ticket 01, "Left open"). The chief-of-staff card also asks for stopping background agent sessions still running in the landed worktree, since closing a pane does not stop them. With coordinators and reviewers in panes (tickets 05, 06) that is up to four panes and a tab per ticket.

What to build:

1. **A module** `.agents/workflow/cleanup-core.ts` (pure decisions) and a command `./wf cleanup <branch> [--dry-run] [--keep-remote]` (`cleanup.mjs`, registered in `.agents/workflow/cli.mjs`). It refuses unless `<branch>` is already an ancestor of the trunk (landed), so it can never discard unlanded work. In order, each step printing one line, as `land.mjs` does:
   1. Find the ticket's worktree (`git worktree list`, the one on `<branch>`) and its panes: every pane of this repo's workspace whose working directory is that worktree or under it, using the pane reading of ticket 07 (`panes-core.ts`). The caller's own pane (`HERDR_PANE_ID`) is never closed, and the command says so when it skips it.
   2. Close those panes (`herdr pane close`), then the ticket's tab when no pane is left in it.
   3. Stop stale sessions: processes whose current directory (`/proc/<pid>/cwd` on Linux; `lsof -d cwd` elsewhere) is the worktree or under it, or ends in `(deleted)` and names the worktree. `SIGTERM`, a short wait, then report any still alive; never `SIGKILL`, never a process outside the worktree, never the command's own process or its parents. Say what it stopped (pid, command line).
   4. Remove the worktree (`git worktree remove`, no `--force`; a dirty worktree is left and named) and delete the local branch (`git branch -d`).
   5. The remote branch `origin/<branch>`: see the open question below. Until the user answers, it is left in place and the last line says so.
   `--dry-run` prints what each step would do and changes nothing.
2. **`./wf land` calls it** after its last line "Landed ...": `land.mjs` runs `cleanup <branch>` on the landed branch unless `--keep-panes` is given (add that flag; `FLAGS` and the usage text in `land.mjs` list it). A cleanup failure prints its lines and does not undo the landing or change land's exit code. `--dry-run` of land shows the cleanup as a step it would take. The fixture tests for land still run in a temp repo with no Herdr: cleanup there finds no workspace and does the git steps only, and says so.
3. **Another machine.** A pane or worktree on a machine other than the one running the command is out of reach: the last line says "left on <machine>: ..." when the branch's worktree is not found here but a pane's directory names it (do not try to reach the other machine).

**Blocked by:** 07.

**Stops at:** None.

**Where:** local. Tests run anywhere; the real check needs Herdr.

**Removes:** The hand-closing of a landed ticket's panes, tab, worktree and branch.

**Status:** ready-for-agent

- [ ] Tests first, seen failing (new `.agents/workflow/tests/cleanup.test.ts`, fake runner and a fixture repo; and a case in `tests/land.test.ts`): `cleanup` refuses an unlanded branch; closes only panes under the worktree; skips the caller's pane; closes the tab once empty; names a stale process and stops only one under the worktree; leaves a dirty worktree and says so; `--dry-run` changes nothing; `land` calls it and keeps its own exit code when cleanup fails; `land --keep-panes` skips it.
- [ ] Run for real on the main PC: build a throwaway ticket (a branch with one docs commit in a worktree, two idle shell panes and one `sleep 600` started from that worktree), land it with `./wf land <branch>` (or `cleanup` after a manual merge when landing is not wanted), and show after: `./wf panes` has no pane or tab for it, `git worktree list` and `git branch --list <branch>` do not name it, the `sleep` is gone, and the shared checkout's own pane is still open. Paste the output in Comments.
- [ ] A pane in another repo's workspace is untouched (state how it was checked).
- [ ] `./wf help` lists `cleanup`; `./wf check` passes; `./wf selftest` passes.

## Comments

- Answered (user, 2026-12-06): yes, as recommended: landing deletes the landed branch on origin after the trunk push succeeded, with `--keep-remote` to skip it. Question was: (2026-12-06, from filing this plan, on `./wf land` leaving `origin/<branch>`) Should landing also delete the ticket's branch on the remote? Example: after the workflow-tooling 01 landing, `origin/workflow-tooling-01` stayed on GitHub as a copy of work already on `master`. Recommended: yes, only for the branch just landed and only after the trunk push succeeded, with `--keep-remote` to skip it. Why: it is a copy of landed work, `./wf check:plans` already tracks gone and stale branches, and nobody has needed one. The other side: deleting is a push to the remote the user did not ask for, and a branch you want to look at later is gone (the commits stay on `master`). Built as "left in place" until you answer; the change is one step in `cleanup.mjs`.
