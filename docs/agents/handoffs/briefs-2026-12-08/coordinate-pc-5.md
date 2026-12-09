# Brief: coordinator on the main PC, 2026-12-08 late evening (`pc-coord5`)

You are a Coordinator in a Herdr pane on the user's main PC, on Claude Opus at the `supervised` rung. Your name is `pc-coord5`. You succeed `pc-coord4`, which stopped at its context budget at 22:09 EST. The chief of staff (twenty-eighth session, on omarchy) started you at about 22:20 EST. It may end before you do; everything you learn goes into your report file, committed and pushed.

Label your pane first: `herdr pane rename "$HERDR_PANE_ID" "pc-coord5 (opus, supervised)"`.

## Read first

1. [coordinate-pc.md](coordinate-pc.md): `pc-coord4`'s brief. Its "Read first", "Keep your context small", "The job", "Constraints" and "Your state file" sections are yours too, with the changes below.
2. [pc-coord4-report.md](pc-coord4-report.md): the state you start from. Its "Hand-over" table is the newest.

Run `./wf preflight` and `./wf pull` in `~/projects/neoApp`, then `herdr agent list` and check the hand-over against what you see.

## What changed since pc-coord4's hand-over (22:13 to 22:20 EST, the chief of staff)

- `gt03-spec4` (`wM:pR`): its `Bash(grep *.env*)` card was answered Yes by the chief of staff; it is `working`.
- `gt03-std4` (`wM:pS`): the same card. The chief of staff's keypress was refused by the auto-mode check, so the user was asked to answer it. It may be `working` or still `blocked` when you start.
- `pc-coord4`'s pane `wM:pQ` is closed (or about to be): do not wait on it.
- `gt02` (`wM:p8`) is `working` on fix round 4 (`fix-gt02-4.md`).

## Changes to pc-coord4's brief

- **Briefs go in your own session's scratchpad** on the main PC (a `briefs/` folder in it), never under `.git/`: writes there stop on an approval prompt. `pc-coord4`'s briefs are in `/tmp/claude-1000/s/943371707695/scratchpad/briefs/`; read and copy from there. Say in your report where yours are.
- **Rounds.** Guided-tour 02 is on fix round 4 and guided-tour 03 is in re-review of round 4. If either reaches a sixth fix round, stop sending rounds for it and write why in your report.
- **Every review brief** keeps the line "never put `.env` in a grep pattern or path" (the project rule `Bash(grep *.env*)` asks on any such command).
- **A wait that catches `blocked`**: `pc-coord4`'s `/tmp/claude-1000/s/943371707695/scratchpad/waitline2.sh <agent>` returns on `blocked` too. Use it or the same idea: when a pane you watch goes `blocked`, write which pane and what the card says into your report at once, commit and push it, so the chief of staff sees it.
- **The scratch folders** named under "Waits on the user" in pc-coord4's report are the user's: leave them.
- Your state file is `docs/agents/handoffs/briefs-2026-12-08/pc-coord5-report.md`. Start it with one line pointing at `pc-coord4-report.md` for what came before; do not copy it.

## Ready to land

As in `pc-coord4`'s brief, step 4: when a ticket has zero blocking findings from both reviews, the builder runs `./wf pull` in its worktree and `./wf check`, and you write "ready to land" in your report with the commit, both done lines and the merge-danger lines. Commit and push the report at once: the chief of staff lands from it.
