# pc-coord3 report, 2026-12-07

Nothing lands without the user's yes.

| Ticket | Built at | Reviews | State |
|---|---|---|---|
| 17 | `e16c414` (fix round 2, rebased) | spec re-review (round 1) had 1 blocking; round 2 not reviewed | **not ready**: round 2 shots failed (murky hazardous rock; "Today" ruler shots not at Today). Round 3 sent to `cs17` |
| 15 | building | none yet | `cs15` (Opus), Lane B, started 18:04 |
| 16 | building | none yet | `cs16` (Opus), Lane C, started 18:04 |

## Waits on the user
- Nothing yet (no approval card seen by `date` Mon Dec 7, evening; last checked at round 3's dispatch).

## Decided without the user
- 15 and 16 on the Opus builder row, as each ticket says (the user's pick).
- 17 round 3's bar for the rock: median luminance at least 60 of 255 and 3 whole craters countable (the user asked for craters visible; the numbers are mine).
- Reviews of 17's fix commits wait until its shots pass.

## Friction
- The briefs' "Today stop (40 million km)" is wrong: Today is the camera fit to the farthest NEO (`track.ts`), about 143M km (far, desktop) to 9.5M km (close, desktop).
- The builder's done report claimed shots at the real Today stop; its `rc.mjs` pressed ArrowLeft after clicking Today.
- agy shows idle while its browser check runs, so `herdr agent wait` returns early; waiting on a commit plus a clean tree works.

## Models that ran
- Coordinator: claude sonnet. Builders: agy `gemini-4-neon-medium` (17), claude `opus` (15, 16). Checks of panes and shots: haiku and sonnet subagents.
