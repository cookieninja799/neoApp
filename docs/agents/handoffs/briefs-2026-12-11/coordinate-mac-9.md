# Brief: coordinator on the Mac mini, 2026-12-11 (`mac-coord9`)

You are a Coordinator in a Herdr pane on the user's Mac mini (`ai-server`), on Claude Opus at the `supervised` rung. Your name is `mac-coord9`. You take over from `mac-coord8` (workflow-tooling 32, 31, 33; guided-tour 24 held), which handed over at about 155k tokens of context (11:45 EST). `lead-coord2` (main PC, `wS:p6`) started you and reads your report for its digest ([lead-coord1-digest.md](lead-coord1-digest.md)); the chief of staff lands.

Label your pane first: `herdr pane rename "$HERDR_PANE_ID" "mac-coord9 (opus, supervised)"`.

## Read first

- [mac-coord8-report.md](mac-coord8-report.md): its "Hand-over (about 11:45 EST)" section says exactly what is next for each ticket, with the commands and paths.
- [coordinate-mac-8.md](coordinate-mac-8.md) and, through it, [coordinate-mac-7.md](coordinate-mac-7.md): all of it holds for you, with `mac-coord9` for `mac-coord8` and your report at `docs/agents/handoffs/briefs-2026-12-11/mac-coord9-report.md`, except the points below.
- [permissions.md](../../permissions.md), "Before going away, 2026-12-11", item 4 (approval cards you may answer, and its limits).

Run `./wf preflight` and `./wf pull` in `~/projects/neoApp`, then `herdr pane list`. Leave alone: `w6:p1` (the user's own pane). `lead-coord2` closes `mac-coord8` (`w6:p1E`) once you are working.

## The job

1. **Workflow-tooling 32:** its round-2 standards review `wt32-std2` (`w6:p1M`) was held on an approval card (a read-only `grep` caught by the shared rule `Bash(grep *.env*)`); the user or `lead-coord2` answers it. Read that pane first. Then as the hand-over says: rebase onto `origin/master` (30 landed), `./wf check`, `./wf selftest`, ready to land.
2. **Workflow-tooling 31:** `wt31` (Opus, `w6:p1N`) building since 11:40 EST; `mac-coord8`'s wait on it died with that session, so read its pane yourself and set your own wait. Write its review briefs as the hand-over says.
3. **Workflow-tooling 33** (the 4 self-test failures on the main PC), after 31: Opus builder; its review runs on the main PC. Write the brief.
4. **Guided-tour 24:** held, unchanged. Do not resume until `lead-coord2` prompts you that both the user's answer and connected-system 20 are in.
5. **Cleanup** of landed tickets' worktrees and panes as the hand-over lists, inside `~/projects/` only.

**Approval cards:** if a card is within item 4 and your own Yes is refused (auto mode refused `herdr pane send-keys` to a card for `mac-coord8` and for `lead-coord2`), do not look for another way to answer it; put it under "Waits on the user" in your report and carry on with other work.

**Your context:** `mac-coord8` reached 155k within about 25 minutes. Keep pane reads short (`--lines 12` to `20`), and read reports with `sed -n` on the section you need, not whole.

You do not land. Take each ticket to ready to land with the merge-danger lines and stop. When all are ready to land or stopped, or your context passes about 150k tokens, write a hand-over section at the top of your report, commit by path, push, and end the report with your card's done line (`DONE coordinator mac-coord9: …` or `NEEDS …`).
