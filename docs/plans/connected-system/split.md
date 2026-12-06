# Ticket split for the connected system

Companion to [spec.md](spec.md), 2026-12-06. Tickets 01 to 11 are cut (`issues/`); tickets 01 to 03 are built and landed on `master` (2026-12-06), 04 to 11 are ready. Numbering is this plan's own. What matters for parallel builders is which files a ticket owns: "owns" means the only ticket in its wave allowed to edit it. The user's verdicts are in. The old "needs the user's verdict" column is gone: every moment, the art and the phone default are decided (spec, "Open questions for the user").

## The tickets

| # | Title | One-line scope | Blocked by | Size |
|---|---|---|---|---|
| 01 | Space module (pure) | `src/lib/scene/space.ts`, fixtures, test: true layout, compressed layout, blend, true radius, apparent size, light travel time, pixel floor. Landed. | none | S to M |
| 02 | Track module (pure) | `src/lib/scene/track.ts` and test: stops, pose, NEO views, easing, playback. Landed. | none | M |
| 03 | Words | `GLOSSARY.md`, terms, `src/lib/scene/copy.ts`. Landed. | none | S |
| 04 | The Scene in true proportion | Log depth buffer, true layout in the canvas, markers with the pixel floor, screen-space halo, camera-attached sky, layer stubs, the legend as its own component; replaces `cameraFit` for the default view | 01 | L |
| 05 | One camera track in the Scene | Adapter from the space module to the track, the shared Scene state, the track layer, the readout and slider, wheel, pinch, keys, the opening pull-back with Skip, reduced-motion landing, the HUD slots | 02, 04 | M to L |
| 06 | The light ruler | Rates labeled with their multiple, the clock, arrival markers, the pulse, the optional jet line | 05 | M |
| 07 | The view from a NEO | "View from here", the track module's NEO-view pose fixed so the rock is in frame, Earth and the Moon at true apparent size, caption, stepping, pill, exits | 02, 05 | M |
| 08 | Art: Earth, sky and desktop bloom | Atmosphere, day and night edge, richer camera-attached stars, selective bloom on desktop only, sky tint hook for scene-rebuild 17 | 04 | M |
| 09 | Art: rocky NEO shapes and trails | Seeded rocky shape for the near view, the hazardous variant's silhouette, trails (drawn, length stretched, legend line) | 04 | M |
| 10 | The compressed view as a named mode | The "Distances: true / compressed" control, the blend animation, the phone default at the overview stops, the legend by mode, Earth at least 15% in the compressed overview and its projection test | 01, 05, scene-rebuild 12 | M |
| 11 | Text equivalents | Light travel time and apparent-size lines through one formatter in the accessible list, the panel and the no-WebGL fallback; the caption alarm-word test | 01, 03 | S to M |

Reworked scene-rebuild tickets that fit around these (applied 2026-12-06, [overtakes.md](overtakes.md)): 12 (narrowed, runs early), 14 (the bar and start-time function now, the path function after 01), 17 (any time), 19 (after 05 and 07). Closed into this plan: 13 into 07, 20 into 10, 22 into 05 and 10.

## Layer stubs and HUD slots (how parallel Scene tickets avoid the same file)

The Scene canvas mounts a fixed set of layers and the page overlay a fixed set of HUD slots. Ticket 04 creates each layer as its own file returning nothing, mounted once in the canvas component: an effects layer (08), a ruler layer (06), a NEO view layer (07), a track layer (05), a distance mode layer (10). Ticket 05 creates the HUD host (`SceneHud.tsx`, mounted once in `SceneLoader.tsx`) with one empty stub file per slot (`RulerHud.tsx` for 06, `NeoViewHud.tsx` for 07, `DistanceModeControl.tsx` for 10) and the shared Scene state module (track position, rate, distance mode, NEO view target) with all four fields declared up front, so 06, 07 and 10 use it and edit none of 05's files. The legend is its own component (`SceneLegend.tsx`, created by 04): 09 adds the trails line, then 10 changes the wording by mode. New strings go in a new `copy.<name>.ts` beside `copy.ts` (one per ticket, each with its own test) so no two tickets append to `copy.ts` at once.

## Waves

A wave is a set of tickets whose blockers are all landed and that edit disjoint files, so they can be dispatched together. Tickets 01, 02 and 03 are landed (2026-12-06).

| Wave | Lane A | Lane B | Lane C | Lane D |
|---|---|---|---|---|
| 1 (landed) | 01 space module | 02 track module | 03 words | |
| 2 (dispatch now) | 04 true-proportion Scene | 11 text equivalents | scene-rebuild 12 narrowed: the tier function in new files only (no wiring yet) | scene-rebuild 17's two pure functions and 14's start-time function, in new files |
| 3 (after 04 lands, and 02 which has) | 05 track in the Scene | 08 art: Earth, sky, bloom | 09 art: rocky shapes and trails | scene-rebuild 14's path function (after 01) |
| 4 (after 05 lands, and 12 for 10) | 06 light ruler | 07 view from a NEO | 10 compressed view | |
| 5 (after 05, 07) | scene-rebuild 19 tour | | | |

Wave 2 can start the moment this is on `master`: 04 and 11 touch no common file (table below). Up to four builders at once in waves 2 and 3, three in wave 4. Wave 2's lane C and D are scene-rebuild tickets and are the Coordinator's to place. Their wiring edits (12's flags into the canvas and `dpr`, 14's scrub bar, 17's tint into the sky) wait until the tickets that rewrite those files have landed (04 for the canvas, 05 for the loader).

## File ownership per ticket (what each builder may touch)

| Ticket | Owns (may edit) | Must not edit |
|---|---|---|
| 04 (also `copy.ts`'s `EARTH_UNDER_PIXEL_LABEL` constant and its test line only) | `SceneCanvas.tsx`, `Earth.tsx` (geometry and placement only), `MoonOrbitRing.tsx`, `NeoObject.tsx`, `Starfield.tsx`, `constants.ts`, `cameraFit.ts` and its test (removed or rewritten), new layer stubs, new `SceneLegend.tsx`, and in `SceneLoader.tsx` only the legend block (replaced by `<SceneLegend />`) | `space.ts`, `track.ts`, the rest of `copy.ts`, `AccessibleNeoList.tsx`, `NeoPanel.tsx` |
| 05 | new track layer file, new readout and slider component, new adapter and Scene state modules, `SceneHud.tsx` and the HUD slot stubs, `SceneCanvas.tsx` (camera controls only), `SceneLoader.tsx` (landing, the skip control and mounting `SceneHud` only), `copy.opening.ts` | `Earth.tsx`, `NeoObject.tsx`, `track.ts` (a defect found there is reported and fixed by 07 if it is in the NEO view, otherwise by a Comment) |
| 06 | the ruler layer file, `RulerHud.tsx`, `copy.ruler.ts` | the canvas component, the Scene state module (use it) |
| 07 | the NEO view layer file, `NeoViewHud.tsx`, `copy.view.ts`, `NeoPanel.tsx` and its test (the one button), `track.ts` and `track.test.ts` (the NEO view pose only) | `NeoObject.tsx`, the canvas component |
| 08 | `Earth.tsx` (shaders and look), `Starfield.tsx`, the effects layer file | `NeoObject.tsx` |
| 09 | new `RockyNeo.tsx`, new `NeoTrail.tsx`, `NeoObject.tsx` (mount the near-view mesh and the trail), `SceneLegend.tsx` (the trails line only), `copy.trails.ts` | `Earth.tsx` |
| 10 | the distance mode layer file, `DistanceModeControl.tsx`, `SceneLegend.tsx` (wording by mode), `copy.mode.ts`, the compressed fit function and its test | the track layer file and `track.ts` (read the stops) |
| 11 | `AccessibleNeoList.tsx` and test, `NeoPanel.tsx` and test (the line list), the shared formatter (new file in `src/lib/`) | any Scene component, `SceneLoader.tsx` |

Conflicts the Coordinator should expect, and how they are removed. 04 and 11 both sit near `SceneLoader.tsx`: 11 puts its no-WebGL sentence inside `AccessibleNeoList.tsx` (where `fallbackReason` is already passed) so it never edits `SceneLoader.tsx`. 08 and 09 both rely on 04's stubs but edit different files. 05 and 09 both touch a page-level file in wave 3 (`SceneLoader.tsx` and `SceneLegend.tsx`): different files. 07 edits `NeoPanel.tsx`, which 11 edited in wave 2: sequenced, since 11 lands first. 10 edits `SceneLegend.tsx` after 09's trails line, a different wave. A builder that finds it needs a file it does not own stops and says so in a Comment.

## Sizes and fit

01, 02, 03, 11: S to M, narrow, test-first. 04: L (the one risky ticket: depth, precision, picking, phone frame rate); a broad builder on a standard row or above, with the browser check. 05: M to L. 06, 07, 10: M each. 08, 09: M each, judgment and a person's eye on the look.

## What the verdicts changed

- All three moments are kept (question 1): 06 and 07 are built; 05 lands on the pull-back opening (question 2); the track module's `DEFAULT_FIRST_VISIT_STOP` stays `earth`.
- The phone default and Earth's 15% share are the user's (question 4): ticket 10 has no open question.
- The held additions 12 and 13 are in (question 5), with trails: 09 carries the trails and the legend disclaimer, 08 carries the bloom.
- The queue edits of [overtakes.md](overtakes.md) are applied.
