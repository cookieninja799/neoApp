# Update for builder cs18 (connected-system ticket 18): the ticket changed

The user added two things to ticket 18 after you were dispatched, from the clutter research. They are in the ticket on `master` (commit `3ba3871`), in the section headed "Added 2026-12-06 21:37 EST, after the builder was dispatched" (under `## Comments` or in the body: search the file for that heading). **That section wins over the earlier text where they differ.** In short: the card's pixel budget is a constant that a test pins; "What is drawn here" sits behind a closed toggle with `aria-expanded`; the `drawn` tags are always visible; and there are new acceptance and runtime-check lines.

1. In your worktree, `git fetch origin`, then `git rebase origin/master`. Master now also has tickets 06, 12, 13 and chores 01 landed. Resolve any conflict so both sides' behaviour is kept.
2. Re-read the ticket from `master` (`git show origin/master:docs/plans/connected-system/issues/18-neo-view-clear-rock-and-honest-control.md`) and build the added section's items, tests first, as before. Where your earlier work already does something the new section changes, change it.
3. Your runtime checks (both fixture days, 1280x800 and 390x844, screenshots looked at, measured) and the new checks in the section are redone on the final code.
4. Do not push, do not land, do not start reviews. `./wf check` green.

End with the done line: `DONE builder cs18: <one line>`, or `NEEDS builder cs18: <question>`.
