# Brief: coordinator on the Mac mini, 2026-12-11 (`mac-coord3`)

You are a Coordinator in a Herdr pane on the user's Mac mini (`ai-server`), on Claude Opus at the `supervised` rung. Your name is `mac-coord3`. You take over `mac-coord1`'s two tickets; it handed over at about 154k tokens of context. The thirty-fifth chief-of-staff session (omarchy) started you; it may end before you do, so everything you learn goes into your report file, committed and pushed.

Label your pane first: `herdr pane rename "$HERDR_PANE_ID" "mac-coord3 (opus, supervised)"`.

## Read first

- [mac-coord1-report.md](mac-coord1-report.md): the state you take over. Its "Hand-over" section says what is next for each ticket; its "Tickets" table holds the done lines so far. Its briefs and review reports are in `/private/tmp/claude-501/s/692348363442/scratchpad/` on this machine (`briefs/`, `reviews/`); read the ones you need, write new ones in your own scratchpad.
- [coordinate-mac-1.md](coordinate-mac-1.md): `mac-coord1`'s brief. It holds for you, with `mac-coord3` for `mac-coord1`, except "The job" (below) and the points under "What changed".
- [coordinate-pc-8.md](../briefs-2026-12-10/coordinate-pc-8.md): its "Keep your context small", "Constraints" and "Your state file", with `mac-coord3` for `pc-coord8`, workspace `w6` for `wM`, and your report at `docs/agents/handoffs/briefs-2026-12-11/mac-coord3-report.md`.
- `docs/agents/environments.md`, section `ai-server`, and `docs/agents/permissions.md`.

Run `./wf preflight` and `./wf pull` in `~/projects/neoApp`, then `herdr pane list`. Leave alone: `w6:p1` (the user's own pane), `mac-coord4` and its builders and reviewers (workflow-tooling 25, 26, 29, 30, 31; lane C and any pane labeled `wt…`).

## The job: guided-tour 15 and scene-rebuild 12, each to ready to land

1. **Guided-tour 15** (`gt15`, builder pane `w6:p6`, worktree `~/projects/neoApp-guided-tour-15`): both reviews have 0 blocking; it was sent its final step (trim clutter, rebase onto `origin/master`, `./wf check`, ticket 03's runtime check). Read its done line (`herdr agent read gt15 --source recent-unwrapped --lines 60`). If green, write ready to land for `guided-tour-15` at that commit with both review done lines and the merge danger (no one-way door; blast radius one screen, the Scene's control line; two-way, `git revert`).
2. **Scene-rebuild 12** (`sr12`, builder pane `w6:p5`, worktree `~/projects/neoApp-scene-rebuild-12`): fix round 1 at `041ed9e`. Next: a spec re-review of N1, N3, N4 and N6 and the first standards review, both on `041ed9e`, one at a time; then fix rounds as needed; at zero blocking, the builder rebases onto `origin/master`, reruns `./wf check` and the runtime check, and you write ready to land.

Reviews: Sonnet rows with `--builder-provider anthropic` (same-provider review is allowed while every other provider is paused or out of usage); never the builder's model. Copy dispatch's "same-provider review: …" line into your report.

## What changed since `mac-coord1`'s brief

- **`--force` on dispatch, on this machine only.** The user, 2026-12-11 about 03:45 EST: "let gt5 land and continue the mac tickets" (read in `permissions.md` as yes to `--force` on `./wf dispatch` on ai-server until the capacity check reads macOS memory correctly, workflow-tooling 31). Dispatch reviews as panes with `--force` when the refusal is memory; on a load refusal, wait and retry. The grant ends when 31 lands.
- **Sonnet builds well-specified smaller tickets.** The user: "we can use sonnet for well spec ed smaller tickets". A fix round stays with its builder.
- **Plain pushes work.** `gh auth setup-git` was run on the Mac on 2026-12-11; `./wf push` needs no credential workaround.
- **No Antigravity until 2026-12-13 00:16 EST** (the user: "hey we need to stop agy usage for 48hrs plz"); not installed here anyway.

You do not land. Take each ticket to ready to land with the merge-danger lines and stop; the chief of staff lands. A question that passes the product-question test goes under "Waits on the user", pushed at once, and that ticket stops there.

When both are ready to land or stopped, or your context passes about 150k tokens, write a hand-over section at the top of your report, commit, push, and end the report with your card's done line (`DONE coordinator mac-coord3: …` or `NEEDS …`).
