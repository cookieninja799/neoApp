# Spec review: connected-system ticket 07 (`connected-system-07`)

Reviewed branch `connected-system-07` at `f224d6a` against base `aee7a99`.
Spec sources: `docs/plans/connected-system/issues/07-view-from-a-neo.md` (read from `connected-system-07`), `docs/plans/connected-system/spec.md` (Slices 2, 5, 9, 10, Testing Decisions, Seam 2), `docs/agents/handoffs/briefs-2026-12-06/rereview-cs02-standards-findings.md`, and `docs/VISION.md`.
No source edited, no build or server started; `./wf check` was reported passing by the builder on `f224d6a` (26 files, 290 tests).

## Verdict

No blocking findings. All requirements in ticket 07 and its carried findings from ticket 02 are met.

## Item-by-item check

1. **Finding 1 — NEO view pose in `src/lib/scene/track.ts` and tests in `src/lib/scene/track.test.ts`:**
   - `buildNeoViewStop` sets `lookAt` via `computeViewLookAt` (a little below `neoCenter` so the rock rides at `DEFAULT_NEO_VIEW_CENTER_Y = 0.5` in NDC, clear of the bottom HUD), computes `viewingScale` via `computeViewingScale` (exact sphere silhouette for `DEFAULT_NEO_VIEW_SHARE = 1/3`, capped so the drawn front stays clear of `near`), and derives `near` from `frontDepth = standOff - neo.radius` (`DEFAULT_NEO_NEAR_FRONT_FRACTION = 0.5`).
   - `track.test.ts` tests via independent 4000-point sphere sampling (`projectSphere`) at `1280x800` and `390x844` for both `FAR_DAY` and `CLOSE_PASS_DAY` (via `toTrackInput(mapNeosToSpace(day), aspect)`) that `allInFront` is true, projected center is inside the viewport, and `shareOfShorterSide` is within `1/3 ± 0.01`.
   - `track.test.ts` rewrites the "never clips the rock at a NEO view" test to measure `centerDepth` and `frontDepth = centerDepth - neoRadius * viewingScale` along the look axis and assert `0 < near < frontDepth` and `near <= frontDepth * 0.9`.
   - `DEFAULT_NEO_NEAR_STANDOFF_FRACTION` was renamed to `DEFAULT_NEO_NEAR_FRONT_FRACTION` with a comment derived from `standOff - neo.radius`.
   - The `requiresLogDepth` test asserts `true` (and `far / near > DEFAULT_MAX_DEPTH_RATIO`) for both fixture days, plus a large-radius fixture (`radius: 100, distance: 120`) where it is `false`.
   - The 20x playback test in `track.test.ts` uses a `0.01` s step and asserts `u20x < 1`.
   - Ticket 02 assertions changed are named in the ticket's `## Comments` (on-axis look direction / 53.13° Earth angle, "never clips" forward-axis depth, `requiresLogDepth` on both fixture days, and 20x playback `0.01` s step).

2. **Finding 2 — Logarithmic depth buffer:**
   - `SceneCanvas.tsx` is untouched (log depth stays on); `track.ts` does not rely on adaptive near/far at NEO views (`requiresLogDepth` is true for all real NEOs).
   - Builder checked both fixture days in headless Chromium (SwiftShader) at `1280x800` and `390x844` and reported no z-fighting, clipping, or jitter in the screenshots, with nearest-vertex distance above `near`.

3. **Earth and the Moon:**
   - Rendered at true apparent size and separation in the Scene; `EarthPip.tsx` handles the under-2px point of light with reticle and `EARTH_UNDER_PIXEL_LABEL`.
   - When Earth is outside the frame (`earthDirectionFromPose` in `src/lib/scene/neoView.ts`), `NeoViewLayer.tsx` positions `[data-testid="earth-edge-marker"]` labeled `"Earth"` with a `"drawn"` badge and rotated arrow, and `NeoViewHud.tsx` states the off-axis degrees and screen direction (`earthOffScreenSentence`).

4. **The rock:**
   - Scaled in `NeoViewLayer.tsx` (`stop.neoRadius * stop.viewingScale`) without editing `NeoObject.tsx`.
   - Tagged `drawn` in `NeoViewHud.tsx` via `viewingScaleLine(stop.viewingScale)` and `viewingScaleNote(stop.viewingScale)` (uses `DRAWN_NOTE` when `scale > 1.05`, and a truthful third-of-frame note when `scale <= 1.05`).

5. **Caption:**
   - `NeoViewHud.tsx` renders `viewFromNeoSentence` from `copy.ts` with `<Tag kind="NASA" />` (when known) and `WORKED_FROM_NOTE`, plus the Earth direction sentence and viewing scale tagged `drawn`.

6. **Stepping between NEO views:**
   - `NeoViewHud.tsx` binds `neo-view-prev` / `neo-view-next` and `[` / `]` to `neoViewControl.step(...)`, which uses `stepNeoView` from `track.ts` (clamps at ends, does not wrap).
   - `NeoViewLayer.tsx` moves continuously via `blendPoses` (geometric distance lerp + slerp around `pivot`), tested for no jump in `src/lib/scene/neoView.test.ts`.

7. **The pill, exits, and input interruption:**
   - `NeoViewHud.tsx` shows Miss distance and Speed tagged `NASA`, `"View, shape and spin: drawn"`, and `"Back to Earth"` (`neo-view-back` on desktop, `neo-view-back-top` top pill on `<640px` phone).
   - Exits: `Esc` (`SceneHud.tsx` -> `sceneController.escape()`), free drag and wheel (`NeoViewLayer.tsx` -> `neoViewControl.exit()`), and `"Back to Earth"` (`neoViewControl.backToEarth()`).
   - `NeoViewLayer.tsx` stops any active move on `keydown`, `pointerdown`, or `wheel` (capture phase, `move.durationMs = 0` when `move.startMs < event.timeStamp`).

8. **Potentially hazardous NEOs, reduced motion, phone, reachability, copy, panel:**
   - Hazardous NEOs: `NeoViewLayer.tsx` hides `neo-halo-${id}` while the rock body is visible and restores it on exit; `NeoPanel.tsx` and `NeoViewHud.tsx` use the same calm styling and wording.
   - Reduced motion: `NeoViewLayer.tsx` sets `duration = 0` (cuts) and freezes `body.quaternion` (no spin).
   - Phone: launched from `NeoPanel.tsx` bottom sheet; `"Back to Earth"` is a top pill on `<640px`.
   - Reachability: every NEO is reachable in 2 actions from any camera position via `[data-testid="neo-picker"]` in `NeoViewHud.tsx`, or via marker tap -> `NeoPanel` -> `"View from here"`.
   - `src/lib/scene/copy.view.ts` and `src/lib/scene/copy.view.test.ts` hold all new strings and test non-empty, calm, American-spelled text; `copy.ts` is untouched.
   - `src/components/NeoPanel.tsx` and `src/components/NeoPanel.test.tsx` replace `"Ride along"` with `"View from here"`.

9. **File ownership and `Decided without the user:` lines:**
   - `NeoObject.tsx`, `SceneCanvas.tsx`, `sceneState.ts`, `space.ts`, and `copy.ts` are untouched.
   - Non-blocking note: `src/components/Scene/SceneLoader.tsx` (outside the ownership list) has a 6-line `useEffect` calling `registerNeos(day.neos)` so the HUD and picker have NASA's numbers; this is minimal and documented in the ticket's `## Comments`.
   - None of the builder's `Decided without the user:` lines conflict with `docs/VISION.md` or `spec.md`, and none needs escalation to the user.
