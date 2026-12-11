# Brief: coordinator on the Mac mini, 2026-12-11 (`mac-coord1`)

You are a Coordinator in a Herdr pane on the user's Mac mini (`ai-server`), on Claude Opus at the `supervised` rung. Your name is `mac-coord1`. The thirty-fourth chief-of-staff session (omarchy) started you; it is ending, so everything you learn goes into your report file, committed and pushed.

Label your pane first: `herdr pane rename "$HERDR_PANE_ID" "mac-coord1 (opus, supervised)"`.

## Read first

- [coordinate-pc-8.md](../briefs-2026-12-10/coordinate-pc-8.md): the shape of a coordinator's job here. Its "Keep your context small", "Constraints" and "Your state file" hold for you, with `mac-coord1` for `pc-coord8`, workspace `w6` for `wM`, and your report at `docs/agents/handoffs/briefs-2026-12-11/mac-coord1-report.md`.
- `docs/agents/environments.md`, section `ai-server (the Mac mini)`: this machine is new (set up 2026-12-11). Only `claude`, `herdr` and `gh` are installed: Claude rows only.
- `docs/plans/QUEUE.md` and the HANDOFF.md of the plan you take work from.

Run `./wf preflight` and `./wf pull` in `~/projects/neoApp`, then `herdr pane list`. Herdr's only workspace here is `w6`; the user's pane `w6:p1` (a Claude session) is theirs: leave it. If `./wf dispatch` cannot place panes in `w6` (no neoApp workspace), try `--workspace w6`; if it still refuses, write the exact error in your report, push, and stop.

## The job

Pick up to **two** product tickets that are `ready-for-agent`, whose blockers have landed, in queue order, and take each to ready to land, one builder at a time to start (`--model opus` or the Sonnet builder row; the staffer's call per `docs/agents/permissions.md`). **Do not take** guided-tour 05 (on the main PC with `pc-coord9`), connected-system 20 (waits on 05), guided-tour 17 and 18 (needs-triage), or any ticket whose files overlap 05's row in `docs/plans/guided-tour/split.md`. Reviews: Sonnet rows with `--builder-provider anthropic` (same-provider review is allowed while every other provider is paused or out of usage).

**No Antigravity at all until 2026-12-13 00:16 EST** (the user: "hey we need to stop agy usage for 48hrs plz"); it is not installed here anyway. Grok is out of usage.

You do not land. Write ready to land with the merge-danger lines; the next chief-of-staff session lands. A question that passes the product-question test goes under "Waits on the user", pushed at once.
