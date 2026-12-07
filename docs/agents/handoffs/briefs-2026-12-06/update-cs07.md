# Update round for builder cs07 (connected-system ticket 07)

You are still the Builder for ticket 07. Both reviews pass (0 blocking). Tickets 04, 05, 08, 09 and 10 have landed on `origin/master` (and other docs commits) since you started. One task, nothing else:

1. In your worktree, `git fetch origin`, then `git rebase origin/master`. Resolve any conflict so ticket 07's behaviour is unchanged. Ticket 10 edited `SceneLegend.tsx`, `TrackReadout.tsx` and the Scene's distance layout; keep both behaviours.
2. Set ticket 07's row in the table of `docs/plans/connected-system/spec.md` to `done` if it still says `ready-for-agent`, and commit it.
3. Run `./wf check`. It must be green.
4. Do not push, do not land, do not start reviews, do not fix the non-blocking findings.
5. Report the new commit hash, `git log --oneline -3`, the `./wf check` result and test count, any conflict you resolved, and what you saw in a browser look at one fixture day at 1280x800 and 390x844: the NEO view of one rock (rock about a third of the shorter side, the Earth edge marker, the HUD), with ticket 10's Distances control present. Save the screenshots under `docs/plans/connected-system/runtime-checks/2026-12-06-ticket-07/` on your branch and commit them, and name the files in your report.

End with the done line: `DONE builder cs07: <one line>`, or `NEEDS builder cs07: <question>`.
