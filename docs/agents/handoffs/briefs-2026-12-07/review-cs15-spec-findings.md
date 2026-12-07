# Spec review: connected-system-15 (`a6d3fbd` vs `da732af`)

Ticket: `docs/plans/connected-system/issues/15-opening-and-camera-path.md`
Parent spec: `docs/plans/connected-system/spec.md` (Slice 4)
Build check: builder reports `./wf check` green (456 tests); not rerun per brief.

## Blocking findings

None.

## Acceptance check

1. **Large opening Earth (`src/lib/scene/track.ts`, `src/lib/scene/track.test.ts`, `docs/plans/connected-system/spec.md`)**:
   - `DEFAULT_EARTH_SHARE` changed from `0.4` to `0.8`.
   - `track.test.ts` verifies 80% flat-disc share (±0.005) at `1280/800` and `390/844`, Earth stop distance `3.018` ER on desktop and `6.53` ER on phone, and `track.minDistance` = `min(2.75, earthStop.distance)`.
   - `docs/plans/connected-system/spec.md` Slice 4 updated with one line recording the ticket 15 change from ~40% to ~80%.
2. **Elevation rising along the track (`src/lib/scene/track.ts`, `src/lib/scene/track.test.ts`)**:
   - `CameraTrack.elevationRad` replaced by `CameraTrack.elevation` (`TrackElevation`), read via `elevationAtTrackPosition(track, u)` using a smoothstep between `TRACK_ELEVATION_AT_EARTH_RAD` (`0.16`) at the Earth stop and `TRACK_ELEVATION_AT_TODAY_RAD` (`0.96`) at the Today stop, flat outside.
   - `track.test.ts` verifies `0.16` at Earth stop and `0.96` at Today (±0.001) across fixture and inline cases, monotonicity and continuity over 10,000 steps, and exact agreement between `stop.pose` and `getPoseAtTrackPosition(track, stop.trackPosition)`.
   - Existing `"fits every NEO and the Moon's orbit inside the Today stop frame for close-pass and far days on desktop and phone"` test is unchanged. NEO view poses are untouched.
3. **Scene follows track elevation + drag (`src/components/Scene/TrackLayer.tsx`, `src/lib/scene/track.ts`, `src/lib/scene/track.test.ts`)**:
   - `composeCameraElevation` keeps the visitor's drag offset (bounded to `±0.8` rad), adds it to `trackElevation`, clamps total elevation to `[-1.2, 1.35]` rad, and ignores `<= 1e-6` rad rounding noise.
   - `TrackLayer.tsx` applies `composed.elevation` and `distance` while preserving visitor azimuth, running at priority `-2` before `OrbitControls` damping.
4. **Moon ring fades in (`src/lib/scene/ringFade.ts`, `src/lib/scene/ringFade.test.ts`, `src/components/Scene/MoonOrbitRing.tsx`)**:
   - `moonRingOpacity` returns `0` at `<= 12` ER, `0.55` at `>= 36` ER, and smoothsteps between, scaled by `ringScale` so compressed layouts still show the ring.
   - `MoonOrbitRing.tsx` measures distance from Earth's world position (`earth-group` / `earth-fallback`) and leaves the Moon mesh always drawn.
5. **Flatter NEO spread (`src/lib/scene/space.ts`, `src/lib/scene/values.test.ts`)**:
   - `MAX_DIRECTION_Y` changed from `0.65` to `0.25`, pinned in `values.test.ts`.
6. **Ticket 07 and 10 tests**:
   - Ticket 07's NEO view tests are untouched.
   - Ticket 10's `src/lib/scene/compressedFit.test.ts` changed one test input (`"reports that it does not fit instead of weakening the share"` now passes `elevationRad: Math.atan2(0.62, 1.48)` because `DEFAULT_CAMERA_ELEVATION_RAD` is now `0.96`, from which straight-up fits). The `expect(fit.fits).toBe(false)` assertion is unchanged and the change is documented in the ticket.
7. **Files edited outside "Files you own"**:
   - None of the forbidden files (`opening.ts`, `trackController.ts`, `sceneState.ts`, `SceneCanvas.tsx`, `EarthPip.tsx`, `NeoObject.tsx`, `SceneHud.tsx`, `TrackReadout.tsx`, `SceneLegend.tsx`, `NeoViewLayer.tsx`) were touched.
   - `TrackLayer.tsx` also updated its doc comment and added `elevationRef` beside `posedRef` to support `useFrame`; `compressedFit.test.ts` updated one test input as required by the ticket's Ticket 10 check.
8. **Runtime check (`docs/plans/connected-system/runtime-checks/2026-12-07-ticket-15/`)**:
   - Inspected `desktop-far-{1-opening,2-at-10,3-at-24,4-at-40,5-today}.png`, `desktop-close-{1-opening,5-today}.png`, `phone-far-{1-opening,3-at-24,5-today}.png`, `phone-close-{1-opening,5-today}.png`, `desktop-far-drag-{1-dragged,2-scrolled-in}.png`, and `desktop-far-reduced-today.png`.
   - Opening: Earth fills the frame (~84.8% height on desktop, ~81% width on phone), Moon ring opacity is 0 (no Moon ring across Earth), HUD overlaps the lower Earth as expected until ticket 16.
   - Climb & Today: elevation rises smoothly, Moon ring fades in, Today sits at 55° with all 4 NEOs in frame on both fixture days and both viewport sizes.
   - Drag + scroll preserves the drag offset; reduced motion opens still on Today at 55°; pull-back durations are 5.25–5.98 s (<= 6 s).

## Non-blocking notes

- **Ruler 100-lunar-distance / 1-lunar-distance ring at opening**: visible in `desktop-far-1-opening.png` and `desktop-close-1-opening.png` as a horizon line with its label drawn across Earth. Ticket 15 does **not** cover this: item 4 specifies only `MoonOrbitRing.tsx`, and `RulerLayer.tsx` is not in "Files you own".
- **Returning from NEO view**: not exercised in the runtime check; when `neoViewTarget` returns to `null`, `composeCameraElevation` will fold any difference between the camera's current elevation and `lastSetElevation` into `offset` (bounded to `±0.8` rad).

DONE spec-review cs15-spec: passes
