# Proposed ticket split for the connected system

Companion to [spec.md](spec.md), 2026-12-06 (draft). Not cut: no ticket files exist. Numbering is this plan's own, from 01. File names below are proposals (the spec itself gives none because they move); what matters is which files a ticket owns, so that builders running in parallel never edit the same file. "Owns" means the only ticket in its wave allowed to edit it.

## The tickets

| # | Title | One-line scope | Blocked by | Needs the user's verdict |
|---|---|---|---|---|
| 01 | Space module (pure) | `src/lib/scene/space.ts` and test: true layout, the compressed layout moved from `values.ts` and renamed, the blend, NEO true radius, Earth's apparent size from a distance, light travel time, pixel-floor marker size; `values.ts` keeps its exports so nothing else breaks | none | no |
| 02 | Track module (pure) | `src/lib/scene/track.ts` and test: stops, pose at a track position (position, look-at, near, far), next stop, easing, playback rate, reduced-motion path; takes stops as plain input (positions and radii), no import from 01 | none | stops' choreography only |
| 03 | Words | `GLOSSARY.md` (Scene, new terms), the terms content (light travel time, lunar distance note) and the legend and caption strings as exported constants, American spelling, a test that every term has text | none | no |
| 04 | The Scene in true proportion | Depth handling (log depth, or adaptive near and far, per the builder's measurement), floating origin if needed, Earth, Moon and ring at true size, NEO marker with pixel floor and true mesh when near, screen-space halo, camera-attached sky; replaces `cameraFit` for the default view; creates the empty layer stubs (below); phone-width frame-rate note | 01 | no |
| 05 | One camera track in the Scene | Track in the Scene: wheel, pinch, keys, readout and slider (text, accessible), stops, the opening pull-back with Skip, once per session, reduced-motion landing; replaces `OrbitControls` default framing while keeping drag-to-rotate; keeps the visitor's camera across resizes | 02, 04 | opening choreography |
| 06 | The light ruler | Playback rates labeled with their multiple, the clock, arrival markers with light time, the thin pulse, ring labels, optional passenger-jet line | 05 | yes (moment B) |
| 07 | The view from a NEO | "View from here" replaces "Ride along", stand-off pose, Earth and Moon at true apparent size, caption in words, step between NEOs, pill, exits, reduced-motion cut | 05 (01 for sizes) | yes (moment C) |
| 08 | Art: Earth and sky | Atmosphere, day and night edge, richer camera-attached stars, selective bloom on desktop only, sky tint hook for ticket 17 | 04 | bloom only (held addition 13) |
| 09 | Art: rocky NEO shapes | Seeded rocky shape for the near view, lit; hazardous variant keeps its distinct silhouette; no trails | 04 | yes (held addition 12) |
| 10 | The compressed view as a named mode | "Distances: true / compressed" control, the blend animation, phone default at the overview stops, legend wording by mode, Earth's share in the compressed overview (former 22) and its projection test | 01, 05, scene-rebuild 12 (tier flags) | the phone default and the Earth share |
| 11 | Text equivalents | Light travel time and apparent-size lines through one shared formatter in the accessible list, the panel and the no-WebGL fallback; caption test (no alarm words) | 01 | no |

Reworked existing tickets that fit around these: scene-rebuild 12 (narrowed, runs early), 14 (bar now, path function after 01), 17 (any time), 19 (after 05 and 07). See [overtakes.md](overtakes.md).

## Layer stubs (how parallel Scene tickets avoid the same file)

The Scene canvas mounts a fixed set of layers. Ticket 04 creates each as its own file returning nothing, mounted once in the canvas component: an effects layer (08), a ruler layer (06), a NEO view layer (07), a track layer (05), a distance mode layer (10). Later tickets fill in their own layer file and edit no shared file. Two exceptions, stated so the Coordinator can sequence them: 05 owns the canvas component's camera controls (it replaces the default framing); 10 reads the track's stops from 05's module but only edits its own layer and the legend text.

## Waves and lanes

Each lane is one builder. Within a wave, the lanes edit disjoint files.

| Wave | Lane A | Lane B | Lane C | Lane D |
|---|---|---|---|---|
| 1 (nothing blocks) | 01 space module | 02 track module | 03 words | scene-rebuild 12 narrowed (new files for the tier function; the wiring edit to the canvas component waits for 05) and scene-rebuild 17's pure functions |
| 2 (after 01) | 04 true-proportion Scene | 11 text equivalents (after 01 only) | 14's scrub bar and start-time function (no path function) | |
| 3 (after 04, and 02 for 05) | 05 track in the Scene | 08 art: Earth and sky | 09 art: rocky shapes | 14's path function (after 01) |
| 4 (after 05) | 06 light ruler | 07 view from a NEO | 10 compressed view (after 12 too) | |
| 5 (after 05, 07) | scene-rebuild 19 tour | | | |

Up to four builders at once in waves 1 and 3, three in waves 2 and 4.

## File ownership per wave (what each builder may touch)

| Ticket | Owns (may edit) | Must not edit |
|---|---|---|
| 01 | new `src/lib/scene/space.ts` and its test; `src/lib/scene/values.ts` and `values.test.ts` only to re-export | any component |
| 02 | new `src/lib/scene/track.ts` and its test | `space.ts` |
| 03 | `GLOSSARY.md`, terms content under `src/lib/terms*` and its test, new `src/lib/scene/copy.ts` | any component |
| 04 | `SceneCanvas.tsx`, `Earth.tsx`, `MoonOrbitRing.tsx`, `NeoObject.tsx`, `Starfield.tsx`, `constants.ts`, `cameraFit.ts` (and its test, removed or rewritten), the new layer stubs | `values.ts`, `space.ts` (read only) |
| 05 | new `track` layer file, new readout and slider component, `SceneCanvas.tsx` (camera controls only), `SceneLoader.tsx` (landing and the skip control only) | `Earth.tsx`, `NeoObject.tsx` |
| 06 | the ruler layer file, new ruler HUD component | the canvas component |
| 07 | the NEO view layer file, new NEO view HUD, the panel's one button (the panel file from ticket 11) | `NeoObject.tsx` |
| 08 | `Earth.tsx`, `Starfield.tsx` (after 04), the effects layer file | `NeoObject.tsx` |
| 09 | new `RockyNeo.tsx`, `NeoObject.tsx` (the near-view mesh only) | `Earth.tsx` |
| 10 | the distance mode layer file, legend component, new control | the track layer file (reads its stops) |
| 11 | `AccessibleNeoList.tsx` and test, the panel's line list, the shared formatter, `SceneLoader.tsx` fallback sentence only if needed | Scene components |

Conflicts the Coordinator should expect: wave 3's 08 and 09 both come after 04 and touch different Scene files but both rely on 04's stubs; wave 4's 07 edits the panel file that 11 edits in wave 2 (sequenced, since 11 lands first). `SceneLoader.tsx` is touched by 05 (landing, skip) and, at most, 11 (fallback sentence): different waves.

## Sizes and fit

01, 02, 03, 11: S to M, narrow, test-first, could run as `routine`. 04: L (the one risky ticket: depth, precision, picking, phone frame rate); a broad builder on a standard row or above, with the browser check. 05: M to L. 06, 07, 10: M each. 08, 09: M each, judgment and a person's eye on the look.

## What to cut first if the verdict goes the other way

- No ruler (question 1): drop 06; the readout's light time and arrival markers move into 05.
- No NEO view: drop 07, reopen scene-rebuild 13 on the compressed vantage point; 19 loses its NEO stops.
- No pull-back opening (question 2): 05 lands on the Today stop; nothing else changes.
- No held art: drop 09 and 08's bloom; the rest of 08 stands.
