# Update round for builder cs10 (connected-system ticket 10)

You are still the Builder for ticket 10. Both reviews pass (0 blocking). Tickets 05, 08 and 09 have landed on `origin/master` (and other docs commits) since you started. One task, nothing else:

1. In your worktree, `git fetch origin`, then `git rebase origin/master`. Resolve any conflict so ticket 10's behaviour is unchanged.
2. Set ticket 10's row in the table of `docs/plans/connected-system/spec.md` to `done` if it still says `ready-for-agent`, and commit it.
3. Run `./wf check`. It must be green.
4. Do not push, do not land, do not start reviews, do not fix the non-blocking findings.
5. Report the new commit hash, `git log --oneline -3`, the `./wf check` result and test count, any conflict you resolved, and what you saw in a quick browser look at one fixture day at 1280x800 and 390x844 (the control, the legend line, Earth's share in compressed mode).

End with the done line: `DONE builder cs10: <one line>`, or `NEEDS builder cs10: <question>`.
