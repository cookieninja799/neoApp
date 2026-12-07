# Update round for builder ch01 (chores 01)

You are still the Builder for chores 01 (the dependency update). Both reviews pass (0 blocking). Other tickets have landed on `origin/master` since you started. One task, nothing else:

1. In your worktree, `git fetch origin`, then `git rebase origin/master`. If `package-lock.json` conflicts, take master's, re-apply your update with npm, and check that `package.json` is unchanged and every `resolved` host is `registry.npmjs.org`.
2. In your ticket's `## Comments`, fix the one wrong line the spec review found: it says `brace-expansion 2.1.8` where the lockfile has `5.1.2` under `typescript-estree`. Commit it.
3. Run `./wf check` and a production build (`npm run build`). Both must be green.
4. Do not push, do not land, do not start reviews.
5. Report the new commit hash, `git log --oneline -3`, the `./wf check` result and test count, the build result, and any conflict you resolved.

End with the done line: `DONE builder ch01: <one line>`, or `NEEDS builder ch01: <question>`.
