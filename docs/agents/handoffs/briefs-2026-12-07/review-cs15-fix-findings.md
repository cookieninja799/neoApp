# Spec review: `connected-system-15` fix (`ffaf5cd`)

Reviewed commit `ffaf5cd` ("Connected system 15: leaving a NEO view is not a drag") against its parent on branch `connected-system-15`, against `docs/plans/connected-system/issues/15-opening-and-camera-path.md` and `docs/agents/standards.md`.

## Findings

No findings.

## Checks

- **Returning from a NEO view:** `composeCameraElevation` (`src/lib/scene/track.ts`) separates the visitor's `drag` offset from the applied `offset`. When `movedByScene` is true, `offset` follows `cameraElevation - lastTrackElevation` while `drag` is preserved; afterwards `offset` eases exponentially toward `drag` with time constant `CAMERA_ELEVATION_SETTLE_SEC` (`0.35` s), or cuts straight back when `settleSec <= 0` (reduced motion). `TrackLayer.tsx` sets `movedByScene` while `published.neoViewTarget !== null`, while `controlsRef.current?.target` is off Earth (`target.lengthSq() > 1e-12`), and for one frame after either. Runtime check (`rc.mjs` `neoview` scenario) reports both Today -> NEO view -> Back to Earth and Earth stop -> NEO view -> Back to Earth returning to `9.2°` (matching the Earth stop's `0.16` rad).
- **Real user drag:** When `movedByScene` is false and `Math.abs(input.cameraElevation - input.lastSetElevation) > CAMERA_DRAG_EPSILON_RAD`, `composeCameraElevation` updates `drag` (clamped to `±CAMERA_DRAG_OFFSET_MAX_RAD`) and sets `offset = drag`. The re-run `drag` runtime check scenario still keeps the visitor's drag (`17.7°` at Today, `18.0°` above the undragged camera after scrolling).
- **New tests fail without the fix:** `src/lib/scene/track.test.ts` adds `leaveNeoView` and three tests covering easing back with `drag: 0` from `0.16` and `0.96`, preserving `drag: 0.2` through a NEO view, and cutting back immediately when `settleSec: 0`. Without the fix, `composeCameraElevation` treated the NEO view's `-0.075` rad exit elevation as a drag and never returned to the track's elevation or preserved `drag`.
- **No weakened tests:** Only new tests were added to `src/lib/scene/track.test.ts`; no existing assertions were removed or relaxed.
- **Standards (`docs/agents/standards.md`):** No product text was added or changed; no standard or baseline issue found.

DONE spec-review cs15-fix: passes
