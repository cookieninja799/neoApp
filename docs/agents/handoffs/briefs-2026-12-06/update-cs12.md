# Update round for builder cs12 (connected-system ticket 12)

You are still the Builder for ticket 12. Both reviews pass (0 blocking). Other connected-system tickets (04 to 10) have landed on `origin/master` since you started. One task, nothing else:

1. In your worktree, `git fetch origin`, then `git rebase origin/master`. Resolve any conflict so ticket 12's wording changes are kept and the other tickets' changes are kept too.
2. Set ticket 12's row in the table of `docs/plans/connected-system/spec.md` to `done` if it still says `ready-for-agent`, and commit it.
3. Run `./wf check`. It must be green.
4. Do not push, do not land, do not start reviews, do not fix the non-blocking findings. There is no browser check for this ticket (wording only).
5. Report the new commit hash, `git log --oneline -3`, the `./wf check` result and test count, and any conflict you resolved.

End with the done line: `DONE builder cs12: <one line>`, or `NEEDS builder cs12: <question>`.
