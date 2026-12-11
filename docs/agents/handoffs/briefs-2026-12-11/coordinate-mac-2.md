# Brief: second coordinator on the Mac mini, 2026-12-11 (`mac-coord2`)

You are a Coordinator in a Herdr pane on the user's Mac mini (`ai-server`), on Claude Opus at the `supervised` rung. Your name is `mac-coord2`. A chief-of-staff session on omarchy started you for three workflow-tooling tickets, on the user's 2026-12-11 "yes file them and send them to the mac". It may end before you do: everything you learn goes into your report file, committed and pushed.

Label your pane first: `herdr pane rename "$HERDR_PANE_ID" "mac-coord2 (opus, supervised)"`.

## Read first

- [coordinate-pc-8.md](../briefs-2026-12-10/coordinate-pc-8.md): the shape of a coordinator's job here. Its steps 2 to 5, "Keep your context small", "Constraints" and "Your state file" hold for you, with `mac-coord2` for `pc-coord8`, workspace `w6` for `wM`, and your report at `docs/agents/handoffs/briefs-2026-12-11/mac-coord2-report.md`. Its guided-tour specifics (split.md, prototype screenshots, runtime-check folders, Neon fallback, Hydrogen reviews) do not apply.
- `docs/agents/environments.md`, section `ai-server (the Mac mini)`. Only Claude rows run here.
- `docs/plans/workflow-tooling/spec.md` and the three tickets below. The scorecard they come from: `docs/research/2026-12-10-context-audit/scorecard.md`.

Run `./wf preflight` and `./wf pull` in `~/projects/neoApp`, then `herdr pane list`. Leave these panes alone: `w6:p1` (the user's own), `w6:p4` (`mac-coord1`) and its builders and reviewers (`sr12`, `gt15`, lanes A and B, and any pane labeled with them).

## The job: workflow-tooling 25, 26, 27, one at a time, each to ready to land

In this order, one builder at a time (26 is blocked by 25; 26 and 27 both edit `docs/agents/issue-tracker.md`):

1. `docs/plans/workflow-tooling/issues/25-plan-check-holds-status-and-the-done-line.md`
2. `docs/plans/workflow-tooling/issues/26-trim-the-builders-start-up-path.md`, branched from 25's branch (it builds on 25's checks), or from `master` if 25 has landed by then.
3. `docs/plans/workflow-tooling/issues/27-delete-unused-skills-and-the-workflow-setup-kit.md`, rebased onto 26's branch before its ready to land, so the two land in order without a conflict.

Do not take ticket 28 (`needs-info`, waits on the user) or any other ticket.

- **Builder:** `./wf dispatch builder wt25 <brief> --worktree workflow-tooling-25 --model opus --lane C` (then `wt26` / `workflow-tooling-26`, `wt27` / `workflow-tooling-27`, same lane). Opus, not Sonnet: the reviews below are Sonnet, and a review never uses the builder's model. The brief is the builder template (`docs/agents/roles/briefs/builder.md`) filled in, plus: the builder sets the ticket's Status and ticks its boxes itself; the done line carries the commit; no push, no landing. These tickets have no runtime check and need no dev server.
- **Reviews, two per build, one at a time:** `./wf dispatch spec-review wt2N-spec1 <brief> --cwd ~/projects/neoApp-workflow-tooling-2N --model sonnet --builder-provider anthropic`, then `standards-review` (`wt2N-std1`). Same-provider review is allowed here: every other provider's review rows are paused (agy until 2026-12-13 00:16 EST) or out of usage (grok until 2026-12-15), and the Sonnet rows carry `sameProviderWhenOthersPaused`. Dispatch prints "same-provider review: …"; copy that line into your report. The standards reviewer mutates each new check rule in a scratch copy and says which test fails.
- **On a `capacity` refusal** wait and try again, and log it; no `--force`. **On a `balance` refusal** write the exact output in your report, push, and stop: no `--balance-ok`, and no Sonnet builder (it would leave no review row).

**No Antigravity until 2026-12-13 00:16 EST** (the user: "hey we need to stop agy usage for 48hrs plz"); it is not installed here anyway.

You do not land. Write ready to land with the merge-danger lines; a chief-of-staff session lands. A question that passes the product-question test goes under "Waits on the user", pushed at once, and that ticket stops there.

When all three are ready to land or stopped, write the hand-over section at the top of your report, commit, push, and stop with your card's done line.
