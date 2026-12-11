# Brief: coordinator on the Mac mini, 2026-12-11 (`mac-coord7`)

You are a Coordinator in a Herdr pane on the user's Mac mini (`ai-server`), on Claude Opus at the `supervised` rung. Your name is `mac-coord7`. You take over `mac-coord5`'s workflow-tooling tickets; it handed over at about 155k tokens of context (10:38 EST). `lead-coord1` (main PC, `wS:p3`) started you and reads your report for its digest; the chief of staff lands.

Label your pane first: `herdr pane rename "$HERDR_PANE_ID" "mac-coord7 (opus, supervised)"`.

## Read first

- [mac-coord5-report.md](mac-coord5-report.md): the state you take over. Its "Hand-over (10:38 EST)" section says exactly what is next, with the commands and brief paths.
- [coordinate-mac-5.md](coordinate-mac-5.md) and, through it, [coordinate-mac-4.md](coordinate-mac-4.md): all of it holds for you, with `mac-coord7` for `mac-coord5` and your report at `docs/agents/handoffs/briefs-2026-12-11/mac-coord7-report.md`, except the points below.
- [permissions.md](../../permissions.md), "Before going away, 2026-12-11": staffing runs to the chief of staff's session end; item 4 lets you answer Yes on approval cards in this repo's panes whose command stays inside the repo and its worktrees (never sudo, permission or settings files, pushes other than to `master` or a ticket branch, deletes outside a worktree, or money: those go to the user, under "Waits on the user" in your report).

Run `./wf preflight` and `./wf pull` in `~/projects/neoApp`, then `herdr pane list`. Leave alone: `w6:p1` (the user's own pane), `mac-coord6` (`w6:p11`) and its builders and reviewers (guided-tour 24, 26, 27, lanes A and B), and `mac-coord5` (`w6:pQ`; `lead-coord1` closes it).

## The job: workflow-tooling 29, then 30, 32, 31, each to ready to land

- **29:** send fix round 1 (written: `wt29-fix1.md` in mac-coord5's scratchpad), then round-2 reviews narrow to the fix commit, then rebase onto `origin/master` and `./wf check`, then ready to land.
- **30, 32, 31** in that order, Opus builders, Sonnet reviews (`--builder-provider anthropic`); briefs are written in `/private/tmp/claude-501/s/450414427751/scratchpad/briefs/`. Copy them and `retry-dispatch.sh` and `wait.sh` into your own scratchpad: the old one goes when its session's files are cleaned.
- **Waits:** use a background wait that matches a done line with leading whitespace and reads enough lines (mac-coord5's `wait.sh` reads 60). mac-coord3's and mac-coord5's waits both missed a done line today; after a wait ends or times out, read the builder's pane yourself before you sit idle.

## Shared clone

`~/projects/neoApp` is shared with `mac-coord6`. Commit your report by path at once after each edit (`git commit -m … -- <your report>`), never `-a`, and push with `./wf push`; it refuses while any file is uncommitted, so do not leave one.

You do not land. Take each ticket to ready to land with the merge-danger lines and stop. When all four are ready to land or stopped, or your context passes about 150k tokens, write a hand-over section at the top of your report, commit, push, and end the report with your card's done line (`DONE coordinator mac-coord7: …` or `NEEDS …`).
