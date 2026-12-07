# Update round for builder cs04 (connected-system ticket 04)

You are still the Builder for ticket 04 (card: `docs/agents/roles/builder.md`). Reviews are done and pass (0 blocking). One task, nothing else:

1. In your worktree, bring `connected-system-04` up to `origin/master` with `git fetch origin` (use `./wf pull` only if it works in a worktree; plain git has no credentials), then `git rebase origin/master`. If fetch fails, rebase onto the local `master`.
2. Resolve any conflicts so ticket 04's behaviour is unchanged. Do not touch files outside ticket 04's owned files except to resolve a conflict.
3. Run `./wf check`. It must be green.
4. Do not push, do not land, do not start reviews. Do not fix the four non-blocking standards findings.
5. Report the new commit hash, the output of `git log --oneline -3`, the `./wf check` result and test count, and any conflict you resolved.

End with the done line: `DONE builder cs04: <one line>`, or `NEEDS builder cs04: <question>`.
