# Spec Review: connected-system-04 (`d6814d3` vs `98df5d3`)

**Branch:** `connected-system-04` at `d6814d3`
**Base:** `98df5d3`
**Ticket:** `docs/plans/connected-system/issues/04-scene-in-true-proportion.md`
**Spec:** `docs/plans/connected-system/spec.md` (Slice 1, Slice 2 + log-depth update, Slice 7 Earth & sky, Slice 10, Testing Decisions)
**Vision:** `docs/VISION.md`
**Checks:** `./wf check` reported passing on `d6814d3` (174 tests; not rerun here per brief).

## Summary

No blocking or non-blocking spec findings. Every requirement in the ticket's "What to build" and every checkbox is implemented faithfully in the diff, within the ticket's file-ownership boundaries.

## Item-by-Item Verification

1. **Unit and layout**
   - 1 unit = 1 Earth radius (`EARTH_RADIUS = 1` in `Earth.tsx` / `space.ts`; `constants.ts` documents Earth radius = 1).
   - Moon's orbit sits at `MOON_ORBIT_RADIUS_TRUE = EARTH_RADII_PER_LUNAR_DISTANCE` (`384_400 / 6371 ≈ 60.336`) in `constants.ts` and `MoonOrbitRing.tsx` (both `<Line>` vertices and `moon` mesh position).
   - Each NEO sits at `Miss distance * 60.336` along its invented direction (`SceneCanvas.tsx` calls `mapNeosToSpace(neos, TRUE_LAYOUT)` with `TRUE_LAYOUT = 0`; `NeoObject.tsx` normalizes `invented.direction` and multiplies by `distance`). Blend parameter is left at `0` (`TRUE_LAYOUT`).

2. **Depth**
   - `logarithmicDepthBuffer: true` is enabled on `<Canvas gl={{ logarithmicDepthBuffer: true, antialias: true }}>` in `SceneCanvas.tsx`.
   - `CAMERA_NEAR = 0.05` and `CAMERA_FAR = 1_000_000` in `constants.ts`, wired into `<Canvas>` and `sceneFraming.ts`.
   - Custom `ShaderMaterial`: `Earth.tsx` uses `meshStandardMaterial` and `meshBasicMaterial` (no custom `ShaderMaterial` in the Scene today, so Three.js injects log-depth chunks automatically; builder noted ticket 08 must include `logdepthbuf_*` chunks when adding custom Earth shaders).
   - Phone-width (390×844, dpr 2) frame rate is reported in the ticket's `## Comments` (22.3 fps far / 17.4 fps close with log depth on SwiftShader software GL; no fallback taken).

3. **Floating origin**
   - Builder tested a far-day NEO (~7,500 Earth radii from origin) at 4 NEO-radii stand-off with and without re-centering, compared silhouettes (4 and 6 differing edge anti-aliasing pixels out of ~170,000), and found no jitter, so no re-center was added. Limits (standard materials, one stand-off distance, still frames) are documented in `## Comments`. `NeoObject` and `EarthPip` read world positions so later re-centering remains compatible.

4. **Markers with the pixel floor**
   - `NeoObject.tsx` uses `markerSizePx` from `src/lib/scene/space.ts` (`MARKER_FLOOR_PX = 4`, `MARKER_CAP_PX = 10`), rendering a screen-space `<sprite>` (`sizeAttenuation={false}`) between 4 and 10 CSS px, and switching cleanly (`showMesh = sizePx > baseMarkerPx`) to the true-radius `<mesh scale={radius}>` once projected size exceeds the marker, with no jump.
   - Tagged `drawn` in `SceneLegend.tsx` via `TRUE_LEGEND`.
   - Pick target is an invisible `<sprite>` scaled to `Math.max(NEO_MIN_PICK_PX, markerPx)` with `NEO_MIN_PICK_PX = 24` in `constants.ts`.
   - Potentially hazardous NEOs keep the warm gold halo (`SCENE_COLORS.neoHazardousHalo`) as a screen-space `<sprite>` ring (`ringTexture`, `sizeAttenuation={false}`, static `opacity={0.9}`), with no pulsing and no red.

5. **Moon's orbit and rings**
   - `MoonOrbitRing.tsx` replaces the `<torusGeometry>` tube with `@react-three/drei`'s `<Line>` at `lineWidth={MOON_RING_LINE_WIDTH_PX}` (`1.5` CSS px).

6. **Sky**
   - `Starfield.tsx` attaches the starfield `<group>` to `camera.position` in `useFrame`, renders with `depthTest={false}`, `depthWrite={false}`, `frustumCulled={false}`, `renderOrder={-1000}`, and `sizeAttenuation={false}`.

7. **Framing and Earth pip**
   - `sceneFraming.ts` is pure (no `three`, no DOM) and computes `sceneFitRadius` from `MOON_ORBIT_RADIUS_TRUE + MOON_RADIUS` and `neoDistances`.
   - `sceneFraming.test.ts` verifies that every NEO and 64 sampled points on the Moon's orbit project inside NDC `(-1, 1)` on both `FAR_DAY` and `CLOSE_PASS_DAY` at `1280x800` and `390x844`.
   - `CameraFitter` in `SceneCanvas.tsx` frames only when `neoDistances` changes (`fittedForRef.current !== neoDistances`), so a window resize updates `controls.minDistance` / `controls.maxDistance` without resetting the camera.
   - `EarthPip.tsx` computes Earth's CSS pixel diameter and shows a 6 px ring sprite plus a plain DOM label (`data-testid="earth-pip-label"`) with `EARTH_UNDER_PIXEL_LABEL` only when `earthPx < EARTH_PIP_BELOW_PX` (`2` px).
   - `copy.ts` and `copy.test.ts` changed only `EARTH_UNDER_PIXEL_LABEL` to `"Earth, a pip smaller than a pixel at this scale"`.

8. **Five layer stubs**
   - `EffectsLayer.tsx`, `RulerLayer.tsx`, `NeoViewLayer.tsx`, `TrackLayer.tsx`, and `DistanceModeLayer.tsx` each exist as their own file, return `null`, and are mounted once inside `<Canvas>` in `SceneCanvas.tsx`.

9. **SceneLegend.tsx and SceneLoader.tsx**
   - `SceneLegend.tsx` renders `TRUE_LEGEND` tagged `drawn`, preserves `data-testid="scene-legend"`, `aria-label="Scene legend"`, Moon's orbit, and Potentially hazardous entries.
   - `SceneLoader.tsx` changed only to remove the inline legend (and its three legend-only imports) and mount `<SceneLegend />`.

10. **Keyboard/list reach & `data-testid`s**
    - `SceneLoader.tsx` retains the "Today's NEOs list" button, `AccessibleNeoList` drawer, `NeoPanel`, and all existing `data-testid`s.

11. **File ownership & removals**
    - No files edited outside the ticket's ownership list (`Earth.tsx`, `space.ts`, `track.ts`, `values.ts`, `AccessibleNeoList.tsx`, `NeoPanel.tsx` are untouched; `EarthPip.tsx` and `markerTextures.ts` are new files owned by this ticket).
    - Removed: `cameraFit.ts`, `cameraFit.test.ts`, `NEO_MIN_PICK_RADIUS`, the world-space hazardous torus ring, and the tube Moon ring.

12. **Tests**
    - `sceneFraming.test.ts` and `SceneLegend.test.tsx` both exist, assert the exact behaviors required by the ticket, and would fail before this change.

13. **`Decided without the user:` lines**
    - None of the builder's four `Decided without the user:` notes require escalation to the user:
      1. Removing `NEO_MIN_PICK_RADIUS`, tube ring, and orbital circling of NEOs matches Slice 1 (ticket 14 owns motion).
      2. Noting that `MOON_ORBIT_LABEL` in `src/lib/neo/overlay.ts` ("to scale of nothing else") is now stale is a helpful handoff note for whoever owns `overlay.ts` (ticket 03 follow-up or ticket 10), not a user decision.
      3. Duplicating `TagBadge` in `SceneLegend.tsx` rather than extracting a shared file kept `SceneLoader.tsx` minimal within file ownership.
      4. Framing once per day of data and only updating zoom limits on resize is explicitly required by the ticket.

14. **Production safety of `?fixture=`**
    - `useDevFixtureNeos` (and `DevHandle`) in `SceneCanvas.tsx` guard with `if (process.env.NODE_ENV === "production") return;` before reading `window.location.search` or dynamically importing `space.fixtures.ts`. In Next.js production builds, `process.env.NODE_ENV` is statically inlined to `"production"`, so dead-code elimination strips the branch and the fixture import from the production bundle (also verified by the builder grepping `.next/static`).
