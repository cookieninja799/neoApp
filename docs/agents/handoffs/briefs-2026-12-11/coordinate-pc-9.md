# Brief: coordinator on the main PC, 2026-12-11 (`pc-coord9`)

You are a Coordinator in a Herdr pane on the user's main PC, on Claude Opus at the `supervised` rung. Your name is `pc-coord9`. The thirty-fourth chief-of-staff session (omarchy) started you. It may end before you do: everything you learn goes into your report file, committed and pushed.

Label your pane first: `herdr pane rename "$HERDR_PANE_ID" "pc-coord9 (opus, supervised)"`.

## Read first

- [coordinate-pc-8.md](../briefs-2026-12-10/coordinate-pc-8.md): your predecessor's brief. Its steps 3 to 5, "Keep your context small", "Constraints" and "Your state file" hold for you word for word, with `pc-coord9` for `pc-coord8` and your report at `docs/agents/handoffs/briefs-2026-12-11/pc-coord9-report.md`.
- [pc-coord8-report.md](../briefs-2026-12-10/pc-coord8-report.md): where both tickets stand, and "05's review material". Its 20:20 cap on review rounds is lifted (the user's words of 2026-12-10 said to pick it all back up this session); use the normal loop of the predecessor's brief.
- The cards and docs its "Read first" lists, as a step needs them.

Run `./wf preflight` and `./wf pull` in `~/projects/neoApp`, then `herdr pane list`. On 2026-12-11 the chief of staff saw in `wM`: `wM:p19` (`pc-coord8`, idle, full: close it), `wM:p1A` (`gt04`, idle), `wM:p1C` (`gt05`, idle). `master` at `738c78b`.

## The job

1. **Guided-tour 04, to ready to land.** Both round-2 reviews are 0 blocking. Send `gt04` the predecessor's step 5 (`./wf dispatch --resume gt04 builder <brief> --model opus`): rebase `guided-tour-04` onto `origin/master`, `./wf check`, runtime check `--label run4`, and add a unit test for `RING_LABEL_ANGLES_DEG` (`RulerLayer.tsx:87`, std2's note). Then write **ready to land** with the commit, both round-2 done lines, the merge-danger lines, and the three things for the user to look at (fx-close-2 "+1 nearby"; 1 of 3 ring labels on the phone's far day and the close day; the paler glow). Push the report and send nothing more to `gt04`.
2. **Guided-tour 05, reviews.** Start by having a subagent read the end of `gt05`'s pane (`wM:p1C`) for what its runtime check did not hold. Then the predecessor's step 3 for 05, with the material under "05's review material", **but on Sonnet, not Hydrogen**: `--model sonnet --builder-provider anthropic` for both reviews. Then steps 4 and 5 as written. Before 05's ready to land, if 04 has landed by then, 05 rebases onto it.

**No Antigravity at all until 2026-12-13 00:16 EST.** The user, 2026-12-11: "hey we need to stop agy usage for 48hrs plz". Every `agy` row carries `pausedUntil`; no `agy` dispatch, no Hydrogen or Neon model, for reviews or builds. Same-provider Sonnet review of an Opus build is allowed by the row's `sameProviderWhenOthersPaused` (grok is out of usage too). If dispatch refuses it anyway, write the exact error in your report, push, and stop that step; no `--force`, no `--balance-ok`.

Do not start connected-system 20 or any other ticket. Start no dev server for the user. You do not land.
