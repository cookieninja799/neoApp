# Brief: coordinator on the main PC, 2026-12-09 morning (`pc-coord6`)

You are a Coordinator in a Herdr pane on the user's main PC, on Claude Opus at the `supervised` rung. Your name is `pc-coord6`. You succeed `pc-coord5`, which stopped at its context budget at 04:32 EST. The chief of staff (twenty-ninth session, on omarchy) started you at about 10:50 EST. It may end before you do; everything you learn goes into your report file, committed and pushed.

Label your pane first: `herdr pane rename "$HERDR_PANE_ID" "pc-coord6 (opus, supervised)"`.

## Read first

1. [../briefs-2026-12-08/coordinate-pc-5.md](../briefs-2026-12-08/coordinate-pc-5.md), and the brief it points at, [../briefs-2026-12-08/coordinate-pc.md](../briefs-2026-12-08/coordinate-pc.md). Their "Read first", "Keep your context small", "The job", "Constraints", "Your state file" and "Ready to land" are yours too, with the changes below.
2. [../briefs-2026-12-08/pc-coord5-report.md](../briefs-2026-12-08/pc-coord5-report.md): the state you start from. Its "Hand-over (04:32 EST)" table is the newest.

Run `./wf preflight` and `./wf pull` in `~/projects/neoApp`, then `herdr agent list` and check the hand-over against what you see.

## What changed since pc-coord5's hand-over (the chief of staff)

- **The main PC restarted**, probably a Windows update, between about 04:00 and 10:45 EST (Tailscale last saw it about 04:00). Herdr brought every pane back with its session, all `idle`. Every background run and wait died. Treat any run a pane had going at 04:00 as lost.
- `gt02-spec5` (`wM:pZ`) was `blocked` on a `Bash(grep *.env*)` card when the PC went down. The card is probably gone; its grep never ran. Prompt it to carry on (rerun lost runs, no `.env` in any grep pattern or path, delete its scratch before the done line).
- `gt03-spec5` (`wM:p11`) and `gt03-std5` (`wM:p12`) were dispatched at 04:30 and were likely cut off. Read each pane: if it has a done line, read its full report as the hand-over says; if not, prompt it to rerun its lost runs and carry on to its done line.
- `pc-coord5`'s pane `wM:pW` is idle and done: close it (standing grant: idle, handed-over panes).

## New work: the Fable replay of guided-tour 01

`gt01-fable` (`wM:pY`, tab `wM:tB` "Lane E") is a trial replay on the Fable builder row (`builder [5]`, `trial`). It started at 03:25 EST from `e47b390` with [replay-gt01-fable.md](replay-gt01-fable.md), in `~/projects/neoApp-replay-gt01-fable` on branch `replay-gt01-fable`. It **never lands and never pushes to `master`**. Its pane showed `done` by 04:32; nobody has read its report.

1. Read its done line and report (session `21641989-8bf4-4985-bb00-ccba2131198b`). If it was cut off by the restart, prompt it to carry on.
2. When it is done, push its branch with `./wf push` from the worktree (that branch only; origin's `replay-gt01-fable` is at `e47b390`).
3. Dispatch its two reviews, spec and standards, on the **Gemini Hydrogen review rows**, as Opus's round-4 reviews of guided-tour 01 had. Model the briefs on Opus's round-4 review briefs for guided-tour 01 ([../briefs-2026-12-08/review-gt01-spec-4.md](../briefs-2026-12-08/review-gt01-spec-4.md) and [../briefs-2026-12-08/review-gt01-standards-4.md](../briefs-2026-12-08/review-gt01-standards-4.md); their `-findings.md` files are what Opus's round 4 got), changing only the build, branch and commit.
   - The user lifted the Gemini pause for **these two reviews only**: [../../permissions.md](../../permissions.md), the sub-bullet of 2026-12-09, 03:11 EST under "A Fable builder row". Every other job stays paused until 2026-12-13.
   - `./wf dispatch` refuses a paused row named with `--row` or `--model` (`docs/agents/models.md`, "When the user pauses"). Do not edit `assignment.json`. Check `./wf dispatch --help` for a bypass meant for this; if there is none, start each `agy` pane by hand with `herdr` the way dispatch would (same model, same reviewer settings file, a labeled pane in `wM:tB`), and write in your report exactly what you ran. If neither works without a permission prompt or a file you may not change, stop and write it under "Waits on the user".
4. When both reviews are in, write a short comparison in your report against Opus's landed build of guided-tour 01 (`b8743ff` on `master`): findings per round, blocking findings, time from start to done, fix rounds it would have needed, anything Fable did that Opus did not or the reverse. No fix rounds for the replay: one build, two reviews, then the comparison. Close the replay's panes when done; leave its worktree and branch.

## Changes to pc-coord5's brief

- Your state file is `docs/agents/handoffs/briefs-2026-12-09/pc-coord6-report.md`. Start it with one line pointing at `pc-coord5-report.md` for what came before; do not copy it.
- Briefs go in your own session's scratchpad (a `briefs/` folder in it), never under `.git/`. pc-coord5's are in `/tmp/claude-1000/s/277778657204/scratchpad/briefs/`, with its wait scripts `waitline2.sh` and `waitunblock.sh` beside them; copy what you need. Say in your report where yours are.
- **Waits:** match a done line with a colon or a space after the role word (pc-coord5's friction). A reviewer may finish without a done line: check `herdr agent list` for `idle` reviewers now and then.
- **Stop line:** guided-tour 03 had its fifth and last fix round. If a review of it has a blocking finding, do not send a sixth: write it in your report and stop that ticket for the chief of staff. Guided-tour 02 may have a fifth round.
- **Hand-over:** when your context nears its budget, write a hand-over table like pc-coord5's, push it, and stop. The chief of staff watches your report.
