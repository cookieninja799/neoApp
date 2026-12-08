# pc-coord3 report, 2026-12-07

## HAND-OVER (20:12 EST): context about 159k, this coordinator stops here

Everything below this section is history.

- 15 landed (`afc4807`), 16 landed (`0d24151`). Their panes, worktrees and branches are removed.
- 17 paused by the user at `35c58a2`: pane `cs17` (`wK:p2M`), worktree `../neoApp-connected-system-17` and branch kept; no reviews started; not rebased on 15 and 16. What is left is in the 19:55 table below.
- **19 is next and not started.** `spec.md` shows it `ready-for-agent`, blocked only by 16. Start its builder on the agy Neon row in its own lane, after `./wf pull` and `./wf balance`. Its ticket and Comments were not read here: check them, and whether the user's HUD direction (`docs/agents/wiki/hud-at-the-right-moment-2026-12-07.md`) or the HUD prototype changes it, since 19 is about controls showing only where they apply.
- Not mine, left alone: `cs21`, the HUD prototype, and the preview and prototype worktrees.

Nothing lands without the user's yes. **15 is ready to land. 16 and 17 are not yet.**

## State (19:55 EST; newer than everything below, including the headline)

The user at 19:31 EST, relayed by the chief of staff: "yes start the hud prototype, land 15, pause 17".

Staffing (chief of staff, fifteenth session; `docs/agents/permissions.md`): builds are split evenly between Opus and Neon, which replaces the brief's "Opus for larger tickets". **The next two builder starts on this machine go to the agy Neon row.** Running builders are not swapped.

| Ticket | State |
|---|---|
| 15 | **Landed** at `afc4807`, recorded (`66fef1d`). Pane closed. **For the chief:** the worktree `../neoApp-connected-system-15` and branch stay until you say your dev server on 3015 is stopped. |
| 16 | **Ready to land** (20:06 EST) at `d40f046`, rebased on 15; not landed (no yes covers it). Reviews of the build and of the fix commits pass; 6 test files, 40 of 69 tests, fail on `master`; builder reports `./wf check` green, 490 tests; shots looked at. For the user: see "16, to see before a yes" below. Pane `cs16` stays open. |
| 17 | **Paused** at `35c58a2`, tree clean, pane `cs17` (`wK:p2M`) idle, no reviews started. Round 5 shots, opened: all four hazardous shots reach 3 craters and luminance 83 to 99; rims are beaded and ragged in places, and its README overstates that. Not done: spec and standards reviews (Claude rows), baseline (pulseProfile, rockGeometry, sceneLights), rebase onto 15. |

### 16, to see before a yes
- On a phone the ruler controls and the Distances control are folded under "More" (the ticket's table says they stay on screen), and the phone has no slider.
- Desktop NEO view: the left column hides most of the Earth marker (`NeoViewLayer.tsx`, not fixed).
- "What is drawn here" open: its text shows, the caption under it is clipped by the buttons, and the way to close it is the highlighted toggle (no "Close" word).
- Far day, desktop opening: two ring labels are drawn into each other across Earth (`RulerLayer.tsx`, no ticket).
- The phone HUD is within budget (206 px).
- Edits outside its files: `NeoViewHud.tsx` and the title card's width in `SceneLoader.tsx`; the review judged both justified.

## State (19:16 EST by `date`, superseded)

| Ticket | Branch tip | State |
|---|---|---|
| 15 | `ffaf5cd` | **Ready to land.** Both reviews and the review of `ffaf5cd` pass (`review-cs15-fix-findings.md`). `track.test.ts` seen failing on `master` (14 of 38); builder reports `./wf check` green, 459 tests. Newer `master` commits touch only handoff files. Shots looked at. |
| 16 | `b7d5d8f` | Fix round 1 sent (`fix-cs16-1.md`), with the rebase. Next: review the fix commit, check its shots. |
| 17 | `ae04b86` | Round 3 shots: brightness (72 to 86) and warmth pass, the four Today shots pass, **craters fail** (at most 1 countable). Fix round 4 sent (`fix-cs17-4.md`). Next: shots, Claude reviews, baseline, rebase. |

Also seen in 17's round 3 phone shots: the legend panel covers the stop buttons, including Today (look again once 16 is in the same tree).

## HAND-OVER (18:42 EST by `date`): context past 150k, a fresh coordinator takes over

No agent is stuck and no approval card was seen. My background waits end with this session; the panes keep running. All panes are in workspace `wK`.

| Ticket | Branch tip | State | Next steps, in order |
|---|---|---|---|
| 15 | `ffaf5cd`, Lane B (`cs15` `wK:p2W`, done) | Reviews of the build (`a6d3fbd`, now `9cdaa46`) both pass. Baseline seen: 3 test files, 12 tests fail on `master`. Shots looked at. | `ffaf5cd` ("leaving a NEO view is not a drag") is a code fix after the reviews: read `cs15`'s done line (not read), have that commit reviewed (Hydrogen medium), baseline its new test, then ready |
| 16 | `b7d5d8f`, Lane C (`cs16` `wK:p2X`, done) | Standards and spec both pass (spec finished after the hand-over: no blocking finding, notes in `review-cs16-spec-findings.md`; it did not stop on the defects below). Baseline seen: 5 files, 32 tests fail on `master`. Shots looked at: defects below. | One fix round to `cs16` with the defects below (and any spec note worth taking); review the fix commit; rebase through the builder |
| 17 | `ae04b86`, Lane A (`cs17` `wK:p2M`, still working at 18:41; tree clean) | Fix round 3 committed; **its shots have not been opened**. Rounds 1 to 3: no review of `7ecf302`'s successors yet. | After its done line, a subagent opens the hazardous-rock PNGs (bar: median luminance 60 of 255 or more, 3 whole craters countable) and the four Today ruler shots (slider at its end, pulse readable). Then spec and standards reviews of the fix commits on **Claude** review rows (builder is Neon), baseline (new tests: pulseProfile, rockGeometry, sceneLights), rebase |

### 16: defects seen in its own screenshots (by a sonnet subagent, by eye; not yet sent to the builder)
1. Phone, opening and Today: the title card and the "View from a NEO" select overlap (about 10x38 px).
2. Desktop NEO view: the bottom-left key sits on the NEO card and garbles the "What is drawn here" text.
3. "What is drawn here" open, both sizes: the toggle, Previous and Next disappear, so there is no visible way to close it.
4. Phone HUD at Today is about 214 to 215 px in compressed view (limit about 211); 208 in True.
5. Phone, viewing another NEO: the card highlights "Closest NEO" while the line below names a different one as closest.
6. "Between the Moon's orbit and all of t..." is truncated in far-day NEO views.
The user's clutter complaint itself looks fixed at 1264x779: Earth and the center are clear.

### After 15 and 16 are both in one tree
Look at the opening and Today again together: 16 was shot with the old, smaller Earth, and 15 with the old panels (where, on the phone, panels hid Earth at Today).

### Housekeeping
- Findings go from review worktrees to this folder, then close the pane, remove the worktree and `git branch -d` its branch. Left to do: `../neoApp-cs16-review-spec` (findings copied; pane `wK:p20`, worktree and branch still there) and `../neoApp-cs16-review-std` (findings copied and pane closed; worktree and branch still there).
- Resume a builder with `herdr pane send-keys <pane> ctrl+u`, then `./wf dispatch --resume <name> builder <brief> --model opus` (`gemini-4-neon-medium` for 17).
- `cs16`'s input box showed unsent text, "keep the ruler and distances folded on phone, that's fine". Nobody I know of typed it (it may be the harness's suggestion). It is not the user's yes; ctrl+u clears it.
- Waiting on agy: `herdr agent wait` returns while its browser check runs; wait for a new commit plus a clean tree, then the done line.
- Reviewers open in the coordinator's tab: `herdr pane move <pane> --tab <lane tab> --split right`.
- Baseline: `./wf baseline -- bash <script>`, the script doing `git checkout <branch> -- <test files>` then `npx vitest run <test files>`.

## Waits on the user
- The landings of 15, 16 and 17, once each is ready.
- 16: on a phone the builder folded the ruler controls and the Distances control under "More" (the ticket's table says they stay on screen), and the phone has no slider. The ticket lets a builder change a verdict when a measurement forces it; the user should see this one.
- Not covered by any ticket: the light ruler's ring labels are drawn across Earth on the desktop opening frame, garbled on the far day (15's spec review and my shot check; `RulerLayer.tsx`). 15's words were "nothing drawn across it".
- Seen in 15's phone shots, cause not checked: "True" highlighted while the readout and legend say "Distances compressed".

## Decided without the user
- 15 and 16 on the Opus builder row, as each ticket says (the user's pick).
- 17 round 3's bar for the rock (the numbers above are mine; the user asked for visible craters).
- Reviews of 17's fix commits wait until its shots pass.
- 15: sent the builder to check the path its spec review said was not exercised; it committed a fix.

## Friction
- The briefs' "Today stop (40 million km)" is wrong: Today is the camera fit to the farthest NEO (`track.ts`), about 143M km (far, desktop) to 9.5M km (close, desktop).
- 17's builder reported shots at the real Today stop in round 2; its `rc.mjs` pressed ArrowLeft after clicking Today.
- `--lane B` renamed and reused the tab where `cs17` (no lane) sat; I moved `cs17` to its own "Lane A" tab. `herdr pane move --new-tab` takes `--label`, not the `--tab-label` its help lists.

## Models that ran
- Coordinator: claude sonnet. Builders: agy `gemini-4-neon-medium` (17), claude `opus` (15, 16). Reviews: agy `gemini-4-hydrogen-medium` (15, 16). Checks of panes and shots: haiku and sonnet subagents.

## Later models and friction (this context)
- 17 fix rounds 4 and 5 on agy `gemini-4-neon-medium`; 16 fix rounds on claude `opus`; reviews of 15's and 16's fix commits on agy `gemini-4-hydrogen-medium`; checks on haiku and sonnet subagents.
- `./wf land connected-system-15` refused once: "origin/master moved while the check ran"; the second run landed.
- The `cs16-fix` reviewer's pane showed `./wf preflight` failing earlier in its run (seen by a subagent; cause not checked).

## 20:10 EST: 16 landed at `0d24151`
Recorded in RUNS.md; the four to-see items are in `cs16-to-see.md`. This replaces "ready to land" above. The 15 worktree and branch are kept (the 3015 server still runs, the chief could not stop it). 17 stays paused. Ticket 19 was waiting on 16: not started.

DONE coordinator pc-coord3: 15 landed at `afc4807`, 16 landed at `0d24151`, 17 paused at `35c58a2`; the 15 worktree is kept while the 3015 server runs.
