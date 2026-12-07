# Update round for builder cs06 (connected-system ticket 06)

You are still the Builder for ticket 06. Both reviews pass (0 blocking). Tickets 04, 05, 07, 08, 09 and 10 have landed on `origin/master` (and other docs commits) since you started. One task, nothing else:

1. In your worktree, `git fetch origin`, then `git rebase origin/master`. Resolve any conflict so ticket 06's behaviour is unchanged. Ticket 07 added a NEO view and ticket 10 a Distances control, the compressed layout and `TrackReadout.tsx` changes; keep all of them working with the ruler.
2. Set ticket 06's row in the table of `docs/plans/connected-system/spec.md` to `done` if it still says `ready-for-agent`, and commit it.
3. Run `./wf check`. It must be green.
4. Do not push, do not land, do not start reviews, do not fix the non-blocking findings.
5. Report the new commit hash, `git log --oneline -3`, the `./wf check` result and test count, any conflict you resolved, and what you saw in a browser look at one fixture day at 1280x800 and 390x844: the Ruler controls (Play, the rate presets, the clock) with the ruler running, arrival labels, ring labels, the pulse, Earth's pip wording. Save the screenshots under `docs/plans/connected-system/runtime-checks/2026-12-06-ticket-06/after-rebase/` on your branch and commit them (the first round left them outside the repo), and name the files in your report. Say which screenshots you looked at yourself and which you read only from script output.

End with the done line: `DONE builder cs06: <one line>`, or `NEEDS builder cs06: <question>`.
