# 05: One camera track in the Scene

Parent spec: [../spec.md](../spec.md) (Slice 3, Slice 4, Slice 9's track and readout, Slice 10, "Testing Decisions", Seam 2).

## What to build

The visitor moves through the Scene on one camera track: the page opens on a large Earth, pulls back by itself to all of Today's NEOs, and from then on the visitor travels along the track by scroll, pinch, keys or a slider. This ticket puts ticket 02's track module (`src/lib/scene/track.ts`: read its exports and its comments; do not edit it) into the Scene built by ticket 04. The user's decisions behind it: the page opens on a large Earth and pulls back (spec question 2); on a far day the picture of the whole day shows Earth under a pixel, with a labeled pip (question 3); keys are Space, `[`, `]` and `Esc` (question 9).

- **Adapter**: a small pure function that turns ticket 01's output (`mapNeosToSpace` in `space.ts`) into the track module's input (`TrackInput`: id, distance in Earth radii, true radius, direction), with the viewport aspect, tested. This was left for this ticket.
- **Shared Scene state**: one small module (a plain store read with `useSyncExternalStore`, or a context; your choice, stated in the report) holding the track position, the playback rate, the distance mode (0 true to 1 compressed, always 0 here) and the NEO view target (none here), each with a setter. Declare all four fields now: tickets 06, 07 and 10 use them and must not edit this file.
- **Track layer** (the stub from ticket 04): each frame, pose the camera from the track position (position, look-at, near, far from the pose; the depth buffer is the logarithmic one ticket 04 turned on). Dragging still rotates the camera around its current focus (`OrbitControls`, as today) and does not move along the track. Replace the default `CameraFitter`/framing from ticket 04 with the track's Today stop. A resize must never reset the visitor's camera (scene-rebuild 12's note).
- **Moving**: mouse wheel and trackpad scroll over the Scene, two-finger pinch and the readout's slider move the track position; Space plays and pauses the automatic travel; `[` and `]` step to the previous and next stop; `Esc` goes back toward Today (from a NEO view to Today, from Today to Earth); a key or tap that cannot move does nothing and says nothing. Any touch, key, wheel or tap stops an automatic move and then acts on its own meaning (spec Slice 10, rule 1).
- **Readout** (real text, not canvas text, always visible, small): how far the camera is from Earth in kilometers and lunar distances, light travel time for that distance (`lightTravelTimeLine`), the current stop's name, and a slider that is the track with a tick per stop. The slider is a labeled slider with a value text such as "384,400 kilometers, 1 lunar distance", keyboard-operable, and the stops are buttons (spec Slice 9).
- **The opening pull-back**: the first visit of a session opens on the Earth stop with Earth about 40% of the shorter side (`DEFAULT_EARTH_SHARE`) and eases out to the Today stop in at most 6 seconds (`DEFAULT_PULLBACK_DURATION_SEC`), with a visible Skip, skippable by any input, once per session (a reload in the same session opens on the Today stop; use `sessionStorage` guarded by try and catch). Captions along the way are one calm line each from `copy.ts` (`earthCaption`, `moonOrbitCaption`, `todayCaption`), numbers tagged `NASA`, derived numbers noted "worked from NASA's Miss distance" (`WORKED_FROM_NOTE`). Empty stretches of the track are labeled and pass quickly; the readout keeps counting.
- **Reduced motion** (`prefers-reduced-motion: reduce`, read in the browser): nothing travels on its own, the page opens on the Today stop, still, moves between stops are cuts (`getReducedMotionPath`, `getFirstVisitLandingStop`); the slider and scroll still move the track because that is the visitor moving.
- **Earth's size** (scene-rebuild 22, closed into this ticket and ticket 10): the opening frame answers "Earth looks small": Earth is large there. The Today stop cannot make Earth large in true proportion (spec, "What the experience is, honestly").
- **HUD host and stubs**: create `SceneHud.tsx` (mounted once in `SceneLoader.tsx`) with one slot per later ticket, each an empty stub file returning nothing: `RulerHud.tsx` (ticket 06), `NeoViewHud.tsx` (ticket 07), `DistanceModeControl.tsx` (ticket 10); and put the readout, slider and Skip in the HUD. New strings in a new `src/lib/scene/copy.opening.ts` with its test (no alarm words; American spelling), not in `copy.ts`.

**Blocked by:** 02, 04.

**Stops at:** Ticket 07 (the NEO views) and ticket 06 (the ruler): the track ends at the Today stop's far end and has no side branches until those land.

**Where:** local (desktop-2o35kmv). Needs a browser, a phone-width emulation and a reduced-motion setting.

**Removes:** `OrbitControls`' role as the default framing, and ticket 04's temporary framing function and its test (the track's Today stop replaces it).

**Size:** M to L.

**Status:** ready-for-agent

Files you own: new track layer file (the stub from 04), new readout and slider component, new adapter and Scene state modules with their tests, `SceneHud.tsx` and the three HUD stubs, `copy.opening.ts` and its test, `SceneCanvas.tsx` (camera controls only), `SceneLoader.tsx` (landing, the skip control and mounting `SceneHud` only). Do not edit `Earth.tsx`, `NeoObject.tsx`, `SceneLegend.tsx` or `track.ts` (if you find a defect in `track.ts`, write it under Comments; ticket 07 fixes the NEO view's, and anything else goes to the chief of staff).

- [ ] Tests first: the adapter (a known `Neo[]` gives the expected `TrackInput`, ordered nearest first, ties by id, empty gives empty), the Scene state module (each setter changes only its field), the once-per-session rule as a pure function (first visit, reload, reduced motion), and the readout's text for a known camera distance (kilometers, lunar distances, light time), seen failing first.
- [ ] Runtime check, screenshots on both fixture days at 1280 by 800 and 390 by 844: the opening frame (Earth about 40% of the shorter side), mid pull-back with a caption, the Today stop (every NEO in frame; on the far day Earth is the labeled pip); Skip, a wheel turn, a key press and a tap each stop the pull-back; `[`, `]`, Space and `Esc` do what they say; a resize mid-drag keeps the camera. The builder says what was not seen.
- [ ] Reduced motion: the page opens on the Today stop, still; moving between stops cuts; nothing starts on its own (how you checked).
- [ ] The slider is announced with its stop name and value text and works from the keyboard (state how you checked).
- [ ] The pull-back is at most 6 seconds at the default rate, measured and reported.
- [ ] The HUD host and the three stubs exist and are mounted once; no ticket 06, 07 or 10 file other than the stubs exists yet.
- [ ] `./wf check` passes.

## Comments
