# Fourth standards review: guided tour 01

Branch `guided-tour-01` at `0197512` (code at `0eee961`, `4673431`, `dc68d04`, `96e356c`; runtime evidence at `0197512`) against `master` (merge base `373e84a`). Takeover alone: `git diff e47b390 guided-tour-01`.

Read through git only (`git --no-pager diff`, `git --no-pager show`), plus 14 committed PNGs from `docs/plans/guided-tour/runtime-checks/2026-12-07-ticket-01/shots/` extracted to scratch and opened. No source edited, nothing committed, no server or build run. Quoted, not rerun, from the builder's report: "Tests: 54 files, 602 passing. Runtime check at 96e356c: 249 passed, 0 failed, 1 not applicable (no marker is on screen at beat 1). Not run at runtime: a screen reader, a double tap, a real device, GPU or trackpad, and a marker at beat 1 on the close day." And: "./wf check: plans, agents, typecheck, lint and test pass. The build step (npm run build, Turbopack) fails here only because node_modules in this worktree is a symlink to a folder outside it. npx next build --webpack passes."

**Result: passes. No findings (0 blocking, 0 non-blocking).**

The runtime evidence now holds. The script (`check.mjs`) was rewritten from nothing, uses real inputs (`page.mouse.wheel`, CDP touch swipes, CDP wheel flicks with OS-like timestamps), attributes each matrix press by `Event.timeStamp` and `performance.now()`, waits for settled cameras and scrolls, asserts `centerX` and `layoutSettling` directly, and includes committed `output-break-*.txt` failure runs matching the README's break table.

---

## 1. Third standards review findings (and overlapping spec 3 / earlier open findings)

| Finding | Now | Notes |
| --- | --- | --- |
| **Standards 3 B1 / Spec 3 B3**: Desktop beat 1 cuts off every NEO's size | **Fixed** | `truncate` removed from `TourHud.tsx:632,642`; unit test in `TourHud.test.tsx` asserts no line-cutting class/style in `<ol>`; `gt01-desktop-far-beat1.png` and `gt01-desktop-stored-beat1.png` show whole sizes with `(estimated)` and `NASA`. |
| **Standards 3 B2 / Spec 3 B4**: "View from here" & double tap during beats 1–3 cancel the view | **Fixed** | `TourHud.tsx` calls `controller.skip({ keepNeoView: true })`; `applyTourTransition` calls `trackCtrl.cancelTourMove()` without clearing `neoViewTarget` or easing to Today; tested in `TourHud.test.tsx` and runtime `[view-from-here]` at beats 1–3 (`gt01-desktop-far-view-from-here-beat2.png`). |
| **Standards 3 B3 / Spec 2 B4**: Skip still cuts the layout | **Fixed** | `tourController.ts` sets `layoutSettling: true` in `ENDED` (same state as `phase: "ended"`); `SceneHud.tsx` gates `DistanceModeControl` on `!tour.layoutSettling`; tested in `SceneHud.tour.test.tsx` and runtime `[skip-layout]` per-frame sampler. Phone blank-screen cause identified and shown (`shots-break-leave-delay/` and `shots-master/`). |
| **Standards 3 B4 / Spec 3 B1–B2 / Round 1 B5 / Round 2 B3**: Runtime evidence claims unmade checks | **Fixed** | `check.mjs` rewritten from nothing; real wheel, real CDP touch swipe, 130-row input matrix (`[matrix desktop]` 60, `[matrix phone]` 70), real `centerX` & `NEO_VIEW_MOVE_SEC` checks, no `label === "phone" \|\|` skip; 25 break runs committed in `output-break-*.txt`; gaps listed in `README.md` "What was not seen". |
| **Standards 3 B5**: Removed assertion `Start the tour again` | **Fixed** | Restored in `TourHud.test.tsx:188`. |
| **Standards 3 NB1 / Round 1 NB9**: `SceneLoader.tsx` re-renders every frame | **Fixed** | `useSceneState()` removed from `SceneLoader.tsx`; replaced with `useTourState()`. |
| **Standards 3 NB2 / Spec 3 other 4**: Invisible focus stops at beat 3; Enter on a marker at every beat | **Fixed** | `keepMarkersFocusable` in `SceneLabels.tsx` runs at all beats (including beat 4); focused marker removes `sr-only` and places pill beside marker (`focusedPillOrigin`, flipping left at right edge); off-screen markers leave tab order; tested in `SceneLabels.focus.test.ts` and runtime `[keyboard]` beats 2–4 (`gt01-desktop-far-beat3-marker-focused.png`). |
| **Standards 3 NB3**: Wheel dead over top of beat 1's card | **Fixed** | `beat1ScrollBoxFor` + `overBeat1List` in `tourInputListeners.ts`; tested in `TourHud.test.tsx` and `tourInputListeners.test.ts`, plus runtime `[list desktop busy]`. |
| **Standards 3 NB4 / Spec 3 other 3**: "LD" pills with no gloss on phones | **Fixed** | `SceneLabels.tsx:208` sets `short = phone && tourController.getState().phase === "ended"`, so phone pills spell out "lunar distances" during the tour and revert to "LD" after. |
| **Standards 3 NB5 / Spec 2 other 1**: Compressed label leaves early on step back to beat 1 | **Fixed** | `tourVisibility.ts:67-74` uses `drawnCompressed` for both `showCompressedLabel` and `showIntroBlock: input.beatId === "intro" && !drawnCompressed`; tested in `tourVisibility.test.ts` and runtime `[compressed-label phone far step back 2->1]`. |
| **Standards 3 NB6 / Spec 3 other 8 / Round 1 NB3**: `opening.ts` `playPullback: Boolean(input && false)` | **Fixed** | `playPullback` and `OpeningInput` branch removed from `opening.ts` and `trackController.ts`. |
| **Standards 3 NB7 / Round 1 NB4 / Round 2 NB6**: Duplicate `useTourState` in `SceneHud.tsx` | **Fixed** | Extracted to `src/lib/scene/useTourState.ts`, imported by `TourHud.tsx`, `SceneHud.tsx`, `SceneLoader.tsx`. |
| **Standards 3 NB8 / Spec 3 other 5 / Round 2 NB5**: Ordered tests missing | **Fixed** | `tourInputListeners.test.ts` (wiring, flick, keyboard scroll), `TourHud.controls.test.tsx` (`TourHud`'s real `onNext`/`onSkip`/`onRestart`, phone Skip from beat 1, focus restore), `TourHud.test.tsx` (tween loop). |
| **Standards 3 NB9**: Nits (`div` without role, `showArrivalLabels` at beat 3) | **Left (per brief)** | Explicitly left per `takeover-gt01-opus.md` "Leave". |
| **Spec 3 other 9**: Phone compress paths (4->3, Skip in beat 5) | **Fixed** | `leaveDelay` in `applyTourTransition` + `retargetLayoutTween` wait `NEO_VIEW_MOVE_SEC`; tested in `TourHud.test.tsx` and runtime `[phone-compress]`. |
| **Spec 3 other 10**: `master` phone leave NEO view shot | **Fixed** | Shot in `shots-master/master-phone-leave-neo-view-t*.png`. |
| **Round 1 NB6**: Beats 2, 3, 5 silent in live region | **Left (per brief)** | Explicitly left per `takeover-gt01-opus.md` "Leave". |

---

## 2. `takeover-gt01-opus.md` order by order

- **Blocking 1 (Evidence redone from nothing):** Met. Old README, `output.txt`, `check.mjs`, and shots replaced; 249 passed, 0 failed, 1 NOT-APPLICABLE.
- **Blocking 2 (Desktop beat 1 size wrapping + test + shots):** Met.
- **Blocking 3 ("View from here" / double tap during beats 1–3 + test + runtime):** Met.
- **Blocking 4 (Skip layout settling before first `ended` render + real tree test + runtime sampler + phone blank-screen cause):** Met.
- **Blocking 5 (Restore `Start the tour again` assertion):** Met.
- **Fix in the same round (all 12 items):** All met (phone "lunar distances", marker focus/Enter at every beat + visible pill, wheel over beat 1 heading, `SceneLoader` `useSceneState` removed, `opening.ts` `playPullback` removed, `useTourState` extracted, missing tests added, phone 4->3 and beat-5 Skip delays, `drawnCompressed` visibility fix, `master` phone leave shot, README tick-honesty fixes, stronger `centerX`/reduced-motion/`flick` checks).
- **Leave items & `Decided without the user:` lines:** All followed and documented in the ticket's Comments.

---

## 3. Takeover diff inspection (`e47b390..guided-tour-01`)

- **Timing scroll/swipe by `Event.timeStamp` (`dc68d04`):** `tourController` singleton uses `performance.now()` (same clock as `Event.timeStamp`), and `allowScrollStep(atMs)` falls back to `now()` when `atMs` is absent. Slow frames no longer split one flick.
- **Focused marker pill flipping left (`96e356c`):** `focusedPillOrigin` in `SceneLabels.tsx` flips to `marker.x - 10 - pill.width` when the right side would overflow `viewport.width`, and clamps `y` within `viewport.height`. Tested in `SceneLabels.focus.test.ts`.
- **Off-screen markers & phone stored-day gloss (`4673431`):** `keepMarkersFocusable` hides off-screen/behind-camera markers (`hideNeoLabel`, removing from tab order). `earthDiscTopPx` and `placeLunarGloss` measure `intro.getBoundingClientRect().bottom` before paint (`useLayoutEffect`) and move `LUNAR_DISTANCE_GLOSS` to the end of the list when it would overlap Earth's drawn disc (`gt01-phone-stored-beat1.png`).
- **Phone Skip from beat 4 (`0eee961`):** `applyTourTransition` + `retargetLayoutTween` wait `NEO_VIEW_MOVE_SEC` (1.4 s) before compressing, and `layoutSettling` holds `DistanceModeControl` until the tween finishes.
- **No duplicated helpers, dead code, or uncleaned listeners:** `attachTourInput` detaches all 6 capture listeners; `TourHud` cleans up `rAF`, `visibilitychange`, `resize`, `ResizeObserver`, and `setTimeout`.

---

## 4. Files, tests, strings, accessibility, runtime check, and merge danger

- **Files:** Every source file in `master...guided-tour-01 -- src/` is within the ticket's "Files you own" (`TourControls.tsx`, `tourInputListeners.ts`, and `useTourState.ts` are clean splits from `TourHud.tsx` and `tourController.ts`). Do-not-edit files (`track.ts`, `TrackLayer.tsx`, `RulerLayer.tsx`, `NeoViewLayer.tsx`, `SceneCanvas.tsx`, `rulerController.ts`, `space.ts`, `copy.ts`, rock files) are untouched.
- **Tests:** No test loosened or removed. The `longSize` test in `TourHud.test.tsx` (`estimatedDiameterMeters: { min: 1234, max: 2760 }`) now has a real long size and fails if any line-cutting class/style is present in `<ol>`.
- **Visitor strings (`copy.tour.ts`):** All American spelling, calm tone, plain wording.
- **Keyboard, reduced motion, no-WebGL:** Covered in `TourHud.controls.test.tsx`, `tourInputListeners.test.ts`, `SceneLabels.focus.test.ts`, `tourController.test.ts`, and runtime checks (`[keyboard]`, `[reduced]`, `[no-webgl]`).
- **Runtime check (`check.mjs`, `output-break-*.txt`, PNGs):**
  - `check.mjs` writes only `shots/` (or `shots-<label>/`) and `output.txt` (or `output-<label>.txt`) inside its own folder.
  - Break outputs (`output-break-*.txt`) match the README's break table, and the two breaks that did not fail (`end-mode`, `pinch-steps`) and the checks not broken on their own are recorded honestly.
  - Opened PNGs (`gt01-desktop-far-beat1.png`, `gt01-desktop-stored-beat1.png`, `gt01-phone-far-beat1.png`, `gt01-phone-busy-beat1.png`, `gt01-phone-stored-beat1.png`, `gt01-desktop-far-beat3.png`, `gt01-phone-far-beat3.png`, `gt01-phone-far-beat4.png`, `gt01-desktop-far-beat5-end.png`, `gt01-desktop-far-skip.png`, `gt01-desktop-far-beat3-marker-focused.png`, `gt01-desktop-far-view-from-here-beat2.png`, `gt01-desktop-no-webgl.png`, `gt01-desktop-empty-beat1.png`) all match their README descriptions.
  - Builder-named gaps (sparse desktop SwiftShader frames 0.3–0.9 s apart, no screen reader, no double tap at runtime, no real device/GPU/trackpad, no beat 1 marker on close day) are accurately stated in `README.md` "What was not seen".
- **Merge danger (`docs/agents/merge-danger.md`):**
  - **One-way doors:** None (no deploy config, no `NEXT_PUBLIC_` or committed key, no database/migrations/stored user data, no `master` history rewrite).
  - **Blast radius:** **every visitor** (opening Earth frame, all wheel/touch/key input routing during the tour, HUD and label visibility, "View from here" exit, and exit distance mode into free exploration). Matches the builder's report.

DONE standards-review gt01-standards-4: passes
