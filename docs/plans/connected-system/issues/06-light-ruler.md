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

**Status:** ready-for-agent

Files you own: the ruler layer file and `RulerHud.tsx` (the stubs from tickets 04 and 05), `copy.ruler.ts` and its test, and new pure helpers for the ruler in `src/lib/scene/` (for example `ruler.ts` and its test). Do not edit the canvas component, the Scene state module, `track.ts`, `space.ts`, `copy.ts`, `NeoObject.tsx` or `Earth.tsx`. If an arrival marker needs a hook on the NEO marker, mount it from the ruler layer (a label positioned from the NEO's world position), not from `NeoObject.tsx`.

- [ ] Tests first: pure ruler helpers (the camera travel distance at a given elapsed time and rate: 1x passes 1 lunar distance in 1.2822 s within 0.001; 20x passes it 20 times faster; which NEOs have been reached at a given distance; the clock text for a known elapsed time and rate always names the multiple; zero and very large inputs stay finite), and `copy.ruler.ts` (non-empty, no alarm words, American spelling), seen failing first.
- [ ] Runtime check, screenshots on the far and close-pass fixture days: the ruler running at 20x, an arrival marker lighting, the clock with its multiple, the ring labels; the Today stop still reachable by `Esc` and by a tap on its stop at any moment of a run. The builder says what was not seen.
- [ ] Reduced motion: no pulse, no auto-run; the ring labels and light times are shown still (how you checked).
- [ ] The clock names the multiple at every rate, including 1x ("1x light speed") (a test on the text).
- [ ] No calm-tone word breaks the caption rule: a test that no caption or label emits "danger", "threat", "most dangerous" or "hazardous" alone.
- [ ] `./wf check` passes.

## Comments
