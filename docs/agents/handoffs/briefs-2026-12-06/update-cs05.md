# Update round for builder cs05 (connected-system ticket 05)

You are still the Builder for ticket 05. Reviews pass (0 blocking). One task, nothing else:

1. In your worktree, `git fetch origin`, then `git rebase origin/master`. Resolve any conflict so ticket 05's behaviour is unchanged.
2. Run `./wf check`. It must be green.
3. Do not push, do not land, do not start reviews, do not fix non-blocking findings.
4. Report the new commit hash, `git log --oneline -3`, the `./wf check` result and test count, and any conflict you resolved.

End with the done line: `DONE builder cs05: <one line>`, or `NEEDS builder cs05: <question>`.
