# 10: The compressed view as a named mode

Parent spec: [../spec.md](../spec.md) (Slice 8, Slice 10 rule 6, "Testing Decisions", the compressed overview). Closes scene-rebuild ticket 20 ("True-scale reality check") and takes over the second half of scene-rebuild 22 ("Earth's size in the default view") into this one.

## What to build

Compressed distances stay, as a named mode used at the overview stops, always labeled, and the visitor can switch. The user decided (spec questions 4 and 6, 2026-12-06): the phone's overview is compressed by default with Earth at least 15% of the screen's shorter side; desktop shows true proportion by default with a visible "Distances: true / compressed" control.

- **Compression is a layout parameter**, 0 (true) to 1 (compressed), applied only at the overview stops (Moon, Nearest, Today). Earth and NEO views are always true, on every tier, because Earth's apparent size from a NEO would be a lie otherwise. It is the shared Scene state's distance-mode field (ticket 05's module: use it, do not edit it) driving the space module's `blendedDistance` (ticket 01); the distance mode layer (the stub from ticket 04) places the NEOs by it.
- **The compressed layout** is the old Scene's: Earth 1, the Moon's orbit at 6, the farthest NEO at most 18 (`compressedDistance`, `MOON_ORBIT_RADIUS`, `MAX_NEO_DISTANCE` in `space.ts`), sizes and speeds relative. **Earth's size in the compressed view**: Earth's drawn diameter is at least 15% of the viewport's shorter side with every NEO and the whole Moon's orbit in frame, at 1280 by 800 and at 390 by 844 (the number is the user's answer, question 4; today it is about 6% on desktop and about 14% on a phone). The compressed curve's farthest radius and fit margin may be tightened for the purpose; if 15% cannot be reached with every NEO in frame, report the largest share that holds and why (say it under Comments and do not weaken the test: stop with `needs-info`).
- **The control** (`DistanceModeControl.tsx`, the stub from ticket 05), small, in the legend's neighborhood, on every tier at the overview: "Distances: True | Compressed" (`DISTANCE_CONTROL_LABEL`, `DISTANCE_CONTROL_TRUE_LABEL`, `DISTANCE_CONTROL_COMPRESSED_LABEL` in `copy.ts`), keyboard-operable, a labeled radio group. Switching animates the parameter (instantly under reduced motion). It replaces scene-rebuild 20's "See true scale" toggle with the default reversed on desktop.
- **Phone default**: on the phone tier (the tier flags of scene-rebuild 12, the narrowed version: read them from that one place) the overview stops open compressed; desktop opens true. The visitor's choice then holds for the session.
- **Labeled wherever it shows**: the legend line changes by mode, `TRUE_LEGEND` or `COMPRESSED_LEGEND` from `copy.ts`, in `SceneLegend.tsx` (ticket 09 added its trails line there; keep it), and the readout shows the compressed view's ring labels and the word "compressed" instead of a camera distance (a distance read off a compressed picture would be invented; spec Slice 3). On a compressed NEO, the panel's true numbers are unchanged: compression never touches the order of NEOs by Miss distance, the Potentially hazardous flag or any number.
- Reduced motion: the mode switches still. New strings in a new `src/lib/scene/copy.mode.ts` with its test, not in `copy.ts`.

**Blocked by:** 01, 05, scene-rebuild 12 (the tier flags).

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser and a phone-width emulation.

**Removes:** Nothing of its own: scene-rebuild 20 and 22 are closed into this ticket and ticket 05. The compressed layout is kept, not deleted.

**Size:** M.

**Status:** ready-for-agent

Files you own: the distance mode layer file and `DistanceModeControl.tsx` (the stubs from tickets 04 and 05), `SceneLegend.tsx` and its test (wording by mode), `copy.mode.ts` and its test, and new pure helpers for the compressed fit in `src/lib/scene/` with their tests. Do not edit the track layer file, `track.ts`, the Scene state module, `space.ts`, `copy.ts` or `NeoObject.tsx`.

- [ ] Tests first: the compressed overview's projection test (scene-rebuild 22's): for a far-day fixture and a near-only fixture, at a desktop aspect and a phone aspect, Earth's projected diameter is at least 15% of the shorter side and every NEO and the Moon's orbit are inside the frame; the blend returns true at 0 and compressed at 1 and the NEO order by Miss distance never changes between (a property over the fixtures); the default mode by tier (phone compressed, desktop true, reduced motion unchanged), seen failing first.
- [ ] Runtime check, screenshots of the same day in true and in compressed form at 1280 by 800 and 390 by 844, and the animation between (a still pair is enough for reduced motion): Earth's share measured from the screenshots and reported next to the 15% target; the legend line and the readout say "compressed" in the compressed mode.
- [ ] Earth and NEO views stay true while the control says "Compressed" (stated, with a screenshot of a NEO view).
- [ ] The control is operable by keyboard and its group is labeled (how you checked).
- [ ] `./wf check` passes.

## Comments
