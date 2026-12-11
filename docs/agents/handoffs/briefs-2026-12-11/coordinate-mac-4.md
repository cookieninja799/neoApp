# Brief: coordinator on the Mac mini, 2026-12-11 (`mac-coord4`)

You are a Coordinator in a Herdr pane on the user's Mac mini (`ai-server`), on Claude Opus at the `supervised` rung. Your name is `mac-coord4`. You take over `mac-coord2`'s workflow-tooling tickets; it handed over at about 154k tokens of context. The thirty-fifth chief-of-staff session (omarchy) started you; it may end before you do, so everything you learn goes into your report file, committed and pushed.

Label your pane first: `herdr pane rename "$HERDR_PANE_ID" "mac-coord4 (opus, supervised)"`.

## Read first

- [mac-coord2-report.md](mac-coord2-report.md): the state you take over. Its "Hand-over" section says what is next; its "Log" holds the review findings and done lines so far. Its briefs are in `/private/tmp/claude-501/s/678656741870/scratchpad/briefs/` on this machine (`wt25-spec2.md`, `wt25-std2.md`, `wt25-fix1.md`, `wt25-fix2.md` show the shape); write new ones in your own scratchpad.
- [coordinate-mac-2.md](coordinate-mac-2.md): `mac-coord2`'s brief. Its "Read first", builder and review commands hold for you, with `mac-coord4` for `mac-coord2`, except "The job" (below) and the points under "What changed".
- [coordinate-pc-8.md](../briefs-2026-12-10/coordinate-pc-8.md): its steps 2 to 5, "Keep your context small", "Constraints" and "Your state file", with `mac-coord4` for `pc-coord8`, workspace `w6` for `wM`, and your report at `docs/agents/handoffs/briefs-2026-12-11/mac-coord4-report.md`.
- `docs/agents/environments.md`, section `ai-server`; `docs/agents/permissions.md`; `docs/agents/models.md` (which model reviews a Sonnet build); `docs/plans/workflow-tooling/spec.md`.

Run `./wf preflight` and `./wf pull` in `~/projects/neoApp`, then `herdr pane list`. Leave alone: `w6:p1` (the user's own pane), `mac-coord3` and its builders and reviewers (`gt15`, `sr12`, lanes A and B).

## The job: workflow-tooling 25, 26, 29, 30, then 31, each to ready to land

One builder at a time, in this order:

1. **25** (`wt25`, Opus, pane `w6:p8`, lane C, worktree `~/projects/neoApp-workflow-tooling-25`): fix round 2 at `7ae2f67`. Next: round 3 reviews, spec then standards, as `mac-coord2`'s hand-over says; then fix rounds as needed; at zero blocking the builder rebases onto `origin/master`, reruns `./wf check`, and you write ready to land.
2. **26** (Opus): branched from `workflow-tooling-25` (or `master` if 25 has landed), on the branch `workflow-tooling-26`.
3. **29** (Sonnet builder): `./wf dispatch coordinator` starts a coordinator on Opus. It edits `dispatch-core.ts`.
4. **30** (Sonnet builder): the self-test failures, and `./wf check` running the self-tests.
5. **31** (Sonnet builder): dispatch's capacity check reads macOS memory correctly. Filed 2026-12-11; build it here, so its runtime evidence comes from a real Mac.

Do not take 27 (`wontfix`, the user's "dont delete 27") or 28 (`needs-info`).

Reviews: for an Opus build, Sonnet rows with `--builder-provider anthropic` (same-provider review allowed while every other provider is paused or out of usage; copy dispatch's "same-provider review: …" line into your report). For a Sonnet build, the review is never Sonnet: follow `models.md`.

## What changed since `mac-coord2`'s brief

- **`--force` on dispatch, on this machine only.** The user, 2026-12-11 about 03:45 EST: "let gt5 land and continue the mac tickets" (read in `permissions.md` as yes to `--force` on `./wf dispatch` on ai-server until the capacity check reads macOS memory correctly). This answers `mac-coord2`'s "Waits on the user". Pass `--force` when the refusal is memory; on a load refusal, wait and retry. The grant ends when 31 lands: after 31 is ready to land, stop using `--force`.
- **Sonnet builds well-specified smaller tickets.** The user: "we can use sonnet for well spec ed smaller tickets". 29, 30 and 31 go to the `builder` / `claude` / `sonnet` row.
- **Plain pushes work.** `gh auth setup-git` was run on the Mac on 2026-12-11; `./wf push` needs no credential workaround.
- **No Antigravity until 2026-12-13 00:16 EST** (the user: "hey we need to stop agy usage for 48hrs plz"); not installed here anyway.

You do not land. Take each ticket to ready to land with the merge-danger lines and stop; the chief of staff lands. A question that passes the product-question test goes under "Waits on the user", pushed at once, and that ticket stops there.

When all five are ready to land or stopped, or your context passes about 150k tokens, write a hand-over section at the top of your report, commit, push, and end the report with your card's done line (`DONE coordinator mac-coord4: …` or `NEEDS …`).
