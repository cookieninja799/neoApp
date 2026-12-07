# 15: The opening and the camera path, as in the prototype

Parent spec: [../spec.md](../spec.md) (Slice 2's lines, Slice 3, Slice 4, Seam 2). Source: [`docs/agents/wiki/prototype-gap-list-2026-12-06.md`](../../../agents/wiki/prototype-gap-list-2026-12-06.md), "In the prototype and in no ticket" item 3 and "Specified, built weaker" items 1 and 2. Changes two spec defaults ticket 05 built: Earth's share of the opening frame, and one elevation for the whole track.

## What to build

The user's words, 2026-12-06, about 20:30 EST, looking at the dev build of `master`: "not all tickets have landed of course but i consider this a small regression when compared for our prototypes". Asked at 20:36 EST about the four tickets proposed from the gap list, about 20:39 EST: "yes write all four on opus builders". This is the second of the four.

The audience is a kid or a layman in the first ten seconds: the page should open on an Earth so big it is plainly the subject, with nothing drawn across it, then rise and pull back until today's NEOs sit around Earth like a map seen from above.

**What is true now** (`master` at `85e30c7`).

- `DEFAULT_EARTH_SHARE = 0.4` in `src/lib/scene/track.ts`: `computeEarthStopDistance` puts the Earth stop about 6.0 Earth radii from Earth's center at 1280 by 800 and about 13 at 390 by 844 (the share is of the shorter side, the width on a phone). Ticket 05 measured Earth's silhouette at 40.5% of the shorter side.
- One elevation for every track position: `DEFAULT_CAMERA_ELEVATION_RAD = atan2(0.62, 1.48)`, about 22.7 degrees, used by `computeTrackPoseForDistance`.
- `TrackLayer.tsx` takes the pose's direction only on the first frame; after that it keeps the camera's direction (the visitor's drag) and sets only its distance. So an elevation that changes along the track in `track.ts` alone would change nothing on screen after the first frame.
- `MoonOrbitRing.tsx` draws the ring at 0.55 opacity at every distance, so at the opening the ring, seen nearly edge-on, is a line across Earth.
- `MAX_DIRECTION_Y = 0.65` in `space.ts`: the invented directions spread NEOs well above and below the Moon's orbital plane.

**What the prototype did** (`git show prototype-scale:src/components/Scene/prototype-scale/VariantA.tsx`; read it with `git show`, never check the branch out in the shared checkout): opened at `MIN_CAM_DIST = 2.75` Earth radii with a 45 degree field of view (Earth's silhouette about 94% of the height by arithmetic; the gap list's eye estimate was 85%); camera pitch `lerp(0.16, 0.96, easedU)` radians, 9.2 to 55 degrees, over the whole track, plus the visitor's drag offset (clamped to plus or minus 0.8 rad, the total to -1.2 to 1.35 rad); the Moon ring's opacity `smoothstep(cameraDistance, 12, 36)` times 0.55 (0.28 beyond 2,500 Earth radii); each NEO's direction `(x, y * 0.28, z)` normalized, "so widescreen 1280x800 frames all NEOs cleanly", which made its Today view read as circles around Earth.

**What to build.**

1. **A large opening Earth.** `DEFAULT_EARTH_SHARE` from 0.4 to 0.8: the Earth stop moves to about 3.0 Earth radii at 1280 by 800 (Earth's silhouette about 85% of the height) and about 6.5 at 390 by 844 (about 81% of the width). The track's near end stays `min(2.75, Earth stop)`. Add one line to the spec's Slice 4 ("Earth about 40% of the shorter side") saying ticket 15 changed it to about 80%, at the user's word.
2. **Elevation that rises along the track.** A pure function in `track.ts`, elevation by track position: about 9 degrees (0.16 rad) at the Earth stop, rising smoothly and never falling to about 55 degrees (0.96 rad) at the Today stop, flat outside them (your curve, stated; the prototype eased it). Every on-track pose uses it, so each stop's pose is still exactly `getPoseAtTrackPosition` at its position. Replace or redefine `CameraTrack.elevationRad` and say which. The NEO view poses (ticket 07's part of the file) do not change.
3. **The Scene follows it.** In `TrackLayer.tsx`'s per-frame pose: the camera's elevation is the track's elevation at the current position plus the visitor's own drag offset, and its azimuth stays the visitor's. A camera nobody dragged follows the track's elevation exactly; a drag is never undone by travel; the total is clamped so the camera never passes over the pole. `OrbitControls` damping still works. Make the composition a pure function and test it.
4. **The Moon ring fades in.** Opacity 0 while the camera is within about 12 Earth radii, the full 0.55 from about 36, smooth between (a pure function with its test); dimmer far out (the prototype's 0.28 beyond 2,500 radii) is your choice, stated. Measure the camera's distance from Earth's world position (the Scene may be re-centered). The Moon itself stays drawn.
5. **A flatter spread.** `MAX_DIRECTION_Y` from 0.65 to about 0.25 (the prototype's effective factor), so that from 55 degrees up the Today stop reads as NEOs around Earth. Directions are invented (`drawn`), so no number a visitor reads changes; the bound in `values.test.ts` follows the constant.

The readout will cover the lower part of the larger opening Earth until ticket 16 lands: say so in the report; do not move the HUD here.

**Blocked by:** 07, 10, 13, 18. (18 edits the NEO view constants and `computeViewLookAt` in `track.ts` and `track.test.ts`, which this ticket also owns: they go one after the other. 07 owns the NEO view pose in `track.ts` and is being built now. 10's compressed-overview fit test may read the track's Today pose, being built now; check it against the new elevation. 13 owns the opening effect in `TrackLayer.tsx`.)

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser to watch the opening and the climb.

**Removes:** The single track elevation (`DEFAULT_CAMERA_ELEVATION_RAD` as the only angle) and the always-on Moon ring at the opening. The 40% opening share.

**Size:** S to M.

**Status:** ready-for-agent

Builder: the Assignment's `claude` `opus` builder row, at the user's word (wiki/opus-builders-for-larger-tickets.md).

Files you own: `src/lib/scene/track.ts` and `track.test.ts` (the Earth share and the on-track elevation; not the NEO view pose), `src/components/Scene/TrackLayer.tsx` (the per-frame pose in `useFrame` only), `MoonOrbitRing.tsx`, the ring's fade helper (for example a new `src/lib/scene/ringFade.ts` and its test), `space.ts` (`MAX_DIRECTION_Y` only) and any test assertion that pins that bound, and one line in the spec's Slice 4. Do not edit `opening.ts`, `trackController.ts`, `sceneState.ts`, `SceneCanvas.tsx`, `EarthPip.tsx` (ticket 14's), `NeoObject.tsx`, `SceneHud.tsx`, `TrackReadout.tsx` or `SceneLegend.tsx` (ticket 16's), `NeoViewLayer.tsx` (07's).

- [ ] Tests first, seen failing: in `track.test.ts`, the Earth stop's flat-disc share is 0.8 at 1280 by 800 and 390 by 844 and its distance is about 3.02 Earth radii at 1280 by 800; the elevation is about 0.16 rad at the Earth stop and about 0.96 at Today (stated tolerance), never falls as the track position rises, and has no jump at a fine step; each stop's pose equals `getPoseAtTrackPosition` at its position. The existing "every NEO in the Today frame" test passes, unchanged, for both fixture days at both sizes. The ring's fade is 0 at 12 Earth radii and below, 0.55 at 36 and above, and rises between. The drag composition keeps the offset and clamps.
- [ ] Ticket 07's and 10's tests stay green; name any assertion changed and why.
- [ ] Runtime check, screenshots on both fixture days at 1280 by 800 and 390 by 844: the opening frame (Earth's silhouette measured, about 85% of the shorter side on desktop and about 81% on the phone; no ring line across it), the pull-back at about 10, 24 and 40 Earth radii (the camera rising, the ring fading in), Today (seen from about 55 degrees up, every NEO in frame); a drag then a scroll keeps the drag. The builder says what was not seen.
- [ ] Reduced motion: opens on Today, still, at Today's elevation (how you checked).
- [ ] The pull-back still takes at most 6 seconds, measured as ticket 05 measured it.
- [ ] `./wf check` passes.

## Comments

- 2026-12-06 (20:47 EST): cut by a subagent of the chief of staff from the gap list and the user's words above, after reading `VariantA.tsx` on `prototype-scale`, `track.ts`, `TrackLayer.tsx`, `MoonOrbitRing.tsx`, `space.ts` and tickets 05, 06, 07, 10, 12 and 13. Decided without the user: item 5 (the flatter spread) is in, though the brief named only the share, the climb and the ring: the gap list credits it for the prototype's Today view, and directions are invented, so it changes no number. Drop it if the user prefers the current spread.
