# 04: The Scene in true proportion

Parent spec: [../spec.md](../spec.md) (Slice 1, Slice 2, Slice 7's Earth and sky, Slice 10, "Testing Decisions", "Runtime check").

## What to build

The Scene stops drawing distances on the compressed curve and draws Earth, the Moon's orbit and Today's NEOs in true proportion, from ticket 01's space module (`src/lib/scene/space.ts`: read its exports; do not edit it). A visitor looking at the page still sees Earth, the Moon's orbit and a marker for every NEO, each tappable; what changes is the distances, and how the page keeps them legible.

- **Unit and layout**: one Earth radius is one Scene unit; the Moon's orbit sits at 60.336; each NEO sits at its Miss distance times that, along its invented direction. The compressed layout is no longer what the default view draws (it returns in ticket 10 as a named mode; leave the blend parameter at 0 for now).
- **Depth**: turn on the logarithmic depth buffer (`logarithmicDepthBuffer` on the canvas), with a near plane and a far plane that hold the frame (spec Slice 2: near about 0.05, far about 1,000,000 Earth radii, tuned by you). Reason, from ticket 02's review (2026-12-06): a NEO view has a near-to-far depth ratio of about 7e6 on a close day and up to about 1e9 on a far day (the track module marks such a pose `requiresLogDepth`), which a standard depth buffer cannot hold; adaptive near and far is only a fallback for the on-track stops if frame rate fails, and a NEO view never relies on it. Every custom `ShaderMaterial` in the Scene must include three's log-depth shader chunks (the Earth's, today). Check frame rate in a phone-width emulation and report it; if it fails, say what you measured and what fallback you took.
- **Floating origin**: re-center the scene group on the camera's focus each frame in JavaScript if you see jitter on a NEO mesh without it (spec Slice 2; report what you saw either way).
- **Markers with the pixel floor**: a NEO is drawn as a marker at least 4 CSS pixels wide and at most 10, larger NEOs larger within that range, and the true mesh once it is bigger than the marker (use `markerSizePx` from the space module; no jump at the crossover). A marker is tagged `drawn` in the legend. Its pick target is at least 24 CSS pixels (the old `NEO_MIN_PICK_RADIUS` world radius does not survive the change). Potentially hazardous NEOs keep the warm gold halo as a screen-space ring around the marker: same gold, no pulsing, no red.
- **Moon's orbit and any rings**: screen-space-width lines, not tubes.
- **Sky**: the starfield is attached to the camera and drawn with depth testing off, so it does not sit inside the Moon's orbit.
- **Framing for now**: until ticket 05 brings the track, the default camera frames every NEO of the day and the Moon's orbit (a small pure function replaces `cameraFit`; keep a resize from resetting the visitor's camera, the lesson of scene-rebuild 12's note). On a far day Earth is under a pixel at this framing: draw a small locator pip with the label "Earth, smaller than a pixel at this scale" (`EARTH_UNDER_PIXEL_LABEL` in `src/lib/scene/copy.ts`; the label shows only when Earth is under about 2 pixels). The user's answer (spec question 3) was "Yes, with a labeled pip", and the constant still reads "smaller than a pixel": change that one constant, and its line in `copy.test.ts`, to wording that says "pip" (for example "Earth, a pip smaller than a pixel at this scale"); tickets 06 and 07 read it from there.
- **Layer stubs**: create, each as its own file returning nothing and mounted once in the canvas component: an effects layer (ticket 08), a ruler layer (06), a NEO view layer (07), a track layer (05), a distance mode layer (10). Later tickets fill them and edit no shared file.
- **The legend becomes its own component**, `src/components/Scene/SceneLegend.tsx`, moved out of `SceneLoader.tsx` with its words and test hooks (`data-testid="scene-legend"`) unchanged except the true-view line: use `TRUE_LEGEND` from `copy.ts` ("Distances in true proportion; markers drawn larger than true size"), tagged `drawn`. `SceneLoader.tsx` changes only where the legend was, to mount it. Tickets 09 and 10 edit the legend afterward.
- Keep, in whatever form the new layout needs: the keyboard and list reach to every NEO, the `data-testid`s the existing tests use, and the daily tint wiring if scene-rebuild 17 has landed first (one prop or uniform).

**Blocked by:** 01.

**Stops at:** Ticket 05. The camera has no track yet, so the visitor can orbit the default framing but cannot travel through the space.

**Where:** local (desktop-2o35kmv). Needs a browser and a phone-width emulation; the frame-rate note and the screenshots are part of the ticket.

**Removes:** The compressed distances as the default Scene layout, `cameraFit.ts` and its test (replaced by the new framing function and its test), the world-space `NEO_MIN_PICK_RADIUS` and the world-space hazardous ring, the tube-radius Moon ring.

**Size:** L. The one risky ticket (depth, precision, picking, phone frame rate): a broad builder on a standard row or above.

**Status:** ready-for-agent

Files you own: `src/components/Scene/SceneCanvas.tsx`, `Earth.tsx` (geometry and placement only), `MoonOrbitRing.tsx`, `NeoObject.tsx`, `Starfield.tsx`, `constants.ts`, `cameraFit.ts` and its test (removed or rewritten), the new layer stub files, new `SceneLegend.tsx` and its test, and in `SceneLoader.tsx` only the legend block. In `copy.ts` and `copy.test.ts` you may change only `EARTH_UNDER_PIXEL_LABEL`. Do not edit `space.ts`, `track.ts`, `values.ts`, `AccessibleNeoList.tsx` or `NeoPanel.tsx` (ticket 11 edits those at the same time).

- [ ] Tests first: the pure framing function (every NEO and the Moon's orbit inside the frame for the far fixture day and the close-pass fixture day from `space.fixtures.ts`, at 1280 by 800 and at 390 by 844) and `SceneLegend`'s test (the true-view line and the `drawn` tag are present, the legend is still reachable by its test id), seen failing before the change.
- [ ] Every NEO is drawn as a marker of at least 4 CSS pixels at the default framing on both fixture days, and a tap on one opens its panel from any camera distance you can reach by orbiting (screenshots at 1280 by 800 and 390 by 844, both days; say what was not seen).
- [ ] The logarithmic depth buffer is on, every custom shader includes the log-depth chunks, and the report gives the phone-width frame rate and the floating-origin finding.
- [ ] The Moon's orbit ring is at 60.336 Earth radii from Earth's center in the running Scene (state how you checked).
- [ ] The five layer stubs exist and are mounted once; `SceneLegend.tsx` exists and `SceneLoader.tsx` changed only where the legend was.
- [ ] No component other than those listed is edited; `./wf check` passes.

## Comments
