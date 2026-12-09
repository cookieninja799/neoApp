# Brief: coordinator on the main PC, 2026-12-09 (`pc-coord7`)

You are a Coordinator in a Herdr pane on the user's main PC, on Claude Opus at the `supervised` rung. Your name is `pc-coord7`. You succeed `pc-coord6`, which stopped at its context budget at 11:13 EST. The twenty-ninth chief-of-staff session (omarchy) started you at about 11:30 EST and is ending; the next chief of staff lands from your report.

Label your pane first: `herdr pane rename "$HERDR_PANE_ID" "pc-coord7 (opus, supervised)"`.

**Claude's weekly limit stood at 96% at about 10:55 EST (resets 2026-12-10 12:00).** The user chose to spend the rest as briefed. Keep reads small, read long reports with grep or a small subagent, and push your report after every change so a stop loses nothing.

## Read first

1. [coordinate-pc-6.md](coordinate-pc-6.md) and the briefs it points at: "Read first", "Keep your context small", "The job", "Constraints", "Your state file" and "Ready to land" are yours too, with the changes below.
2. [pc-coord6-report.md](pc-coord6-report.md): its "Hand-over (11:13 EST)" table and the guided-tour 02 row.

Run `./wf preflight` and `./wf pull` in `~/projects/neoApp`, then `herdr agent list`.

## Since pc-coord6's hand-over (the chief of staff)

- **Guided-tour 03 landed** at `c941f2a` (records `ea8d5b7`), on the user's "Land + follow-up ticket": round 5's blocking standards finding (unguarded wiring) went to [guided-tour 15](../../../plans/guided-tour/issues/15-ticket-03-test-net-and-ipad-skip.md). Its worktree, branches and panes are gone. Nothing of 03 is yours.
- `wM:pW` and `wM:p13` (pc-coord5 and 6) are closed. The Fable replay is finished; nothing of it is yours.
- **Gemini is un-paused** (11:12 EST): any review you start goes to its Hydrogen row with plain `./wf dispatch`.

## The job: guided-tour 02 to ready to land, and nothing more

1. Wait for `gt02-spec5` (`wM:pZ`, Sonnet) to finish. Its done line is `DONE spec-review gt02-rereview5:` (a colon may follow the role word; a reviewer may also go `idle` with no done line). pc-coord6's wait script: `/tmp/claude-1000/s/135321414808/scratchpad/waitline3.sh gt02-spec5`. Read its full report (session `dccbe80c-008a-4a84-a035-a36472e997e6`) with a small subagent or grep, then close the pane.
2. The standards re-review is in already: 0 blocking, 4 nits (pc-coord5's report).
3. **Zero blocking from both:** the builder `gt02` (`wM:p8`) runs `./wf pull` in its worktree. Master now holds 03, so the rebase is real; 02 and 03 share no code file, but if a conflict needs a judgment, stop and write it in your report. Then `./wf check`, and the 02 runtime check (`docs/plans/guided-tour/runtime-checks/2026-12-08-ticket-02/check.mjs`) once on the rebased code, because the reviews saw 02 without 03. Check that "(confirmed by the user, 2026-12-09: yes to both)" is on the ticket. Then write **ready to land** in your report with the commit, both done lines, the merge-danger lines and the 4 nits under "To file". Push the report.
4. **A blocking finding:** send fix round 5 to `gt02` from both reports (round 6 is the stop line), re-review on the Hydrogen rows, and loop.
5. **You do not land.** Asked whether you might land 02 yourself, the user said "No, ready to land only" (2026-12-09, about 11:27 EST). After ready to land, also run 03's runtime check (`runtime-checks/2026-12-08-ticket-03/check.mjs`) against the rebased 02 worktree, so the next chief of staff has the 02-with-03 evidence, and write the result. Start no dev server for the user.
6. When done, write a hand-over table, push it, and stop.

Your state file: `docs/agents/handoffs/briefs-2026-12-09/pc-coord7-report.md`, one line pointing at `pc-coord6-report.md` for what came before.
