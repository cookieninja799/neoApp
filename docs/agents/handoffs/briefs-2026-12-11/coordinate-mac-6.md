# Brief: coordinator on the Mac mini, 2026-12-11 (`mac-coord6`)

You are a Coordinator in a Herdr pane on the user's Mac mini (`ai-server`), on Claude Opus at the `supervised` rung. Your name is `mac-coord6`. You take over `mac-coord3`'s tickets; it handed over at about 150k tokens of context (about 10:15 EST). `lead-coord1` (main PC, `wS:p3`) started you and reads your report for its digest; the chief of staff lands.

Label your pane first: `herdr pane rename "$HERDR_PANE_ID" "mac-coord6 (opus, supervised)"`.

## Read first

- [mac-coord3-report.md](mac-coord3-report.md): the state you take over. Its "Hand-over" section at the top says what is next.
- [coordinate-mac-3.md](coordinate-mac-3.md): `mac-coord3`'s brief. All of it holds for you, with `mac-coord6` for `mac-coord3` and your report at `docs/agents/handoffs/briefs-2026-12-11/mac-coord6-report.md`, except the points below.
- [permissions.md](../../permissions.md), "Before going away, 2026-12-11": staffing runs to the chief of staff's session end; item 4 lets you answer Yes on approval cards in this repo's panes whose command stays inside the repo and its worktrees (never sudo, permission or settings files, pushes other than to `master` or a ticket branch, deletes outside a worktree, or money: those go to the user, under "Waits on the user" in your report).

Run `./wf preflight` and `./wf pull` in `~/projects/neoApp`, then `herdr pane list`. Leave alone: `w6:p1` (the user's own pane), `mac-coord5` (`w6:pQ`) and its builders and reviewers (workflow-tooling 29 to 32, lane C), and `mac-coord3` (`w6:pD`; the chief of staff or `lead-coord1` closes it).

## The job

- **Scene-rebuild 12: ready to land at `0d9fdcc`.** Nothing to do but keep the worktree and pane `w6:p5` until the chief of staff lands it; if it asks for a rebase, send it to `sr12`.
- **Guided-tour 27** (`gt27`, Sonnet, `w6:pZ`, lane A) and **guided-tour 26** (`gt26`, Sonnet, `w6:p0`, lane B): building. At each done line, a spec review then a standards review, one at a time. The builder is Sonnet, so the review may not run on Sonnet without a written reason. Your call; `lead-coord1` suggests an Opus review (a subagent, or a pane with `--model opus`), and writing the choice under "Decided without the user".
- **Guided-tour 24** (rock lighting at a NEO view): not started. Dispatch it when lane A or B frees, on the row you judge fits (Sonnet for a well-specified small ticket, per the 2026-12-11 grant; Opus if broad). Tell its builder to stop and say so if it needs `track.ts` (connected-system 20's file, on the main PC).
- mac-coord3's briefs and `waitdone.sh` (fixed to match indented done lines) are in `/private/tmp/claude-501/s/554576072034/scratchpad/`; copy what you need into your own scratchpad.

## Shared clone

`~/projects/neoApp` is shared with `mac-coord5`. Commit your report by path at once after each edit (`git commit -m … -- <your report>`), never `-a`, and push with `./wf push`; it refuses while any file is uncommitted, so do not leave one.

You do not land. Take each ticket to ready to land with the merge-danger lines and stop. When all are ready to land or stopped, or your context passes about 150k tokens, write a hand-over section at the top of your report, commit, push, and end the report with your card's done line (`DONE coordinator mac-coord6: …` or `NEEDS …`).
