# 06: The light ruler

Parent spec: [../spec.md](../spec.md) (Slice 6, Slice 3's reduced motion, Slice 10 rule 4, "Testing Decisions", Captions).

## What to build

The visitor can run the track at light speed, with a clock, and see how long light from Earth takes to reach each NEO. It is the same travel as the pull-back, played at a labeled rate; it is not a second chart and has no geometry of its own beyond a thin pulse. The user kept this moment (spec question 1: all three moments, none dropped).

- **Rates**: 1x is light speed: the camera passes 1 lunar distance every 1.28 seconds (`LIGHT_SECONDS_PER_LUNAR_DISTANCE` in `space.ts`), so 100 lunar distances take 2 min 8 s. 1x is opt-in; nothing starts at it. Faster presets are labeled with their multiple ("20x light speed", then the builder's choices, one of them the rate that crosses the day in about 6 seconds, matching the track's pull-back). The clock always shows the multiple and the light time the visitor has "traveled" (`formatDuration` in `copy.ts`); a rate that is not real time never poses as real time.
- **Arrival markers**: each NEO shows its light travel time (`lightTravelTimeLine`, from the space module's `lightTravelSeconds`) beside its marker, tagged `NASA` with the note "worked from NASA's Miss distance" (`WORKED_FROM_NOTE`), and lights quietly (calm, never pulsing or alarm-colored) when the traveling camera or the pulse reaches it.
- **The pulse**: a thin, faint expanding ring at the camera's travel distance, drawn at the rate while the ruler runs. Under reduced motion no pulse runs, nothing travels on its own, and the ring labels and light times are simply shown.
- **Ring labels**: the Moon's orbit and distance rings at 10 and 100 lunar distances, labeled in lunar distances and light time.
- **Earth's pip**: where ruler views show Earth under a pixel, use the labeled-pip wording. `EARTH_UNDER_PIXEL_LABEL` in `copy.ts` still reads "smaller than a pixel" while the user's answer (spec question 3) was "Yes, with a labeled pip": ticket 04, which wires the label first, changes that one constant to the labeled-pip wording; use the constant as it then stands and check it says "pip".
- **Optional**: the passenger-jet comparison ("about N hours by passenger jet" at 900 km/h) as one line in the panel and the list if it fits; drop it if the panel is crowded and say so.
- **Controls** live in `RulerHud.tsx` (the stub from ticket 05): a Play and Pause, the rate presets, the clock. They read and write the shared Scene state's playback rate and track position (ticket 05's module: use it, do not edit it). Any touch, key, wheel or tap stops the ruler and acts on its own meaning (spec Slice 10, rule 1). Space plays and pauses, as ticket 05 binds it.
- New strings in a new `src/lib/scene/copy.ruler.ts` with its test, not in `copy.ts`.

**Blocked by:** 05.

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser and a person's eye; reduced motion setting.

**Removes:** Nothing.

**Size:** M.

**Status:** done (2026-12-06, on branch connected-system-06, not merged)

Files you own: the ruler layer file and `RulerHud.tsx` (the stubs from tickets 04 and 05), `copy.ruler.ts` and its test, and new pure helpers for the ruler in `src/lib/scene/` (for example `ruler.ts` and its test). Do not edit the canvas component, the Scene state module, `track.ts`, `space.ts`, `copy.ts`, `NeoObject.tsx` or `Earth.tsx`. If an arrival marker needs a hook on the NEO marker, mount it from the ruler layer (a label positioned from the NEO's world position), not from `NeoObject.tsx`.

- [x] Tests first: pure ruler helpers (the camera travel distance at a given elapsed time and rate: 1x passes 1 lunar distance in 1.2822 s within 0.001; 20x passes it 20 times faster; which NEOs have been reached at a given distance; the clock text for a known elapsed time and rate always names the multiple; zero and very large inputs stay finite), and `copy.ruler.ts` (non-empty, no alarm words, American spelling), seen failing first.
- [x] Runtime check, screenshots on the far and close-pass fixture days: the ruler running at 20x, an arrival marker lighting, the clock with its multiple, the ring labels; the Today stop still reachable by `Esc` and by a tap on its stop at any moment of a run. The builder says what was not seen.
- [x] Reduced motion: no pulse, no auto-run; the ring labels and light times are shown still (how you checked).
- [x] The clock names the multiple at every rate, including 1x ("1x light speed") (a test on the text).
- [x] No calm-tone word breaks the caption rule: a test that no caption or label emits "danger", "threat", "most dangerous" or "hazardous" alone.
- [x] `./wf check` passes.

## Comments

- **Built** (builder, 2026-12-06): `ruler.ts` (pure: travel distance, light time traveled, reached NEOs, day-pace multiple, rates, ring radii, track position at a distance) with its test; `rulerController.ts` (its own small store: status idle, running or paused; multiple; light time traveled; `tick` moves the shared track position) with its test; `useRulerState.ts`; `copy.ruler.ts` with its test; `RulerHud.tsx` (Play and Pause, the rate presets, the clock, and the stop-on-any-input listeners); `RulerLayer.tsx` (frame tick, rings at 10 and 100 lunar distances, the pulse, ring and arrival labels). Nothing in tickets 04 or 05's files, `space.ts`, `copy.ts`, `track.ts`, the canvas or `NeoObject.tsx` was edited. Tests: 296 pass in `./wf check`.
- **Tests first**: `ruler.test.ts` and `copy.ruler.test.ts` were run and seen failing (modules missing) before the modules were written. `rulerController.test.ts` was written alongside its module, not seen failing first; its one later change (a stop keeps the last clock reading) was seen failing first.
- **Rates**: 1x, 20x, 200x, and a day-pace preset worked from the Today stop's distance so the pull-back's distance crosses in about 6 seconds (79x on the far fixture day, 5.3x on the close one), rounded to two significant figures.
- Decided without the user: the ruler runs from the camera's current place outward to the end of the track (the Today stop); Play from the end starts again from Earth. The clock is the light time traveled since Play (elapsed seconds times the multiple); after a stop it keeps its last reading until the next Play.
- Decided without the user: the ruler does not write `playbackRate` (the ticket says controls read and write it). `playbackRate` 1 is the track's baseline pace and the controller divides its move durations by it; a light-speed multiple written there would slow every later move between stops. The ruler keeps its multiple in its own store. Say if you want the shared field used.
- Decided without the user: Space plays and pauses the ruler only once it has started (running or paused); from idle Space is still ticket 05's (play the pull-back). Tab does not stop the ruler (it only moves focus). Esc stops the ruler and then does ticket 05's Esc: from between stops that goes to the Earth stop, from beyond Today to Today. The Today stop itself is reached by its button (tapped or clicked at any moment of a run: checked, 8 cases at two moments).
- Decided without the user: arrival labels show only while the ruler runs or is paused, or under reduced motion (they would crowd the default view with 20 NEOs). Each reads "light takes X to reach it", the `NASA` tag, and the "worked from NASA's Miss distance" note as a tooltip and as screen-reader text (not printed on screen, to keep it short). Labels that overlap fade out (still in the page for a screen reader); reached ones keep their place first. A ring's label waits until the ring is 40 CSS pixels in radius, so on a far day at Today the 1 lunar distance label is not drawn (its ring is a few pixels wide).
- Decided without the user: no drei `Html` (it raises the React "synchronously unmount a root" dev warning, as ticket 04 found); labels are plain DOM over the canvas, moved each frame, like `EarthPip`.
- **Passenger-jet line**: not built (optional; the panel is already four rows tall on a phone).
- **Left open**: ring and arrival labels use the true layout's distances; they hide when `distanceMode` is above 0 (ticket 10 may want compressed labels). The NEO labels can still sit on Earth's pip label on a far day on a phone (`EarthPip` is not mine). The phone shows the ruler panel above the readout; it takes about 80 CSS pixels of the Scene's height.
- **Runtime check** (`runtime-checks/2026-12-06-ticket-06/rc.mjs`; headless Chromium on software GL, dev server on port 3066, stopped): screenshots in `~/rc-cs06/shots/` (not committed) at 1280x800 and 390x844 on both fixture days: ruler at 20x on the far day (markers light at 107 to 168 lunar distances), 1x on the close day (markers light at 0.38 to 11 s), the clock naming the multiple at every rate, ring labels, the pulse's scale equal to the camera's distance. Stops: Esc, a tap or click on a stop, wheel, a key, a press or tap on the Scene and a slider press each stop the run, at 0.4 s and 2.5 s in. One 0.4 s case (key x) found the clock at 0 s: the run had not ticked yet on a slow software-GL frame. Space pauses, resumes. Reduced motion (1280 and 390, both days): no ruler panel, no pulse, Space starts nothing, the slider does not move, the three ring labels and every arrival label are in the page.
- **Not seen**: a real touch device; a real GPU frame rate (software GL only, so the 0.1 s frame cap slows the run on this machine); the pulse by eye as a thin ring against the Earth framing (seen in one screenshot only, faint); reduced motion switched on while a run is in progress (tested in the controller only); the ruler at the end of the track (controller test only).
