# Standards review: guided tour 01 (`replay-gt01-fable` at `3e14452`)

Trial replay of guided-tour 01 by builder `gt01-fable` (Claude Fable 5.2), continuing from `e47b390` against `master` (merge base `373e84a`; builder's code at `e87e611` and `f6abcf7`, runtime evidence at `4383d18` and `3e14452`). Read through git only (`git --no-pager diff`, `git --no-pager show`), plus opening the runtime-check PNGs named in `README.md`. No source edited, nothing committed, no server or build run.

Quoted from the builder, not rerun: "`./wf check` passes with 617 tests (51 files) and the build; runtime checks 199 of 199 pass in one full run; Runtime check box left unticked because two parts were not made as written."

**Result: passes. No findings** (0 blocking, 0 non-blocking).

The evidence problem of rounds 1 to 3 is fixed. The runtime-check folder was redone from nothing, `check.mjs` uses real browser inputs and writes only inside its own folder, `README.md` matches `output.txt` and the inspected PNGs, five broken-code passes are committed in `broken/`, and the Runtime check box is honestly left unticked with the two unmet parts named.

---

## Third review findings, one by one

### Standards review 3 (`review-gt01-standards-3-findings.md`)

| Finding | Status | Notes |
| --- | --- | --- |
| **B1.** Desktop beat 1 cuts off every NEO's size | **Fixed** | `truncate` removed in `TourHud.tsx`. Name and distance/size lines wrap on desktop and phone; test in `TourHud.test.tsx` asserts no truncating class or style; `desktop-far-beat1.png` and `desktop-stored-beat1.png` show whole sizes and `NASA` tags. |
| **B2.** "View from here" and double tap during beats 1 to 3 cancel the view | **Fixed** | `bindTourToNeoView` in `TourHud.tsx` calls `controller.skip({ keepNeoView: true })` on newly set `neoViewTarget` during beats 1–3; `applyTourTransition` calls `trackCtrl.cancelTourMove()` and keeps `neoViewTarget` without easing to Today. Tested in `TourHud.test.tsx` (including real `NeoPanel` button) and runtime `view` section (`desktop-far-beat2-view-from-here-kept.png`). |
| **B3.** Skip still cuts the layout | **Fixed** | `tourController.ts` sets `exitSettling: !plan.reducedMotion` in the same `end()` transition as `phase: "ended"`. `SceneHud.tsx` sets `distanceModeReady = !tour.exitSettling`, keeping `DistanceModeControl` unmounted on the first `ended` render until `exitSettled()`. Tested on `SceneHud` in `TourHud.test.tsx` and sampled every 100 ms in `check.mjs` (`skip`); `broken/pass-C.txt` and `broken/shots-pass-C/phone-far-skip-from-beat4-400ms.png` confirm the phone blank-screen cause. |
| **B4.** Runtime evidence claims checks that were not made | **Fixed** | `check.mjs` rewritten from nothing; uses `Input.dispatchTouchEvent` and `page.mouse.wheel`; `matrix` resets to beat N before each input; `centerX`/disc gap asserted; flick flight compared against Next; 5 broken-code passes in `broken/`; `README.md` matches `output.txt` and PNGs; Runtime check box left unticked. |
| **B5.** Removed assertion `expect(endedHtml).toContain("Start the tour again")` | **Fixed** | Restored in `TourHud.test.tsx` ("places Skip and Next buttons first..."). |
| **NB 1.** Whole page re-renders every frame (`SceneLoader.tsx:185`) | **Fixed** | `useSceneState()` removed from `SceneLoader.tsx`. |
| **NB 2.** Invisible focus stops at beat 3; Enter on a marker at beats 1 and 4 | **Fixed** | `placeFocusOnlyLabels` in `SceneLabels.tsx` keeps on-screen markers in Tab order during beats 1, 3, 4, 5 (`sr-only` unfocused, visible pill with focus ring when focused). |
| **NB 3.** Wheel dead over the top of beat 1's card | **Fixed** | `tourListeners.ts` (`beat1ListFor`, `decideTourWheel`) scrolls the list when wheeling over the card's heading/description until the list reaches its end. Tested in `tourListeners.test.ts` and `check.mjs` (`list`). |
| **NB 4.** "LD" with no gloss on screen on phones | **Fixed** | `SHORT_DISTANCE_GLOSS` added in `copy.tour.ts` and shown on phones while name pills show during the tour (`showShortDistanceGloss` in `tourVisibility.ts`), with `Decided without the user:` line. |
| **NB 5.** Compressed label leaves early on step back to beat 1 | **Fixed** | `input.beatId !== "intro"` removed in `tourVisibility.ts`; tested in `tourVisibility.test.ts`. |
| **NB 6.** `opening.ts` `playPullback: Boolean(input && false)` | **Fixed** | `playPullback` removed from `OpeningPlan` and `planOpening`; `trackController.ts` `open()` updated; `opening.test.ts` updated and named in Comments. |
| **NB 7.** Duplicate `useTourState` in `SceneHud.tsx` | **Fixed** | Extracted to `src/lib/scene/useTourState.ts`; imported by `SceneHud.tsx`, `SceneLoader.tsx`, and `TourHud.tsx`. |
| **NB 8.** Missing ordered tests | **Fixed** | `tourListeners.test.ts` tests listener wiring, one flick, wheel over heading, keyboard scroll, swipes, pinch. `TourHud.test.tsx` tests `TourHud`'s own `onNext`/`onSkip`/`onRestart`, focus restore, distance tween loop, and phone Skip from beat 1. |
| **NB 9.** Nits (`tourVisibility.test.ts` beat 3 `showArrivalLabels`, `div` with `aria-label`) | **Left** | Left as ordered in the brief. |

### Overlapping spec review 3 (`review-gt01-spec-3-findings.md`) and earlier open findings

- Spec B1 (input matrix), B2 (phone touch-scroll), B3 (desktop beat 1 size), B4 ("View from here"): all **fixed** as above.
- Spec other 1 (README falsehoods), 3 ("LD" gloss), 4 (Enter on marker), 5 (missing tests), 6 (weak checks), 8 (`opening.ts`), 9 (phone compress paths on step back 4→3 and Skip during beat 5), 10 (`master` phone leave shot): all **fixed**.
- Spec other 7 (Potentially hazardous 3 sentences): Comment corrected to "three" as ordered; wording stands per `fix-gt01-2.md`.
- Earlier open items from rounds 1–2 (`playPullback`, `useTourState` cycle, re-renders in `SceneLoader`, `tourVisibility` beat 1 compressed label, `TourHud` button tests): all **fixed**.

---

## Brief orders (`replay-gt01-fable.md`), order by order

| Order | Met? |
| --- | --- |
| 1. Redo evidence from nothing; untick boxes | **Yes** (Runtime check left unticked honestly; old PNGs/scripts replaced) |
| 2. Desktop beat 1 size lines wrap; test + 4 shots | **Yes** (`TourHud.tsx`, `TourHud.test.tsx`, `beats` shots) |
| 3. "View from here" & double tap keep view; comment + tests + runtime | **Yes** (`TourHud.tsx`, `trackController.ts`, `TourHud.test.tsx`, `view` section) |
| 4. Skip layout `exitSettling` before first `ended` render; `SceneHud` test + runtime + phone blank-screen cause | **Yes** (`tourController.ts`, `SceneHud.tsx`, `TourHud.test.tsx`, `skip` section, `broken/pass-C.txt`) |
| 5. Put back `"Start the tour again"` assertion | **Yes** (`TourHud.test.tsx`) |
| Non-blocking: phone "LD" gloss, Enter on marker + focus ring, wheel over beat 1 top, `SceneLoader` re-renders, `opening.ts`, `useTourState`, missing tests, phone compress paths, beat 1 compressed label, `master` phone leave shot, README & weak checks | **Yes** (all fixed and tested) |
| Leave list (hazardous Comment count, nits, silent live beats, `master` strings, close fixture, Moon orbit/edge cut, Next during beat 4 flight) | **Yes** (Comment updated to "three"; rest left untouched) |
| `Decided without the user:` lines | **Yes** (all 9 decisions logged in ticket Comments) |
| Evidence rules (real touch/wheel/waits, full matrix, broken-code runs, honest "What was not seen") | **Yes** |
| Limits (owned files only, `./wf check` quoted, no push/merge/landing) | **Yes** |

---

## New code (`e87e611`, `f6abcf7`), files, tests, strings, accessibility

- **New code quality:** Clean, single-purpose helpers (`tourListeners.ts`, `useTourState.ts`, `bindTourToNeoView`, `createTourDistanceTween`, `placeFocusOnlyLabels`). All 6 capture listeners in `tourListeners.ts`, `ResizeObserver`, `scroll`, `resize`, `visibilitychange`, `requestAnimationFrame`, `setTimeout`, and `bindTourToNeoView` are cleaned up on unmount.
- **`e87e611` & `f6abcf7` specifics:**
  - `scrollTime(atMs)` in `tourController.ts` uses `event.timeStamp` clamped with `Math.max(t, lastScrollMs)` so late-handled flick tails remain one step (`tourController.test.ts`, `tourListeners.test.ts`, `flick` section).
  - `watchNeoView()` in `createTourDistanceTween` (`TourHud.tsx`) detects `neoViewTarget` clearing via drag before a swipe-back step lands and holds `leaveMoveSec` for the remaining `NEO_VIEW_MOVE_SEC` (`TourHud.test.tsx`, `skip` section).
- **Files edited outside "Files you own":** None. All source edits are in owned files plus two clean extractions (`src/components/Scene/tourListeners.ts`, `src/lib/scene/useTourState.ts`) noted in ticket Comments.
- **Tests:** No test loosened or weakened. `opening.test.ts` updated from 3 to 2 tests for the removed `playPullback` field and named in Comments. Every new test asserts behavior that fails without its implementation.
- **Visitor strings:** American spelling ("lunar distances", "kilometers"), calm and plain. New `SHORT_DISTANCE_GLOSS` ("LD means lunar distances: 1 LD is from Earth to the Moon.") is clear for a layman or child.
- **Keyboard, reduced motion, no-WebGL:** Tab order, Enter on markers at all beats, keyboard list scrolling, reduced-motion cuts, and no-WebGL fallback are covered in code, unit tests, and `check.mjs`. (Open item noted by builder: under reduced motion on a phone, beat 2's still frame shows Earth's disc without a label.)

---

## Runtime checks (`2026-12-07-ticket-01/`)

- **Writes:** `check.mjs` writes only `shots/*.png` and `output.txt` (or `OUT` / `SHOTS_DIR`) inside `docs/plans/guided-tour/runtime-checks/2026-12-07-ticket-01/`.
- **Check integrity:** Phone touch scroll uses real CDP `Input.dispatchTouchEvent` (`touchDrag` in `lib.mjs`); desktop wheel uses real `page.mouse.wheel`; `matrix` returns to beat N and waits past the 0.4 s debounce before each input; `flick` compares against Next's flight; `reduced` no longer skips phone label reporting; `broken/pass-A.txt` through `pass-E.txt` confirm failures when behaviors are broken.
- **PNGs inspected against `README.md`:** `desktop-far-beat1.png`, `desktop-stored-beat1.png`, `phone-far-beat1.png`, `phone-busy-beat1.png`, `desktop-far-beat2-view-from-here-kept.png`, `phone-far-skip-from-beat4-400ms.png`, `desktop-far-end.png`, `phone-far-end.png`, `phone-far-reduced-beat2.png`, and `broken/shots-pass-C/phone-far-skip-from-beat4-400ms.png` all match their `README.md` descriptions and `output.txt`.
- **Builder-named gaps:** Matrix on far day only (not close day), post-end scroll not compared side-by-side against `master`, prototype comparison not run, no real phone/trackpad/screen reader. Leaving the Runtime check box unticked for these is accurate.

---

## Merge danger (`docs/agents/merge-danger.md`)

- **One-way doors:** None (no `NEXT_PUBLIC_`, no secrets, no database or stored user data, no deploy config).
- **Blast radius:** **every visitor** — controls the first frame, all wheel/touch/key input until the tour ends, "View from here" during the tour, HUD and label visibility, distance mode on exit, and `SceneLoader` render behavior.
