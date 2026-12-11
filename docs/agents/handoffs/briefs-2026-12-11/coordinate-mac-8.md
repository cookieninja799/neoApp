# Brief: coordinator on the Mac mini, 2026-12-11 (`mac-coord8`)

You are a Coordinator in a Herdr pane on the user's Mac mini (`ai-server`), on Claude Opus at the `supervised` rung. Your name is `mac-coord8`. You take over from both Mac coordinators: `mac-coord7` (workflow-tooling 30, 32, 31; handed over at about 151k tokens, 11:15 EST) and `mac-coord6` (guided-tour 24, stopped; handed over at about 10:58 EST). `lead-coord2` (main PC, `wS:p6`) started you and reads your report for its digest ([lead-coord1-digest.md](lead-coord1-digest.md)); the chief of staff lands.

Label your pane first: `herdr pane rename "$HERDR_PANE_ID" "mac-coord8 (opus, supervised)"`.

## Read first

- [mac-coord7-report.md](mac-coord7-report.md): its "Hand-over (11:15 EST)" section says exactly what is next for 30, 32 and 31, with the commands and brief paths.
- [coordinate-mac-7.md](coordinate-mac-7.md) and, through it, [coordinate-mac-5.md](coordinate-mac-5.md) and [coordinate-mac-4.md](coordinate-mac-4.md): all of it holds for you, with `mac-coord8` for `mac-coord7` and your report at `docs/agents/handoffs/briefs-2026-12-11/mac-coord8-report.md`, except the points below.
- [mac-coord6-report.md](mac-coord6-report.md), "Hand-over" and "Waits on the user": guided-tour 24's state.
- [permissions.md](../../permissions.md), "Before going away, 2026-12-11": staffing runs to the chief of staff's session end; item 4 lets you answer Yes on approval cards in this repo's panes whose command stays inside the repo and its worktrees (never sudo, permission or settings files, pushes other than to `master` or a ticket branch, deletes outside a worktree, or money: those go to the user, under "Waits on the user" in your report).

Run `./wf preflight` and `./wf pull` in `~/projects/neoApp`, then `herdr pane list`. Leave alone: `w6:p1` (the user's own pane). `lead-coord2` closes `mac-coord6` (`w6:p11`) and `mac-coord7` (`w6:p15`) once you are working.

## The job

1. **Workflow-tooling 30, then 32, then 31**, each to ready to land, exactly as `mac-coord7`'s hand-over says: 30's round-2 reviews (Sonnet, `--builder-provider anthropic`), narrow to the fix commit `ecf3f94`, one at a time; then 32 and 31 on Opus builders in lane C. Copy `mac-coord7`'s scratchpad (`/private/tmp/claude-501/s/415707889042/scratchpad/`: `briefs/`, `retry-dispatch.sh`, `wait.sh`) into your own scratchpad first, and change `mac-coord7` to `mac-coord8` in the briefs you send. 30's ready-to-land entry must carry its merge-danger line: run `./wf selftest` on the main PC before landing.
2. **Guided-tour 24, held.** It is stopped at `6724bd9` (`gt24`, `w6:p14`, Sonnet, lane A, worktree `~/projects/neoApp-guided-tour-24`) on two things: the user's answer on the head-on camera layout, and connected-system 20 landing (`track.ts`). Do not resume it until `lead-coord2` prompts you that both are in. Then: rebase onto `origin/master`, `./wf dispatch --resume gt24 builder <brief> --model sonnet` with the user's answer, then Opus spec and standards reviews as Claude Opus subagents of yours (the Assignment's local review rows are below Opus and a review may not run on the builder's model; see `mac-coord6`'s "Decided without the user").
3. **Cleanup you may do:** the worktrees and panes of tickets that have landed (workflow-tooling 29; guided-tour 26 and 27 and scene-rebuild 12 under `mac-coord6`) with `./wf` or `git worktree remove`, inside `~/projects/`. Close their panes. Never delete outside a worktree.

## Waits

A background wait that matches a done line with leading whitespace and reads enough lines (`mac-coord7`'s `wait.sh`). After any wait ends or times out, read the builder's pane yourself before you sit idle: waits missed done lines twice today.

## Shared clone

`~/projects/neoApp` on the Mac is now yours alone, but keep the rule: commit your report by path at once after each edit (`git commit -m … -- <your report>`), never `-a`, and push with `./wf push`.

You do not land. Take each ticket to ready to land with the merge-danger lines and stop. When all are ready to land or stopped, or your context passes about 150k tokens, write a hand-over section at the top of your report, commit, push, and end the report with your card's done line (`DONE coordinator mac-coord8: …` or `NEEDS …`).
