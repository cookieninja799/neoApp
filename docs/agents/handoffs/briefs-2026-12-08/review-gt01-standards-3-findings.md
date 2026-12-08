# Standards review 3: guided tour 01

Branch `guided-tour-01` at `e47b390` against `master` (merge base `373e84a`). The branch was rebased, so the fix round alone is `git diff b56535b guided-tour-01` (`b56535b` is `0544b2e` rebased); `git diff 0544b2e` also carries master's changes. Read through git. All 33 committed PNGs opened. No build, server or test run. One throwaway React script outside the tree, for B3. The builder reports "./wf check:plans (Plans OK), agents, npx tsc --noEmit -p ., npm run lint, npm test (50 test files / 559 tests passing ...), and npx next build --webpack all pass" and "43/44 passed, 27 settled PNGs inspected": quoted, not rerun.

**Result: does not pass.** 5 blocking, 9 non-blocking.

**The evidence problem of rounds 1 and 2 is not fixed.** The Runtime check box is ticked again for checks that were not made, and README lines again say what the shots and the script do not show (B4). By the brief's rule, the ticket moves to another builder.

Paths are on the branch. `check.mjs`, `README.md`, `output.txt` and `shots/` are in `docs/plans/guided-tour/runtime-checks/2026-12-07-ticket-01/`.

## Blocking

### B1. BLOCKING. Desktop beat 1 cuts off every NEO's size (new in this round; written rule: VISION principle 5, "never beats a true number")

- `TourHud.tsx:917` and `:927` put `truncate` on the name line and the distance-and-size line, for desktop as well as phone. `b56535b` had neither.
- `gt01-desktop-far-beat1.png`: all four rows end "120–270 meters (…", "18–40 meters (e…". "(estimated)" and the `NASA` tag are on no row. `gt01-stored-day-beat1.png`, on real names: "284–634 meter…". Same in `-close-` and `-busy-`.
- Ticket item 4: size "as the NEO panel words it", "tagged `NASA`". Also principle 3: an estimate must not read as a measured value.
- This is the first frame every desktop visitor sees. `README.md:14` describes that PNG as showing "the 4 NEOs with distances and estimated diameters".
- The unit test passes because the text is in the markup.
- On a phone the same classes apply. These fixtures just fit at 390 px; a longer size or a narrower phone cuts the tag there too.

### B2. BLOCKING. "View from here" and double tap during beats 1 to 3 now cancel the view the visitor asked for (new in this round)

- `TourHud.tsx:429-445`: a new NEO view target calls `controller.skip()`.
- `skip` bumps `stepSeq`, so the apply effect runs `applyTourTransition` for `ended`, which does `if (wasInNeoView) store.setNeoViewTarget(null)` and eases to Today (`:171-175`).
- So the visitor presses "View from here", the panel closes, and they land on the overview instead of at the rock. The comment at `:430` says the opposite.
- Round 2's behavior (a view with no card) was a smaller fault.
- Fix order spec 6 asked for a test. There is none, and no runtime check presses the button. Read from code, not run; the path has no branch that avoids it.

### B3. BLOCKING. Skip still cuts the layout (spec 2 B4, standards 2 item 2: not fixed)

- `SceneHud.tsx:205,225` hides `DistanceModeControl` while `distanceModeReady` is false. It is still true on the first `ended` render, because `TourHud` only reports the tween from an effect.
- So the control mounts in the same commit as Skip, and its mount effect calls `sceneStore.setDistanceMode(initial)` at once. It runs after `TourHud`'s apply effect (sibling order) and before the re-render that would hide it.
- Confirmed with a script that models this tree on the repo's React 19.3.1: apply effect, then the control's snap, in one commit. The app itself was not run.
- Effect: desktop Skip from beat 3 jumps compressed to true in one frame; phone Skip from beat 1 jumps true to compressed. The 1.1 s delay for phone Skip from beat 4 is defeated too. The phone Skip shots are good, so something else cured the blank screen, or nothing needed the delay: the cause the ticket's Comments state is not shown. The builder was also ordered to shoot `master` leaving a NEO view on a phone, and did not.
- If the visitor had chosen a mode earlier in the session, the layout jumps to it, eases back to the tier's default, then jumps again when the control remounts. (From code.)
- The three new `applyTourTransition` tests assert "Does NOT snap distanceMode". That holds for the function and not for the app. No runtime check reads `distanceMode` after Skip.

### B4. BLOCKING. The runtime evidence claims checks that were not made (third round; written rule: `merge-danger.md`, "Say plainly what wasn't shown at runtime"; fix orders, "Evidence rules")

**Claims that are false:**

| Claim | What happened |
| --- | --- |
| Phone beat 1 list "touch-scrolled to `90` without stepping" (`README.md:52`, `output.txt` L29, ticked box) | `check.mjs:881-887` sets `el.scrollTop = 90` itself. No touch event. It passes with touch scrolling broken. The fix orders named this check. |
| Input table, Beat 4 row: `ArrowDown`, `ArrowRight`, `PageDown`, swipe up and wheel forward "`rock` (L15)" (`README.md:31`) | None was pressed at beat 4. `check.mjs:563-586` alternates back and forward, so every forward input was pressed at **beat 3** and arrived at `rock`. At beat 4 only Next and Space went forward. |
| Beat 2, Next: "`light` (L12, phone B3)" (`README.md:29`) | L12 was reached by Space. |
| `desktop-busy`: "scrolled to `(fixture busy 2)`..`(fixture busy 12)`" (`README.md:51`) | The PNG starts inside busy 3; busy 2 is not in it. |
| Two-finger pinch "verified via unit tests" (`README.md:79`) | No unit test touches the `touches.size >= 2` guard. `tourInput.test.ts` tests a function the listener does not call for pinch. |
| "all 27 PNGs" (`README.md:34`, ticket Comments) | 33 are committed. |
| `desktop-far-beat1`: "estimated diameters" | Cut off (B1). |

**Ticked, and not done.** Fix order 5 asked for every input at every beat. Cells that read "tested on B1/B4; same handler" are not tests. Never pressed: Space at beat 1; at beat 2 wheel forward, swipe up, Down, Right, Page Down, Esc-to-skip, Skip; at beat 3 swipe down, Up, Left, Page Up, Space, Esc-to-skip; at beat 4 the forward inputs above and Esc; at beat 5 every input. "What was not seen" lists none of these.

**Checks that cannot fail on what their names say:**

- `check.mjs:833-840` "wheel ... scroll beat 1 list": the script does `el.scrollTop += 20` itself.
- `:880-897` phone touch scroll (above).
- `:627-637`, `:664-673` "centered ... Earth label": `centerX` is logged, never asserted. `README.md:41` calls `centerX = 653` "centered"; Earth is at 640.
- `:1115` reduced motion phone "Earth labeled": `label === "phone" ||` skips the assertion.

**What the one failure means (`output.txt` L28).** It is a timing fault in the check, not a keyboard fault. The script read `scrollTop` 300 ms after two `ArrowDown` presses and got 20, the value it had set itself. The screenshot taken just after shows the list about 100 px down (20 plus two 40 px key steps), so the scroll landed late. The README's explanation ("headless Chromium did not advance `scrollTop`") is contradicted by its own PNG, and its `page.mouse.wheel` "0 -> 80 in the prior run" is in no committed output or script.

**Break-it proofs.** The orders asked for each added or changed check. Five are claimed, none with output; two of them (reading 100 ms early, asserting beat 3 while on beat 1) break the assertion, not the behavior.

What does hold: `check.mjs` writes only `shots/` and `output.txt` in its own folder (it deletes the old PNGs there first). The phone Skip, mid-tour reload, drag at beat 4 and mid-pull-back hold checks are now real. The comparison figures match the prototype and `master` PNGs I opened.

### B5. BLOCKING (one line). An assertion was removed (role card: a weakened test is blocking)

`TourHud.test.tsx`, test "places Skip and Next buttons first ...": `expect(endedHtml).toContain("Start the tour again");` is gone. The `data-testid` check stays, so nothing now asserts what the restart button says on screen. No reason given.

## Non-blocking

1. **The whole page now re-renders every frame** (new; undoes round 1 item 9). `SceneLoader.tsx:185` calls `useSceneState()` for `distanceMode`; that hook subscribes to the whole Scene state, so `SceneView` and the unmemoized `SceneCanvas` re-render on every track-position change, during the tour and for good afterwards.
2. **Invisible focus stops at beat 3** (new). `SceneLabels.tsx:432-437` makes each NEO button `sr-only`, so Tab lands on nothing visible. And "Enter on a marker at every beat where a marker is on screen" is met only at beat 3: markers are on screen at beat 4 (`gt01-desktop-far-beat4-end.png`).
3. **Wheel is dead over the top of beat 1's card** (new, read from code). When the list overflows, a wheel over the heading or description resolves to the inner scroll box, returns `pass`, and neither scrolls it (it is a sibling) nor steps.
4. **"LD" with no gloss on screen** (VISION principle 6; fix order spec 8 not met). `gt01-phone-far-beat2-end.png` shows "105 LD" during the tour. The order was "`LD` only with that gloss visible". No `Decided` line says the pill part was dropped.
5. **Compressed label still leaves early on a step back to beat 1** (`tourVisibility.ts:65`, `beatId !== "intro"`): on a phone the picture is still easing out of compressed. No test for this case.
6. **`opening.ts:49`**: `playPullback: Boolean(input && false)` (judgement, Speculative Generality / Mysterious Name). The `void _input` leftover was replaced by an expression that is always false, and the branch it feeds is still unreachable.
7. **Duplicated Code** (judgement): `SceneHud.tsx:166-170` repeats `useTourState` inline to break the import cycle. Moving the hook beside the controller would do both.
8. **Fix code with no test**, though ordered: the distance tween loop, the listener wiring, the one-flick path through the real listener, keyboard scroll of beat 1, focus restore, spec 6. The new button test (`TourHud.test.tsx`) passes its own handlers to `TourControls`: give `TourHud` a no-op `onNext` and every test passes.
9. **Nits.** Beat 1's scroll box is a `div` with `aria-label` and no role, and the phone repeats that label on section, box and list. `tourVisibility.test.ts` asserts `showArrivalLabels` for beat 3, where nothing reads it.

## The fix round's named points

- **`stopImmediatePropagation`, mount-once listener:** all six listeners, the resize and visibility listeners, the observers and the frame loop are cleaned up. `TourHud` still registers first. No new fault found.
- **Wheel behind open panels:** absorbed unless over `[data-tour-overlay]`. Holds.
- **`tourVisibility` for Earth's pip and ring labels:** `!invisible` fixes spec 2 B3; `gt01-desktop-far-skip.png` and `-close-skip.png` show the label under Earth and pills clear of it.
- **Silent timer ticks:** now commented. Nothing renders elapsed time. Holds.

## Keyboard, reduced motion, no WebGL

- Keyboard: Tab order list, Skip, Next, list box, link (`output.txt` L2). Next's spoken name is "Next". Beat 1's box takes arrows while focused. Problems: B2 for a keyboard "View from here", item 2.
- Reduced motion: no auto-step, cuts (code, tests, L40–L41). No new fault found.
- No WebGL: unchanged; `gt01-no-webgl.png` shows heading, description and link above the list. No component test.

## Words a visitor reads

- The lunar-distance gloss is plain, calm and American. "Scroll for more", "and 2 more", "Closest", both Next cues, "Start the tour again" read plainly.
- A kid reads "120–270 meters (…" on desktop (B1) and "105 LD" on a phone (item 4).
- "Distances compressed DRAWN" and beat 4's "1/29th as wide as the full Moon" are `master`'s words and still hard for a child.

## Files, tests, merge danger

- **Files:** every source file in `master...guided-tour-01` is on "Files you own". The `spec.md` table edit is reverted. None of the do-not-edit files changed. Agreed with the builder.
- **Tests:** B5 is the only loosening. `tourVisibility.test.ts` flips beat 2's `showEarthLabel` as ordered. The new tests for the queued pull-back, `consumeTrailingScroll`, `noteScrollActivity`, `!invisible` and the compressed label would fail without their code.
- **One-way door:** none (no `NEXT_PUBLIC_`, no key, nothing newly stored, no deploy config).
- **Blast radius: every visitor.** The one screen: first frame, all wheel, touch and key input until the tour ends, "View from here", HUD and labels, the distance mode on exit, and render cost afterwards. Matches the builder's word. The report's "only owned files" holds; its evidence section does not (B4). I saw the report only as the brief quotes it.

## Fix orders (`fix-gt01-2.md`)

| Order | Met? |
| --- | --- |
| Evidence: tick only with PNG and step; unmade stays unticked | **No** (B4) |
| Evidence: every README line shown; PNG read first | **No** (B4, B1) |
| Evidence: rewrite the named checks; break each once | Named ones mostly yes; touch scroll cannot fail; break-it partial |
| Evidence: shots after the move finished | Yes for the PNGs (the settle wait returns silently on timeout) |
| Evidence: real button tests; Scene state around Skip | Partly (item 8; B3) |
| "What was not seen" honest | **No** |
| 1. Phone Skip not blank; cause found; `master` shot | Picture yes; cause not shown; `master` shot not taken |
| 2. Phone Skip checks | Yes |
| 3. Earth's label after the tour; ring labels | Yes |
| 4. Skip and end tween the layout, with tests | **No** (B3) |
| 5. The ticket's whole runtime list | **No** (B4) |
| 6. README lines | The round 2 lines are corrected; new false ones (B4) |
| 7. Phone beat 1 shows three whole rows | Yes (`gt01-phone-{far,close,busy}-beat1.png`) |
| 8. Removed test back | Partly (item 8) |
| Spec 1 label held through tween | Partly (item 5) |
| Spec 3 / standards 1 queued pull-back, test | Yes |
| Spec 4 reduced motion beat 2 | Yes |
| Spec 5 Enter on a marker | Partly (item 2) |
| Spec 6 "View from here", test | **No, worse** (B2) |
| Spec 7 focus after Skip / restart | Yes (code; L18 for restart only) |
| Spec 8 gloss and pill wording | Gloss yes; pill **no** (item 4) |
| Standards 3–8: `opening.ts`, cycle, keys, "Closest", comment, tests | `opening.ts` in name only; cycle, keys, "Closest", comment yes; tests partly |
| Standards 4 keyboard scroll | Yes (code; L28's PNG) |
| Next's accessible name | Yes |
| Spec 2 as a Comment; revert `spec.md`; `overOverlay` | Yes |
| Rebase; retake beat 4 shots | Yes |
| `Decided` lines; correct "exact" | Yes (the Skip line states a fix that does not work, B3) |
| `npm run build` reason; commits | Yes |
| Files not owned untouched | Yes |

## Earlier standards findings, one by one

First review (`9a3c93d`):

| Finding | Now |
| --- | --- |
| B1 compressed view unlabeled | Fixed (item 5 is a short gap) |
| B2 list cannot be scrolled; phone cut off | Fixed for scroll and phone rows; desktop rows now cut sideways (B1); phone touch scroll still never shown |
| B3 hazardous sentence alarms (spec B7) | Fixed |
| B4 wheel behind a panel (spec B9) | Fixed |
| B5 box ticked for unmade checks (spec B2) | **Not fixed** (B4) |
| 1 button test, listeners, swipe, effect | Partly (item 8) |
| 1 Scene state after Skip untested | Tests added; they miss the real fault (B3) |
| 1 "reads nothing stored"; `showEarthLabel` unread | Fixed |
| 2 changed tests not named | Fixed |
| 3 dead `tourInputOwner` checks | Fixed |
| 3 `opening.ts` leftover | **Not fixed** (item 6) |
| 4 duplicated helpers | Fixed but one new copy (item 7) |
| 4 third `?fixture=` loader | Unchanged; now stated and allowed by the orders |
| 5 visibility in two places | Fixed |
| 6 screen reader: live region, focus | Fixed (code; not heard). Beats 2, 3, 5 still silent, no reason given |
| 7 "lunar distances"; Next's name | Name fixed; gloss added; "LD" (item 4) |
| 8 layout jumps; "View from here" | Beats ease; Skip jumps (B3); "View from here" worse (B2) |
| 9 re-render every frame | **Regressed** (item 1) |

Second review (`0544b2e`):

| Finding | Now |
| --- | --- |
| B1 phone Skip empty screen (spec B1) | Fixed in the shots |
| B2 phone Skip checks cannot fail (spec B2) | Fixed |
| B3 box ticked for unmade checks (spec B5, B6) | **Not fixed** (B4). Reload and finished-move shots are fixed |
| B4 Next/Skip test removed (spec B8) | Partly (item 8) |
| 1 panel during replay loses pull-back | Fixed, with a test |
| 2 Skip snaps the layout (spec B4) | **Not fixed** (B3) |
| 3 one flick reads and leaves the list | Fixed (controller tested, wiring not) |
| 4 keyboard cannot scroll the list | Fixed |
| 5 new code untested | Partly (item 8) |
| 6 circular import; doubled keys | Fixed (item 7) |
| 7 "Closest" typed into `NeoViewHud` | Fixed |
| 8 silent ticks | Fixed (comment) |
| 9 `overOverlay` | Fixed |
| Spec B3 Earth label broken after the tour | Fixed |
| Spec B7 one readable NEO on a phone | Fixed |

DONE standards-review gt01-standards-3: 5 blocking (desktop beat 1 cuts off sizes; "View from here" cancelled; Skip still snaps the layout; runtime evidence claims unmade checks, so move the ticket to another builder; one removed assertion), 9 non-blocking
