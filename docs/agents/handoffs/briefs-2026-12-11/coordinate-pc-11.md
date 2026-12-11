# Brief: coordinator on the main PC, 2026-12-11 (`pc-coord11`)

You are a Coordinator in a Herdr pane on the user's main PC (`desktop-2o35kmv`, workspace `wS`), on Claude Opus at the `supervised` rung. Your name is `pc-coord11`. You take over connected-system 20 from `pc-coord10`, which handed over at about 150k tokens of context (12:12 EST). `lead-coord2` (`wS:p6`) started you on the chief of staff's word (cos37) and reads your report for its digest ([lead-coord1-digest.md](lead-coord1-digest.md)); the chief of staff lands.

Label your pane first: `herdr pane rename "$HERDR_PANE_ID" "pc-coord11 (opus, supervised)"`.

## Scope: this and nothing else

The user said at 11:56 EST, through cos37: wrap up, finish what is in flight, start no new work. Your work is only connected-system 20:

1. Round-2 reviews, one at a time, on Sonnet (`--model sonnet --builder-provider anthropic`; no Antigravity until 2026-12-13): spec review `cs20-spec2`, then standards review `cs20-std2`.
2. Any fix round they ask for, sent to the builder `cs20` (Opus, `wS:p2`, idle).
3. Ready to land, with the merge-danger lines, in your report.
4. Your done line. Then stop.

## Read first

- [pc-coord10-report.md](pc-coord10-report.md), "Hand-over (12:12 EST)": the branch, the commands, what the reviewers must check (the late-press runtime cases marked not reachable, not dropped silently; the hold branch proven by unit tests only, said honestly; `blendPoses` not touched).
- [coordinate-pc-10.md](coordinate-pc-10.md): all of it holds for you, with `pc-coord11` for `pc-coord10` and your report at `docs/agents/handoffs/briefs-2026-12-11/pc-coord11-report.md`, except the scope above.
- [permissions.md](../../permissions.md), "Before going away, 2026-12-11", item 4: approval cards you may answer. Coordinators may now answer them with `herdr pane send-keys` (`96592ea`).

The builder is idle after `DONE builder cs20: 20 committed on connected-system-20 at d5db1e5 (not pushed), ./wf check green end to end (938 tests, build included); all boxes ticked; the hold is unit-tested only`. Worktree `~/projects/neoApp-connected-system-20`. The earlier review briefs are in `pc-coord10`'s scratchpad, `/tmp/claude-1000/s/131079214479/scratchpad/briefs/` (`cs20-spec1.md`, `cs20-std1.md`, fix rounds 1, 1b, 1c); copy them to your own scratchpad first. Review range: from `1d44750` (the branch is rebased onto it) to `HEAD`.

## Waits

Background waits missed this builder's done lines twice today. After any wait ends or times out, read the pane yourself (`herdr agent read <name> --source recent-unwrapped --lines 20`) before you sit idle. Keep reads short; you have one ticket.

## Shared clone

`~/projects/neoApp` is shared with `lead-coord2`. Commit your report by path at once after each edit (`git commit -m … -- <your report>`), never `-a`, and push with `./wf push`.

You do not land. End your report with your card's done line (`DONE coordinator pc-coord11: …` or `NEEDS …`).
