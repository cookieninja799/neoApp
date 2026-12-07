# Update round for builder cs09 (connected-system ticket 09)

You are still the Builder for ticket 09. Reviews pass (0 blocking). Tickets 05 and 08 have landed on `origin/master` since you started. One task, nothing else:

1. In your worktree, `git fetch origin`, then `git rebase origin/master`. Resolve any conflict so ticket 09's behaviour is unchanged (ticket 05 changed `SceneCanvas.tsx` and `SceneLoader.tsx`; ticket 08 changed `Earth.tsx`, `Starfield.tsx` and the effects layer; you must not lose either side).
2. Set ticket 09's row in the table of `docs/plans/connected-system/spec.md` to `done` if it still says `ready-for-agent` (the plans check fails otherwise), and commit it.
3. Run `./wf check`. It must be green.
4. Do not push, do not land, do not start reviews, do not fix non-blocking findings.
5. Report the new commit hash, `git log --oneline -3`, the `./wf check` result and test count, any conflict you resolved, and what you saw in a quick browser look at one fixture day (rocks and trails still show with ticket 05's camera and ticket 08's art).

End with the done line: `DONE builder cs09: <one line>`, or `NEEDS builder cs09: <question>`.
