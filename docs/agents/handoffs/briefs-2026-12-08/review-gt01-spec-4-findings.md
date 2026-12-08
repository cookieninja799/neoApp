# Fourth spec review: guided tour 01 (`guided-tour-01` at `0197512`, code at `96e356c`)

**Verdict: passes. No blocking findings.**

Read through git only (`git --no-pager diff master...guided-tour-01`, `git --no-pager diff e47b390 guided-tour-01`, `git --no-pager show guided-tour-01:<path>`). No source was edited, no server was started, and no build or test suite was run. All PNGs named in `docs/plans/guided-tour/runtime-checks/2026-12-07-ticket-01/README.md` were extracted and opened.

Quoted, not rerun, from the builder's report:
- "Tests: 54 files, 602 passing. Runtime check at 96e356c: 249 passed, 0 failed, 1 not applicable (no marker is on screen at beat 1). Not run at runtime: a screen reader, a double tap, a real device, GPU or trackpad, and a marker at beat 1 on the close day."
- "./wf check: plans, agents, typecheck, lint and test pass. The build step (npm run build, Turbopack) fails here only because node_modules in this worktree is a symlink to a folder outside it. npx next build --webpack passes."

---

## 1. Third-round findings (both axes) and earlier open items

### Spec round 3 (`review-gt01-spec-3-findings.md`)

| Finding | Status | Notes |
| --- | --- | --- |
| **B1.** Input matrix reports unpressed inputs; box ticked | **Fixed** | `check.mjs` runs all 60 desktop rows (5 beats × 12 inputs) and 70 phone rows (5 beats × 14 inputs, real CDP touch swipes), logging `window.__lastInputAt` and `window.__tourLog`; all 130 pass in `output.txt`. |
| **B2.** Phone touch-scroll and desktop wheel set `scrollTop` themselves | **Fixed** | `check.mjs` uses real CDP touch swipe (`swipe(page, -90, ...)`, `scrollTop 0 -> 75`) and real `page.mouse.wheel(0, 100)` (`scrollTop=100`), reading after settling. |
| **B3.** Desktop beat 1 cuts off every NEO's size line | **Fixed** | `truncate` removed from `TourHud.tsx`; rows wrap cleanly with distance, estimated diameter, `(estimated)` and `NASA` tag whole on desktop and phone (`gt01-desktop-{far,close,busy,stored}-beat1.png`). Tested in `TourHud.test.tsx`. |
| **B4.** "View from here" / double tap during beats 1–3 cancel the view | **Fixed** | `TourHud.tsx` calls `controller.skip({ keepNeoView: true })`; `applyTourTransition` calls `trackCtrl.cancelTourMove()` and keeps the view and camera. Tested in `TourHud.test.tsx` and `[view-from-here desktop far beat 1..3]`. |
| **Other 1.** False/wrong README lines ("busy 2..12", "27 PNGs", 40 px gap, pinch unit-test claim, 5 break-it proofs) | **Fixed** | README rewritten from `check.mjs` and `output.txt`; all 22 `output-break-*.txt` files committed. |
| **Other 2.** Failed keyboard scroll timing (`output.txt` L28) | **Fixed** | `waitScroll` waits for scroll to start and settle; `[list desktop busy]` passes (`scrollTop=80`). |
| **Other 3.** Phone pills say "LD" with no gloss | **Fixed** | `SceneLabels.tsx` spells out `"lunar distances"` on phones during the tour (`short = phone && tourController.getState().phase === "ended"`), returning to `"LD"` after. |
| **Other 4.** Enter on a marker at every beat; beat 3 `sr-only` focus | **Fixed** | `SceneLabels.tsx` `keepMarkersFocusable` keeps on-screen markers in the tab order at every beat (including beat 4) and shows the focused marker's pill with a focus ring (`focusedPillOrigin` flips left at the right edge). |
| **Other 5.** Ordered tests not written (flick, listener wiring, tween loop, keyboard scroll, focus restore, phone Skip, real `TourHud` buttons) | **Fixed** | Covered by `tourInputListeners.test.ts`, `TourHud.test.tsx`, `TourHud.controls.test.tsx`, and `SceneHud.tour.test.tsx`. |
| **Other 6.** Checks weaker than their names (`centerX`, L14 flick flight, phone reduced-motion Earth label) | **Fixed** | `check.mjs` checks Earth's drawn disc and flick flight duration across frames (`>= 1000 ms`). |
| **Other 7.** Potentially hazardous 3 sentences | **Left** | Stands per `fix-gt01-2.md` and takeover brief; Comment corrected from "two" to "three". |
| **Other 8.** `opening.ts` `playPullback: Boolean(input && false)` | **Fixed** | Dead branch and `playPullback` removed from `opening.ts` and `trackController.ts`. |
| **Other 9.** Phone compress paths (step back 4→3, Skip during beat 5) lack 1.4 s wait | **Fixed** | `retargetLayoutTween` preserves `delayRemainingSec`; tested in `TourHud.test.tsx` and `[phone-compress ...]` with shots. |
| **Other 10.** `master` phone leave-NEO-view shot missing | **Fixed** | `shots-master/master-phone-leave-neo-view-t{300,1000,2000,4000}.png` and `output-master.txt` committed. |

### Standards round 3 (`review-gt01-standards-3-findings.md`)

| Finding | Status | Notes |
| --- | --- | --- |
| **B1.** Desktop beat 1 cuts off sizes | **Fixed** | Same as Spec B3. |
| **B2.** "View from here" / double tap cancel view | **Fixed** | Same as Spec B4. |
| **B3.** Skip still cuts the layout | **Fixed** | `layoutSettling` is set in `ENDED` in `tourController.ts`, and `SceneHud.tsx` gates `DistanceModeControl` on `!tour.layoutSettling`, preventing any one-render mount snap. Verified in `SceneHud.tour.test.tsx` and `[skip-layout ...]`. Phone blank screen cause proved (`shots-break-leave-delay/gt01-phone-far-skip-from-beat4-t1000.png`). |
| **B4.** Runtime evidence claims unmade checks | **Fixed** | Same as Spec B1/B2/Other 1. |
| **B5.** Removed `"Start the tour again"` assertion | **Fixed** | Restored in `TourHud.test.tsx`. |
| **NB 1.** `SceneLoader.tsx` `useSceneState()` re-renders whole page every frame | **Fixed** | `useSceneState()` removed from `SceneLoader.tsx`. |
| **NB 2.** Invisible focus stops at beat 3; beat 4 markers | **Fixed** | Same as Spec Other 4. |
| **NB 3.** Wheel dead over top of beat 1's card | **Fixed** | `tourInputListeners.ts` `beat1ScrollBoxFor` + `scroll-list` action, tested in `tourInputListeners.test.ts` and `[list desktop busy]`. |
| **NB 4.** "LD" with no gloss on phone pills | **Fixed** | Same as Spec Other 3. |
| **NB 5.** Compressed label leaves early on step back 2→1 | **Fixed** | `drawnCompressed` in `tourVisibility.ts` keeps the label until the picture is true and holds beat 1's block until then. |
| **NB 6.** `opening.ts` `playPullback` leftover | **Fixed** | Same as Spec Other 8. |
| **NB 7.** Duplicate `useTourState` in `SceneHud.tsx` | **Fixed** | Extracted to `src/lib/scene/useTourState.ts`. |
| **NB 8.** Missing ordered tests | **Fixed** | Same as Spec Other 5. |
| **NB 9.** Nits (scroll `div` aria-label/role; `tourVisibility.test.ts` `showArrivalLabels`) | **Left** | Left as instructed by takeover brief. |

### Earlier round 1 & 2 items listed as open in round 3
- Next during beat 4's flight (needs `NeoViewLayer.tsx`), beats 2/3/5 silent in live region, `"1/29th as wide as the full Moon"`, `"Distances compressed DRAWN"`, close fixture compressed at 1280×800, thin Moon's-orbit line / `"Moon · 1 LD"` cut on far phone shots: all **Left** as instructed by the takeover brief.

---

## 2. Takeover brief (`takeover-gt01-opus.md`), order by order

- **Blocking 1 (Evidence redone from nothing):** Met. Unticked other boxes, deleted old evidence, rewrote `check.mjs`, retook all shots at `96e356c`, committed 22 break outputs, honest "What was not seen".
- **Blocking 2 (Desktop beat 1 size wrap + no-truncate test + shots):** Met.
- **Blocking 3 ("View from here" / double tap keeps view + tests + shots):** Met.
- **Blocking 4 (Skip layout tween flag before first `ended` render + real-tree test + 100 ms sampler + phone blank screen cause):** Met.
- **Blocking 5 (Restore `"Start the tour again"` assertion):** Met.
- **Non-blocking fix orders (12 items):** All met (phone "lunar distances" pills, Enter on markers at every beat + visible focused pill, wheel over beat 1 heading, `SceneLoader.tsx` re-render fix, `opening.ts` cleanup, `useTourState.ts` extraction, all ordered tests, phone compress paths, compressed label on 2→1 step back, `master` phone leave-NEO-view shot, README honesty, `check.mjs` check strength).
- **Leave items:** All left and reported in ticket Comments.

---

## 3. Acceptance items (`01-tour-frame-and-beat-1.md`)

- **Tests first, seen failing:** Pure module, copy, input-listener, label-focus, control-mount, and `TourHud` tests are all present and cover the takeover fixes. (Self-reported TDD order cannot be verified post-hoc; **would tick**.)
- **Existing tests changed and named:** `opening.test.ts`, `trackController.test.ts`, `tourVisibility.test.ts`, `TourHud.test.tsx`, `tourInputListeners.test.ts` are all named with reasons in Comments. **Would tick.**
- **Seen beside the prototype:** Verified against `full-proto-a-1280_06-replay.png`, `full-proto-a-1280_07-esc-skip.png`, `full-master-open-1280_02-t15.png`, `full-proto-a-390_01-t5.png`, and `full-master-390_02-t15.png`. **Would tick.**
- **Runtime check:** Already ticked by `gt01-opus`; verified against `check.mjs`, `output.txt`, `output-break-*.txt`, and all opened PNGs. **Holds.**
- **Keyboard and screen reader:** Tab order (title card row → Skip → Next), Tab never steps, live region speaks beat 1 once, names are a real `<ol>` with no buttons, Enter on markers at beats 2–4 (0 markers on screen at beat 1 on far day). Screen reader not run (noted). **Would tick.**
- **Phone form:** Intro above and list below Earth's disc (3 whole rows), 44 px Skip and Next on bottom edge, real CDP swipes step both ways, touch scroll works on list, pinch ignored. **Would tick.**
- **Vision tension 1:** Beat 1 shows what passes today, how close and how big from the first frame; auto-steps once at ~5 s (4,867 ms in `output.txt`), not after input, not under reduced motion. **Would tick.**
- **Vision tension 3:** Beat 1 teaches only the glossary description, lunar-distance gloss, today's objects/numbers, and links out to NASA (`More about NEOs`). **Would tick.**
- **`./wf check` passes:** Reported passing for `plans`, `agents`, `typecheck`, `lint`, and `test` (54 files, 602 tests), with `npx next build --webpack` passing (`npm run build` Turbopack fails only on symlinked `node_modules`). **Would tick** (subject to Coordinator's `./wf check` on `master`).

---

## 4. Runtime check evidence (`README.md`, `check.mjs`, `output.txt`, break outputs, PNGs)

- **Every PNG named in `README.md` was extracted and opened:** All 58 PNGs in `shots/`, plus `shots-break-leave-delay/gt01-phone-far-skip-from-beat4-t1000.png` and `shots-master/master-phone-leave-neo-view-t{1000,4000}.png`. Every README description matches what is visible in the PNGs and recorded in `output.txt`.
- **`check.mjs` checks:** Rewritten to read `window.__tour`, `window.__scene`, and DOM geometry from outside, waiting for settled cameras/scrolls and attributing inputs by `Event.timeStamp`. All 22 `output-break-*.txt` files match the README's break table.
- **Builder-named gaps:**
  - *10 checks not broken on their own:* **Acceptable for this ticket** — covered by unit/component tests or directly visible in the opened PNGs and `output.txt`.
  - *Desktop frames 0.3–0.9 s apart under SwiftShader (so `end-mode-beats` did not fail on far desktop, though it failed on close desktop and phone):* **Acceptable for this ticket** — `SceneHud.tour.test.tsx` proves `DistanceModeControl` cannot mount during the tween, and the Skip sampler still caught `end-mode-skip` and `skip-mount` on desktop.

---

## 5. Beside the prototype (`prototype-scale` at `5b93cef`)

- **Desktop beat 1 (`gt01-desktop-far-beat1.png` vs `full-proto-a-1280_06-replay.png`):** Earth is larger (~678 px vs ~562 px) and clearly the subject. The single left card is far calmer than the prototype's four panels, and every NEO row wraps cleanly with its distance, estimated diameter, `(estimated)` and `NASA` tag. Minor remaining rough edge: the thin horizontal Moon's-orbit line crosses behind Earth with no label until later beats.
- **Phone beat 1 (`gt01-phone-far-beat1.png` vs `full-proto-a-390_01-t5.png`):** Much better than the prototype's phone opening; Earth is large and centered between the intro above and 3 whole NEO rows below, with 44 px Skip/Next buttons. On `busy`/`stored` days the `Potentially hazardous` note and `More about NEOs` link sit below the 3-row scroll fold, cued by `"Scroll for more ↓"`.
- **End of Skip (`gt01-desktop-far-skip.png` vs `full-master-open-1280_02-t15.png`):** Lands cleanly on `master`'s overview with `"Start the tour again"` (ticket 03 replaces `master`'s HUD with the dim line).

---

## 6. Strings a visitor reads (`src/lib/scene/copy.tour.ts`)

All visitor-facing strings are plain, calm, American-spelled, and pass `hasTourBannedWord`:
- `"What are NEOs?"`, description, `"A lunar distance is the distance from Earth to the Moon, about 384,400 km."`, `"Scroll for more"`, `"and N more"`, `"Closest"`, `"More about NEOs"`, `"Skip"`, `"Next"`, `"Scroll or press Next"`, `"Swipe up or tap Next"`, `"Start the tour again"`.
- **Potentially hazardous:** `"Potentially hazardous is NASA's classification of a NEO whose orbit comes close to Earth's and which is above a size threshold. It describes the orbit over the long term. It is not a danger on the day shown."` Matches `GLOSSARY.md:52` in meaning and calm tone; ruled standing in `fix-gt01-2.md`.

---

## 7. `Decided without the user:` lines (`01-tour-frame-and-beat-1.md`)

All earlier `Decided without the user:` lines were already judged appropriate in round 3. All new takeover lines pass the product-question test (`docs/agents/workflow.md`) as the builder's to decide:
- Beat 1 row wrapping (settled by ticket item 4 and Vision 3).
- "View from here" / double tap keeping the view (settled by spec and `fix-gt01-1/2`).
- `layoutSettling` flag and `NEO_VIEW_MOVE_SEC` wait on leave paths (follows existing ease pattern; easy to walk back).
- Focused marker pill flipping left at right edge (follows viewport-bounds pattern; easy to walk back).
- Phone pills spelling `"lunar distances"` during tour and `"LD"` after (ordered by `fix-gt01-2`).
- On-screen markers in tab order as `sr-only`, off-screen markers out (accessibility floor; easy to walk back).
- Wheel over beat 1's card scrolling the list while scrollable (natural scroll UX; easy to walk back).
- Compressed label following drawn layout and beat 1 waiting on step back 2→1 (prevents overlap/mislabeling; easy to walk back).
- On a phone's stored day, lunar-distance gloss moving to the end of the list under Earth (forced by stored-day notice height + never-over-Earth rule; easy to walk back).
- Scroll/swipe step timed by `Event.timeStamp` (internal debounce accuracy fix).
- New files (`TourControls.tsx`, `tourInputListeners.ts`, `useTourState.ts`, tests) and `opening.ts` cleanup (code structure).

---

## 8. Files owned and tests

- All `src/` files changed are within "Files you own" (plus clean splits `TourControls.tsx`, `tourInputListeners.ts`, `useTourState.ts`, and new tests). None of the do-not-edit files (`track.ts`, `TrackLayer.tsx`, `RulerLayer.tsx`, `NeoViewLayer.tsx`, `SceneCanvas.tsx`, `rulerController.ts`, `space.ts`, `copy.ts`, rock files, `spec.md`) were modified.
- No test was weakened or removed; the round-3 removed assertion was restored, and all test changes are named in Comments.

---

## 9. `master` `668ea4f` and `merge-tree`

- `git --no-pager merge-base --is-ancestor 668ea4f guided-tour-01`: **yes** (`668ea4f` is an ancestor of `guided-tour-01`).
- `git --no-pager merge-tree 373e84ae460e43f449fde23651cc0ebb2f8c591c master guided-tour-01`: **no conflicts**, no file changed in both.
