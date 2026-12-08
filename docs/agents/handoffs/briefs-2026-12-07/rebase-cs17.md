# Brief: Builder connected-system-17, rebase onto `master`, 2026-12-07

You are the Builder of connected-system 17 (`docs/agents/roles/builder.md`), in your worktree on the branch `connected-system-17`, at `35c58a2` after fix round 5. No new findings: this round only brings the branch up to date so it can be reviewed and landed.

Since you branched, tickets 15 (`afc4807`) and 16 (`0d24151`) landed on `master`. Both touch the Scene.

1. `git fetch origin`, then rebase `connected-system-17` onto `origin/master`. Resolve conflicts so that 15's and 16's behaviour on `master` is kept whole and 17 adds only what its ticket asks. Where a conflict cannot be resolved without choosing between a line of 17 and a line of 15 or 16, stop and ask with a `NEEDS` line.
2. Run `./wf check`. Fix only what the rebase broke.
3. Take the runtime-check screenshots of ticket 17 again on the rebased branch (the same fixtures and sizes as round 5, in the same folder) and say in the report whether the rocks look as they did at `35c58a2`.
4. Report: the new head commit, the conflicts and how each was resolved, the `./wf check` result, and anything of 15 or 16 that looks different with 17 on top.

Do not push. Use `git --no-pager`. Stop any dev server and browser you start.

End with the done line: `DONE builder connected-system-17: <one line>` or `NEEDS builder connected-system-17: <question>`.
