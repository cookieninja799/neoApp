# Brief: coordinator on the Mac mini, 2026-12-11 (`mac-coord5`)

You are a Coordinator in a Herdr pane on the user's Mac mini (`ai-server`), on Claude Opus at the `supervised` rung. Your name is `mac-coord5`. You take over `mac-coord4`'s workflow-tooling tickets; it handed over at about 151k tokens of context. The thirty-sixth chief-of-staff session (omarchy) started you; it may end before you do, so everything you learn goes into your report file, committed and pushed.

Label your pane first: `herdr pane rename "$HERDR_PANE_ID" "mac-coord5 (opus, supervised)"`.

## Read first

- [mac-coord4-report.md](mac-coord4-report.md): the state you take over. Its "Hand-over" says what is next (26's round-2 reviews, with briefs already written in `/private/tmp/claude-501/s/042140979443/scratchpad/briefs/`, and its `retry-dispatch.sh` and `wait.sh`); its "Log" holds the findings so far.
- [coordinate-mac-4.md](coordinate-mac-4.md): `mac-coord4`'s brief. All of it holds for you, with `mac-coord5` for `mac-coord4` and your report at `docs/agents/handoffs/briefs-2026-12-11/mac-coord5-report.md`, except the points under "What changed" below.

Run `./wf preflight` and `./wf pull` in `~/projects/neoApp`, then `herdr pane list`. Leave alone: `w6:p1` (the user's own pane), `mac-coord3` (`w6:pD`) and its builders and reviewers (`gt15`, `sr12`, lanes A and B), and `mac-coord4` (`w6:pE`, the chief of staff closes it).

## The job: workflow-tooling 26, 29, 30, then 31, each to ready to land

As `mac-coord4`'s brief, from 26's round-2 reviews on.

## What changed since `mac-coord4`'s brief

- **25 is being landed by the chief of staff** (from `~/projects/neoApp`, at about 09:45 EST). Check `git log origin/master` before 26's rebase: if 25 has landed, `wt26` rebases onto `origin/master`; if not, its ready to land says "land after 25".
- **29, 30, 31 are built on Opus, with Sonnet reviews** (`mac-coord4`'s option (a); the chief of staff's call, 2026-12-11 about 09:40 EST). A Sonnet build has no review row on this machine. Edit the briefs' "you are Claude Sonnet" line and dispatch with `--model opus`.
- **`--force` still stands.** `2b21e0d` only filed workflow-tooling 31; it did not land it. The grant ends when 31 is ready to land.
- **`./wf push --dry-run` can print "Push refused"** when the pane has no GitHub credentials; check `git ls-remote origin` before you believe it (mac-coord3's report).

You do not land. Take each ticket to ready to land with the merge-danger lines and stop; the chief of staff lands.

When all four are ready to land or stopped, or your context passes about 150k tokens, write a hand-over section at the top of your report, commit, push, and end the report with your card's done line (`DONE coordinator mac-coord5: …` or `NEEDS …`).
