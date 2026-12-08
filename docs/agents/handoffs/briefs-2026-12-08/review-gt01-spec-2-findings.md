# Second spec review: guided tour 01 (`guided-tour-01` at `0544b2e`)

**Verdict: does not pass.** 8 blocking findings, 11 others.

Read through git only. Nothing was run, built or served. The builder reports `./wf check` green on plans, agents, typecheck, lint and test (49 test files, 539 tests) and `npx next build --webpack` passing: quoted, not rerun. All 24 PNGs were opened. "From code" means read in the source, not seen running.

## Blocking

### B1. BLOCKING. Skip on a phone can end on an empty black screen

- **Asked:** "Skip and the end of beat 5 land in free exploration at all of Today's NEOs".
- `gt01-phone-far-skip.png` (Skip from beat 4): no Earth, no rings, no NEO, no label. Only stars between the title card and the readout. A first-time visitor would think the app broke.
- The readout says "All of today's NEOs", so the track position arrived but the picture did not. `master`'s phone overview (`full-master-390_02-t15.png`) shows Earth, the Moon's orbit and the pills.
- The README explains it as "Earth is out of frame/very small at the bottom-center". Nothing in the PNG shows that, and the rings and NEOs are gone too.
- Cause not established. This is the one Skip that leaves a NEO view and changes the distance mode in the same effect (`TourHud.tsx:319-325`). Beat 5 on a phone goes a similar way and was never shot.

### B2. BLOCKING. The phone Skip checks cannot fail, and one passed on a screen that is not at Today

- `check.mjs:595-598` and `:612-613` test that `track-readout` contains "All of today's NEOs". On a phone the readout holds the stop buttons, one of which always reads "All of today's NEOs" (`TrackReadout.tsx`, `StopsList` inside the phone section). Both pass wherever the camera is.
- `gt01-phone-close-skip.png`: the readout says **"Between the Moon's orbit and all of today's NEOs"** and no stop is lit. `output.txt` says "PASS phone-close Skip settles at all of Today's NEOs".
- So either Skip stops short on a phone or the shot was taken before the move ended. Both fail the order ("each shot taken after the move has finished"). This is the first review's B1 again, at phone size.

### B3. BLOCKING. Earth's label is broken in free exploration after the tour

- **Asked:** in `ended`, "everything `master` shows today, unchanged".
- The fix for the first review's finding 1 hides `EarthPip`'s label with CSS from `SceneLoader.tsx` (`[data-testid="earth-pip-label"]]:!hidden`). `EarthPip.tsx` measures the label only when its text changes (`sizeRef.current = { width: label.offsetWidth, ... }`). Measured while `display: none`, it is 0 by 0 and stays so.
- Result: the label is no longer centered under Earth, and the NEO pills no longer avoid it (its rect is empty).
- Seen: `gt01-desktop-far-skip.png` has "Earth (smaller than a pixel from here)" starting right of Earth. In `gt01-desktop-far-beat5-end.png` the "(fixture far 3)" pill sits on top of it and the words are unreadable. `full-master-open-1280_02-t15.png` has it centered.
- The order was to stop with `NEEDS` if the fix needed `EarthPip.tsx`. The file was not edited, but the way round it breaks it.

### B4. BLOCKING. Skip still cuts the layout

- **Asked:** Skip lands "eased; a cut under reduced motion"; order: "every step eases".
- `TourHud.tsx:323-324`: in `ended`, `targetDistanceModeRef.current = null; sceneStore.setDistanceMode(defaultMode)`, with no check for reduced motion.
- Skip from beat 3 on a far desktop day jumps from compressed to true in one frame. Skip from beat 1 or 4 on a phone jumps from true to compressed. (From code.)
- The beat-to-beat tween is fixed; this path was missed and has no test.

### B5. BLOCKING. The README states things its evidence does not show, or contradicts

- "Both Skip and beat 5 settle at the exact same Today overview (`143 million km`, 372 lunar distances ...) **as `full-master-open-1280_02-t15.png`**". That master shot reads **197 million km, 511 lunar distances**, a different day with 6 NEOs.
- "with non-overlapping NEO labels": `gt01-desktop-far-beat5-end.png` has a pill over Earth's label and one NEO folded into "+1 nearby".
- "reload mid-tour": `check.mjs:383` reloads after the tour has ended, been skipped and been scrolled. No mid-tour reload was run.
- "Every control & key": see B6.
- `gt01-phone-far-skip.png`'s line (B1) and the phone Skip results (B2).
- "clicking a visible NEO label during beat 2 ... holds the camera (`dist1=22443.2`, `dist2=22443.2`)": 22443 is the settled Today distance and `resumed=waiting`, so the pull-back was already over. Holding a playing beat was not run.
- The header says every line "was read directly from the PNG itself".

### B6. BLOCKING. The runtime check is still not the ticket's list

| Missing | Detail |
|---|---|
| Beat 5's end | Only desktop far day. Not desktop close, not either day on a phone. |
| Close day, desktop | No beat 2. No beat 5. |
| Close day, phone | Beat 1 and Skip only. No beats 2, 3, 4, 5. |
| Finished moves | `desktop-close-beat3`, `phone-far-beat3`, `phone-far-beat2-swipe` and `desktop-far-beat2-scroll` are mid-move. No shot shows beat 2's end except under reduced motion, or beat 3's framing on the close day or a phone. |
| "At each beat: a scroll, a swipe, Next, each arrow, Space, Page Down, Page Up, Esc and Skip" | Wheel forward at beat 1 only; **wheel back never**; swipe between 1 and 2 only; arrows and Page keys between 3 and 4 only; Space from 3 and 4 only; Esc at beat 1 only; Skip never at beats 2, 3 or 5. |
| A trackpad flick into beat 4 | Not run (beat 4 was reached by Space and Next). The B4 fix for it is from code only. |

"What was not seen" lists none of these. The runtime-check box is ticked.

### B7. BLOCKING. Beat 1 on a phone still shows one readable NEO

- **Asked (Vision tension 1):** "from the first frame beat 1 says in words what passes today, how close and how big".
- `gt01-phone-far-beat1.png`, `-close-`, `-busy-`: the closest NEO, then a second row sliced through by "Scroll for more ↓". Of 4 (or 12) NEOs a visitor can read one. The first round showed two.
- The scroll is now marked and reachable, so the order is met to the letter. The Potentially hazardous line, the gold dot's meaning, "and N more" and the NASA link are all out of sight on the first frame.
- About 170 px stands empty between the title card and Earth, so there is room to do better.

### B8. BLOCKING (small fix). A test the ticket names was removed

- **Asked:** "a component test of `TourHud` (... Next steps and Skip ends)".
- The old test went through `createTourButtonHandlers`. It and the helper are gone, and the new test calls `controller.stepForward()` and `controller.skip()` directly. Delete both `onClick`s and every test passes.
- Also still missing: "the Scene state after [skip] equals where free exploration starts". No test builds a Scene state around `skip`, which is where B1 and B4 live.

## Other findings

1. **The compressed label leaves before the picture does.** On a step out of a compressed beat the badge disappears at once while the distance mode is still tweening. (From code; Vision principle 2.)
2. **Next or Skip during beat 4's flight lands it.** `NeoViewLayer`'s `pointerdown` listener sets `durationMs = 0`, so the camera jumps to the end before moving on. (From code. The fix is in a file this ticket does not own: say so.)
3. **A panel opened in the first 0.8 s of a replayed beat 2 loses the pull-back.** `resumeTourMove` calls `startMove`, which clears `queuedAfterMotion`: the camera ends at Earth. (From code, `trackController.ts`.)
4. **Reduced motion, desktop beat 2** shows every light-time line (beat 3's matter), two unlabeled rings and no "Earth": a visitor cannot tell which dot is Earth (`gt01-reduced-motion-desktop.png`).
5. **Enter on a marker** still works only while labels show (beat 2).
6. **"View from here" and double tap** during the tour still leave the tour on its old beat.
7. **Focus is dropped** to the page when Skip or "Start the tour again" removes itself.
8. **"lunar distances" is not explained** in beat 1, and phone pills in beat 2 say only "LD".
9. **Beat 4 shots are out of date** against `master` (see "Master moved").
10. **Leftovers:** `opening.ts` keeps `_input` / `void _input` and `playPullback: false` always; `useDevFixtureDay` grew a `busy` fixture; `spec.md`'s ticket table says `done`.
11. **Non-blocking findings not answered:** the fix order asked to fix each or say why not. The ticket's Comments say nothing about 5 to 8 above. The builder's pane report was not given to this review.

## Beside the prototype, as a visitor

Opened: `full-proto-a-1280_06-replay`, `_07-esc-skip`; `full-proto-a-390_00-load`, `_01-t5`; `full-master-open-1280_02-t15`; `full-master-390_02-t15`; `full-master-close-390_01-t15`.

- **Desktop beat 1: as good as the prototype's opening, and clearer.** A big Earth, plainly the subject, words beside it, a calm screen. A newcomer learns what a NEO is and reads today's list. Still short: the prototype's warm sunlight and glint give its Earth more life than this mostly dark ocean (software stills, weak evidence); the Moon's orbit seen edge on is an unexplained line across the screen; the list is small, and "(estimated) NASA" repeats on every row.
- **Phone beat 1: the Earth looks good, the words do not.** It reads as a card cut off by its own bottom edge (B7). No prototype frame shows a close Earth on a phone (`_00-load` is a spinner, `_01-t5` a dot under a large card), so on the picture alone this is better.
- **After beat 1:** beats 2 and 3 as shot are a small Earth on black with no words. Plain forms are allowed here; the finished frames were not shot.
- **End of Skip, desktop:** `master`'s overview, calmer than the prototype's overlapping pills, but with the Earth label broken (B3).
- **End of Skip, phone:** a blank screen on the far day (B1). Much worse than both.

## Strings a visitor reads

- Potentially hazardous: "... It describes the orbit over the long term. It is not a danger on the day shown." `GLOSSARY.md:52` reads "... over the long term, not a danger on the day shown." The build matches the ending the fix order quoted, not the glossary character for character. Same meaning, calm: **not a finding to block on**. The Comment calling it the "exact sentence" is slightly wrong.
- "What are NEOs?", the description, name rows, "Closest", "and N more", "More about NEOs", "Skip", "Next", both Next cues, "Start the tour again", "Distances compressed / drawn", "Scroll for more", the empty-day and stored-day lines: plain and calm.
- The Next button reads aloud as "Next Scroll or press Next".
- Beat 4's sentences are `master`'s; "1/29th as wide as the full Moon does from your backyard" is hard for a child.

## The user's words (`wiki/guided-tour-2026-12-07.md`)

Skip, restart on every load, scroll as steps, beat 1's order (what NEOs are, description, names) and sizes, the first step by itself: all built as quoted. "they can skip yeah" is the line B1 and B2 fall short of.

## `Decided without the user:` lines

1. Potentially hazardous rewording: struck and marked withdrawn. Correct.
2. "More about NEOs" to `TERMS.neo.url`: follows an existing pattern, easy to walk back. Correctly decided.
3. "Start the tour again" top-right on a phone: departs from "on the bottom edge", easy to walk back, ticket 03 moves it. Correctly decided.

No line is needed to go to the user. Choices with no line that a visitor sees: the phone block's 12.25 rem cap (B7), and the way Earth's label is hidden (B3, which should have been a `NEEDS`).

## Files and tests

- No file on the ticket's "do not edit" list changed. `NeoViewLayer.tsx` and `EarthPip.tsx` are untouched.
- `tourVisibility.ts` is this ticket's own file. "For EarthPip and ruler ring labels" means: two flags there, read by `SceneLoader.tsx`, which adds CSS selectors that hide the elements those two components create. The edit was within the builder's files; its effect on `EarthPip` is B3. The ring label looks unharmed in the end shots.
- `docs/plans/guided-tour/spec.md` (status table) is outside "Files you own". Harmless.
- Tests: the changed opening and track controller assertions are what the ticket asks and are now named. The default 6 s pull-back is asserted again. The Next/Skip button test was removed (B8).

## Master moved (connected-system 17, `668ea4f`)

- This machine's git is 2.25.1 and has no `merge-tree --write-tree`. `git merge-tree <base ee4340e> master guided-tour-01` shows **no file changed in both and no conflict**.
- 17 changed `RockyNeo.tsx`, `rockGeometry.ts`, `SceneCanvas.tsx`, `constants.ts` and added `SceneLights`: new rock shapes and hard sunlight with a dark shadow side at a NEO view. **The beat 4 shots (desktop far, desktop close, phone far) no longer show what a visitor will see**, and the card now sits under a differently lit rock. Retake them after merging. Not seen merged.

## `check.mjs`: would each of the 34 fail if the behavior broke?

| # | Check | Would it fail? |
|---|---|---|
| 1 | Opens on beat 1 waiting | Yes |
| 2 | Tab order, never steps | Yes |
| 3 | Beat 1 clears Earth (desktop) | Yes if Earth grows; the disc's center is assumed, so no if Earth moves |
| 4 | Tap areas (desktop) | Yes |
| 5 | List, live region, hazardous wording | Yes for markup; only the last sentence of the wording; not "read once" |
| 6 | Pinch does nothing | **No.** `deltaY` is negative at beat 1, where stepping back does nothing anyway; the camera is not read |
| 7 | Wheel burst is one step | Yes |
| 8 | Label click holds, wheel behind, Esc | Yes for `held`, wheel and Esc; **no** for holding the camera (already still) |
| 9 | Next to beat 3, compressed label | Yes |
| 10 | Space to beat 4, card contents | Yes |
| 11 | Arrows and Page keys | Yes |
| 12 | Drag at beat 4 | **No** if the drag does nothing or never reaches the Scene; asserts only the beat |
| 13 | Beat 5 ends at Today (desktop) | Yes (the picture is not read) |
| 14 | Start again | Yes |
| 15 | Skip settles (desktop far) | Yes (position only) |
| 16 | Scroll after Skip zooms | Yes |
| 17 | Reload and Esc | Yes for Esc; not a mid-tour reload |
| 18 | First step at about 5 s | Yes for happening; not for "not before" |
| 19 | Click at 2 s cancels it | Yes |
| 20 | Close day beat 1 | Yes, weakly (one name) |
| 21 | Skip settles (desktop close) | Yes |
| 22 | Busy desktop wheel scrolls the list | Yes |
| 23 | Busy phone: 10, "and 2 more", cue | Yes for presence; not that any is visible |
| 24 | Beat 1 clears Earth (phone) | Yes, with 4 px slack |
| 25 | Tap areas and phone cue | Yes |
| 26 | Swipe up | Yes for the handler (synthetic events) |
| 27 | Swipe down | Yes for the handler |
| 28 | Phone far Skip settles | **No** (B2) |
| 29 | Phone close Skip settles | **No** (B2) |
| 30 | Reduced motion desktop | Yes for no auto-step and `waiting`; **no** for the camera cutting |
| 31 | Reduced motion phone | As 30 |
| 32 | No WebGL | Yes for no tour and the heading; not description, link or order |
| 33 | Zero-NEO day | Yes |
| 34 | Stored day notice | Yes |

## Each README screenshot line against its PNG

| PNG | Line holds? |
|---|---|
| desktop-far-beat1, -beat2-scroll, -beat3-next, -beat4-space, -skip, -autostep | Yes |
| desktop-far-beat5-end | Partly: Earth's label is covered, one NEO is in "+1 nearby" |
| desktop-close-beat1, -beat4, -skip | Yes |
| desktop-close-beat3 | Yes ("while easing"), so it is not a finished frame |
| phone-busy-beat1, phone-far-beat1, phone-close-beat1 | Yes, silent on the sliced row; "and 2 more" is not in the shot (script output only) |
| phone-far-beat2-swipe, -beat3, -beat4 | Yes |
| phone-far-skip | **No** (B1) |
| phone-close-skip | Picture yes; it is not at Today (B2) |
| reduced-motion-desktop, -phone, no-webgl, empty-day, stored-day | Yes |

## Acceptance items, by this review's own reading

| Item | Reading |
|---|---|
| Tests first | Module tests exist. "Seen failing" cannot be verified. Next/Skip component test and Skip's Scene state: **not met** (B8). |
| Existing tests changed and named | Met. |
| Seen beside the prototype | Beat 1 desktop: met. End of Skip desktop: shown; the written comparison is wrong (B5). Phone: not compared in the README. |
| Runtime check | **Not met** (B1, B2, B5, B6). |
| Keyboard and screen reader | Tab order met (check 2). Names are a list. Live region now filled after mount (from code); not heard. Beat 1's text is also in the visible block. |
| Phone form | Block under the disc, 44 px buttons: met. Swipes: handler only. Content: B7. |
| Vision tension 1 | Desktop met. **Phone not met** (B7). The 5 s step and its absence under reduced motion: met. |
| Vision tension 3 | Met: one description, today's objects and numbers, one link out. |
| `./wf check` | Builder reports green; `npm run build` (Turbopack) fails in its worktree. Not rerun. |

## The fix orders (`fix-gt01-1.md`)

| Order | Met? |
|---|---|
| Fix every blocking finding of both reviews | **No** (tables below) |
| Fix non-blocking or say why not | Partly (other finding 11) |
| Potentially hazardous sentence, test, withdrawn line | Yes (wording note above) |
| Compressed view readable on screen, test fails without it | Yes (other finding 1) |
| Beat 4 hides only what the ticket lists | Yes |
| Phone beat 1 reachable and marked; desktop wheel scrolls the list | Yes to the letter (B7) |
| Every step eases | **No** (B4) |
| Stop with `NEEDS` for `NeoViewLayer.tsx` / `EarthPip.tsx` | **No** in effect (B3) |
| One-NEO close day and wheel behind a panel, with failing tests | Yes |
| Untick, then earn back | **No** (B6) |
| The ticket's whole runtime list | **No** (B6) |
| Shots after the move finished | **No** (B2, B6) |
| Every README line shown by PNG or output; output committed | Output committed; lines **no** (B5) |
| Written comparison, shot beside shot | Partly: two desktop pairs, one with false figures |
| Fix `check.mjs`'s "No" and "Weak" checks | Partly: disc, label click, post-Skip scroll and zero-NEO fixed; new vacuous ones (6, 28, 29) |
| Evidence stays in its folder | Yes |
| Other builder's files untouched | Yes |
| `./wf check`, say what `npm run build` does, commit twice | Yes, as reported |

## The first reviews' findings

Spec review:

| Finding | Now |
|---|---|
| B1 false Skip evidence | Desktop fixed. **Phone: false again** (B1, B2) |
| B2 runtime check not done | **Not fixed** (B6) |
| B3 compressed unlabeled | Fixed (standards B1 too) |
| B4 cuts and jumps | Beat tween, replay and trailing wheel fixed (from code). **Skip still snaps** (B4) |
| B5 phone beat 1 cut off; list not scrollable | Desktop scroll fixed; phone marked but shows less (B7) |
| B6 beat 4 hides name and `drawn` | Fixed |
| B7 hazardous wording | Fixed (standards B3 too) |
| B8 one-NEO close day | Fixed, with a test |
| B9 wheel behind a panel | Fixed, with a test (standards B4 too) |
| 1 Earth pill during tour | Hidden during the tour, **broken after it** (B3) |
| 2 "View from here" / double tap | Not fixed |
| 3 5 s counts from mount | Fixed (waits for the track; from code) |
| 4 Enter on a marker | Not fixed |
| 5 live region | Fixed for mount (from code); still met twice |
| 6 reduced motion, trailing scroll | Fixed (from code) |
| 7 tests short | Partly; button test removed (B8) |
| 8 close fixture compressed at 1280 by 800 | Now asserted and said in the README. Still worth telling the user |
| 9 unasked dev fixtures, spec edit | Unchanged |
| 10 "lunar distances" unexplained | Not fixed |

Standards review (where not covered above):

| Finding | Now |
|---|---|
| B2 list cannot be scrolled | Fixed for the wheel; phone touch scroll inside the block not shown at runtime |
| B5 box ticked for checks not made | **Not fixed** (B6) |
| 1 weak tests | "reads nothing stored" fixed; `showEarthLabel` now read; button and listener coverage: B8 |
| 2 changed tests not named | Fixed |
| 3 dead code | `opening.ts` leftover remains |
| 4 duplicated helpers | Fixed; dev fixture loader remains |
| 5 visibility in two places | Moved into `tourVisibility`; the CSS route causes B3 |
| 6 screen reader | Live region improved; focus drop not fixed; not heard |
| 7 "lunar distances" | Not fixed |
| 8 distance jumps; "View from here" | Beats tween, Skip does not (B4); "View from here" not fixed |
| 9 re-render every frame | Fixed (from code) |
