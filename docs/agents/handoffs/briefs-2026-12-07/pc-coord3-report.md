# pc-coord3 report, 2026-12-07

Nothing lands without the user's yes.

| Ticket | Built at | Reviews | State |
|---|---|---|---|
| 17 | `e16c414` (fix round 2, rebased) | spec re-review (round 1) had 1 blocking; fix rounds not reviewed | **not ready**: round 2 shots failed. Round 3 with `cs17` |
| 15 | `a6d3fbd` | spec passes, standards passes (Hydrogen) | **not ready yet**: baseline seen (3 test files, 12 tests fail on `master`); `cs15` is rebasing and checking the return from a NEO view; my look at the shots is running |
| 16 | building | none yet | `cs16` (Opus), Lane C |

## Waits on the user
- Ticket 15 does not cover it: the light ruler's ring and label are drawn across Earth on the desktop opening frame (spec review, non-blocking; `RulerLayer.tsx`). The ticket's words were "nothing drawn across it". No ticket yet.

## Decided without the user
- 15 and 16 on the Opus builder row, as each ticket says (the user's pick).
- 17 round 3's bar for the rock: median luminance at least 60 of 255 and 3 whole craters countable (the user asked for craters visible; the numbers are mine).
- Reviews of 17's fix commits wait until its shots pass.
- 15: sent the builder to check the one path the spec review said was not exercised.

## Friction
- The briefs' "Today stop (40 million km)" is wrong: Today is the camera fit to the farthest NEO (`track.ts`), about 143M km (far, desktop) to 9.5M km (close, desktop).
- 17's builder claimed shots at the real Today stop; its `rc.mjs` pressed ArrowLeft after clicking Today.
- agy shows idle while its browser check runs, so `herdr agent wait` returns early; waiting on a commit plus a clean tree works.
- `--lane B` renamed and reused the tab where `cs17` (no lane) sat; I moved `cs17` to its own "Lane A" tab. `herdr pane move --new-tab` takes `--label`, not the `--tab-label` its help lists.

## Models that ran
- Coordinator: claude sonnet. Builders: agy `gemini-4-neon-medium` (17), claude `opus` (15, 16). Reviews: agy `gemini-4-hydrogen-medium` (15). Checks of panes and shots: haiku and sonnet subagents.
