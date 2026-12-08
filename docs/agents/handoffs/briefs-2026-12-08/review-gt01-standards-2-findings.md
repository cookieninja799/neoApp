# Standards review 2: guided tour 01

Branch `guided-tour-01` at `0544b2e` (code `205645b`) against `master`. Read through git, including some of the committed screenshots. No build, server or test run. The builder reports `./wf check` green on plans, agents, typecheck, lint and test (49 files, 539 tests) and `npx next build --webpack` passing: quoted, not rerun.

**Result: does not pass.** 4 blocking, 9 non-blocking. The code fixes for the first review's B1 to B4 hold up on reading. What fails is mostly the evidence, one lost test, and one end state that shows an empty screen.

All paths below are on the branch. `check.mjs`, `README.md` and `shots/` are in `docs/plans/guided-tour/runtime-checks/2026-12-07-ticket-01/`.

## Blocking

### B1. After Skip at beat 4 on a phone, the committed shot shows an empty Scene (written rule: VISION principles 1 and 7)

`shots/gt01-phone-far-skip.png`: title card, buttons, bottom HUD and stars. No Earth, no ring, no Moon's orbit, no NEO, no label. The readout says "All of today's NEOs" and "rings: Earth at the center, the Moon's orbit". A visitor who presses Skip sees nothing of what the words name.

- `README.md` explains it as Earth "out of frame/very small at the bottom-center" and counts it as passing. Nothing of the Scene is visible in the open area of the PNG.
- Ticket item 5: Skip lands "at all of Today's NEOs where `master` settles after its pull-back".
- It is the one phone Skip taken from the beat-4 NEO view on the far day. The exit goes through `TourHud.tsx:319-326` and then `NeoViewLayer`'s leave move, which keeps the NEO's direction from Earth.
- Cause not determined, and not run. If `master` does the same on leaving a NEO view on a phone, that needs saying, with a `master` shot beside it, and a ticket.

### B2. The two phone "Skip settles at all of Today's NEOs" checks pass wherever the camera is (written rule: `merge-danger.md`, "Evidence here")

- `check.mjs:595-599` and `:612-613` look for "All of today's NEOs" in the text of `[data-testid="track-readout"]`.
- On a phone that element holds the stop buttons (`TrackReadout.tsx`, `StopsList` inside the phone `<section>`), and one button is always labeled "All of today's NEOs".
- `shots/gt01-phone-close-skip.png` proves it: the readout's own line says **"Between the Moon's orbit and all of today's NEOs"**, no stop button is lit, and the check logged PASS.
- So that shot was not taken at the end of the move (the fix orders: "each shot taken after the move has finished"), or the move stopped short. The evidence cannot tell which.
- `README.md` describes that PNG as "after Skip and camera settles: `ended` state" and leaves out the "Between" line.

Fix: assert on `[data-testid="readout-stretch"]`, or `aria-current` on the today stop. Then rerun.

### B3. The runtime-check box is still ticked for checks that were not made (first review's B5, not fixed; written rule: `merge-danger.md`, "Say plainly what wasn't shown at runtime")

- **"Reload mid-tour" was never done.** `check.mjs:356` presses Skip, the tour is `ended`, `:368-375` scrolls, and `:383` reloads. The check name (`:391`) and `README.md` ("reload mid-tour") say otherwise.
- **"At each beat" every input** is still one or two beats each. Scroll: forward at beat 1 only; scroll up (step back) never. Swipe: beats 1 and 2. Arrows and Page keys: beats 3 and 4. Esc: beat 1. Skip: beats 1 and 4. Next: never from beat 4.
- **Screenshots "on both fixture days at both sizes: each later beat, the end"** are missing: close day desktop beats 2 and 5; close day phone beats 2 to 5; far day phone beat 5. Beat 5's end is shown once, desktop far day.
- **Shots mid-move**: `gt01-phone-far-beat3.png` and the close-day beat 3 shot are taken 1.4 s into the ease (the phone one shows Earth alone, no Moon's orbit, no NEO).
- **Touch-scrolling beat 1's block on a phone** was not tried, though it is how most of the list is reached there.
- `README.md` "What was not seen" lists none of these. Run them, or list them and untick.

Checks that check less than their names (of the 34):

| Check (`check.mjs`) | What it really asserts |
| --- | --- |
| `:536` phone beat 1 "& shows scroll cue" | disc geometry only; the cue is never looked at |
| `:331` drag at beat 4 "leaves NEO view" | beat is still `rock`; passes if the drag did nothing (`cardAfterDrag` is printed, not asserted) |
| `:244` label click "holds camera" | the beat had already finished (`resumed=waiting`, camera already at 22443.2), so no moving camera was held. The wheel-behind-panel half is real |
| `:636` reduced motion "Next cuts" | beat and phase; not the camera |
| `:597`, `:613` phone Skip | nothing (B2) |
| `:391` "reload restarts at beat 1" | reload after the tour ended |

`check.mjs` writes only inside its folder (`shots/`, `output.txt`; it deletes the old PNGs in `shots/` first). The hard-coded Playwright path is gone.

### B4. The test for "Next steps and Skip ends" was removed, and its box is ticked (role card: a weakened test is blocking)

- At `9a3c93d`, `TourHud.test.tsx` called `handlers.onNext()` / `onSkip()`, the functions the two buttons' `onClick` used, and asserted the beat and phase.
- Now `createTourButtonHandlers` is gone and the test calls `controller.stepForward()` and `controller.skip()` itself (`TourHud.test.tsx`, second test). The words "Next steps and Skip ends" left its title.
- Delete both `onClick`s (or `onRestart`'s) and every unit test passes. The ticket asks for this component test by name.
- Small to fix, and the runtime script does click both buttons.

## Non-blocking

1. **A panel opened while beat 2 replays loses the pull-back** (new code, read, not run). `trackController.ts`: `pauseTourMove` saves only the current leg; `resumeTourMove` calls `startMove`, which sets `queuedAfterMotion = null`. Step back from beat 3, open a NEO or the list within 0.8 s, close it: the camera ends at Earth and the 12 s pull-back never plays. No test pauses during the first leg.
2. **Skip and the end still snap the layout** (`TourHud.tsx:323-324`, `setDistanceMode(defaultMode)` at once). Skip at beat 3 on the desktop far day jumps compressed to true. Ticket item 5 says eased. (First review's non-blocking 8, half fixed.)
3. **One flick can read the list and leave it** (`TourHud.tsx`, `decideTourWheel`). Passed-through wheel events never start the stillness window, so the momentum of the flick that reaches the bottom of beat 1's block steps to beat 2. Ticket: one gesture is one step. The test named "steps once at the end" tests one call with a boolean.
4. **Keyboard cannot scroll beat 1's block.** Arrows, Space and Page keys step the tour, and the block is not focusable. Tab to "More about NEOs" jumps to the bottom, so on a long day the middle rows are out of reach by sight. "Scroll for more ↓" is no help without a wheel or a finger.
5. **New fix code with no test**: `consumeTrailingScroll` (`tourController.ts`), the distance tween in `TourHud`, the listener wiring (`stopImmediatePropagation`, `[data-tour-overlay]`), the two CSS selectors in `SceneLoader.tsx`. Deleting any of them keeps the unit tests green.
6. **A circular import came with the de-duplication** (judgement): `TourHud.tsx` imports four helpers from `SceneHud.tsx`, which imports `useTourState` from `TourHud.tsx`. Move the helpers to their own module. `MODIFIER_ONLY_KEYS` is still in both.
7. **"Closest" is typed into `NeoViewHud.tsx`** (`tourMode && isClosest`), with its badge classes copied from `TourHud`. The ticket puts every tour string in `copy.tour.ts`, where the banned-word and spelling tests look.
8. **Timer ticks are silent now** (`updateSilent`). Nothing renders `beatElapsedSec` today, so it is safe; but `useSyncExternalStore` is handed a snapshot that changes without a notify, and ticket 02's captions, if they read elapsed time, will read stale values. Say so in a comment on `useTourState` or split the clock out of the state.
9. **Nits.** `overOverlay` is `true` when the target is not an Element (`undefined !== null`). Ctrl+wheel is now absorbed over open panels too, so browser zoom by wheel is blocked there. `measureEarthDisc` uses r/d, not the sphere's silhouette, so it reads a few percent small (both boxes still clear).

## The fix round's other named points

- **`stopImmediatePropagation` on a mount-once listener:** all six listeners are removed on cleanup; `TourHud` mounts before `SceneHud` and before the dynamic canvas, so the order holds. Nothing found beyond item 5.
- **Wheel behind open panels:** absorbed unless over `[data-tour-overlay]`, which both the list drawer and the NEO panel carry. Correct on reading.
- **`tourVisibility` for the Earth pip and ring labels:** the decision is in one place now. The hiding is still a CSS attribute selector in `SceneLoader.tsx`; `EarthPip.tsx` and `RulerLayer.tsx` were not edited.
- **`SceneHud.tsx` key handler:** removing the early return is safe; each case asks `tourInputOwner`, and the default returns while the tour runs.

## Files owned

All 22 source files in `master...guided-tour-01` are in "Files you own". `NeoViewLayer.tsx`, `EarthPip.tsx` and the rest of the do-not-edit list are untouched.

## Tests

- None loosened apart from B4. The banned-word change allows exactly the sentence the fix orders named, and adds a check that "danger" alone still fails. `tourVisibility.test.ts` changed `tour-caption` to `tour` with the behavior. The opening and track controller changes are named in the ticket's Comments.
- The 8 new tests: 7 fail without their code (beat-4 card, four wheel and swipe helper tests, replay from Earth, one-NEO close day). The helper tests do not fail if the listener stops calling the helpers. "default pull-back in at most 6 seconds" passes without the fix round: it restores older coverage, which is fine.

## Words a visitor reads

- The Potentially hazardous note now carries the glossary's content, calm and American. `GLOSSARY.md:52` has "..., not a danger on the day shown"; the note makes it two sentences, as the fix orders asked.
- "Distances compressed DRAWN" is `master`'s words. A kid gets no hint of what "compressed" means during the tour (principle 6); the longer `master` lines are all in the hidden HUD.
- "lunar distances" is still unexplained (user's call), and Next still reads aloud as "Next Scroll or press Next".
- "Scroll for more", "and 2 more", "Closest": plain.

## Keyboard, reduced motion, no WebGL

- Keyboard: Skip and Next come first, Tab does not step, Space on a focused button stays the button's, Esc closes a panel before it skips. Problems: item 4, and focus still drops to the page after Skip or "Start the tour again".
- Reduced motion: no timed advance, no first step, layout and camera set at once (code, tests, one shot per size). No issue found.
- No WebGL: unchanged in this round. One runtime check, no component test.

## Merge danger

- **One-way door: none.** Agreed: no `NEXT_PUBLIC_` variable, no key, nothing newly stored, no deploy config; the `busy` fixture sits behind the existing production guard. `git revert` undoes it.
- **Blast radius: every visitor.** The app has one screen. This changes its first load, all wheel, touch and key input until the tour ends, which HUD parts show, the NEO view card, and the track controller used afterward. Matches the builder's report and the ticket's Comments.

## The first review's findings

| First review | Now |
| --- | --- |
| B1 compressed view unlabeled | **Fixed.** Label on screen, test fails without it |
| B2 beat 1's list not scrollable, phone cut off | **Fixed** for wheel and cue; left: items 3 and 4, phone touch scroll not shown |
| B3 hazardous sentence alarms | **Fixed** |
| B4 wheel reaches zoom behind a panel | **Fixed** (helper tested; wiring checked at runtime) |
| B5 runtime box ticked for unmade checks | **Not fixed** (B2, B3) |
| B5 weak checks: zero-NEO, fixed disc numbers, wheel on `window` | Fixed |
| 1 "Next steps and Skip ends" tests only a helper | **Worse** (B4) |
| 1 listeners, swipe rule, apply effect, light durations untested | Partly: durations and swipe helper tested; listeners and effect not |
| 1 "state after skip equals free exploration" untested | Not fixed |
| 1 "reads nothing stored" vacuous | Fixed (weakly: a guarded `window.sessionStorage` read would slip past) |
| 1 `showEarthLabel` read by nothing | Fixed |
| 2 changed tests not named | Fixed |
| 3 dead `tourInputOwner` checks in `SceneHud` | Fixed |
| 3 `opening.ts` `void _input`, unreachable `playPullback` branch | Not fixed |
| 4 duplicated helpers | Mostly fixed, brings item 6 |
| 4 third `?fixture=` loader in `SceneLoader` | Not fixed; it grew a `busy` day |
| 5 visibility decided in two places | Fixed |
| 6 live region present at mount | Fixed (not heard by anyone) |
| 6 beats 2, 3, 5 silent; beat 4 inserted with its region; focus dropped | Not fixed |
| 7 "lunar distances"; Next's spoken name | Not fixed |
| 8 layout jumps between beats | Partly (item 2) |
| 8 "View from here" during beats 1 to 3 gives no card | Not fixed (code unchanged) |
| 9 re-render every frame | Fixed (see item 8) |

The builder was told to fix each non-blocking finding or say why not. I saw no reason given for the ones marked "Not fixed" in the ticket's Comments or the README.
