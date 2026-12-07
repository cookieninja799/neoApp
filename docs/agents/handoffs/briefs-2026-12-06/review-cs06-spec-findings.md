# Spec Review: connected-system-06 (06: The light ruler)

**Branch:** `connected-system-06` (`901927a`) vs base `aee7a99`
**Ticket:** `docs/plans/connected-system/issues/06-light-ruler.md`
**Spec:** `docs/plans/connected-system/spec.md` (Slice 6, Slice 3 reduced motion, Slice 10 rule 4, Testing Decisions, Captions)
**Checks:** `./wf check` reported passing on `901927a` (296 tests; not rerun per brief).

---

## Findings (most severe first)

1. **[Spec deviation — needs user/coordinator call] `RulerHud.tsx` / `rulerController.ts` does not read or write `sceneStore.playbackRate`**
   - **Ticket requirement:** "Controls live in `RulerHud.tsx` (the stub from ticket 05): a Play and Pause, the rate presets, the clock. They read and write the shared Scene state's playback rate and track position (ticket 05's module: use it, do not edit it)."
   - **What the diff does:** `rulerController.ts` (`src/lib/scene/rulerController.ts:28-36, 94-96`) keeps `multiple` in its own store (`rulerController`), and `RulerHud.tsx` (`src/components/Scene/RulerHud.tsx:31, 99`) reads/writes `ruler.multiple` via `rulerController.setMultiple(rate)`. `sceneStore.playbackRate` is never read or written.
   - **Builder's rationale:** `sceneState.ts:8` defines `playbackRate: 1` as the track's 6-second baseline pace, and `trackController.ts:75` divides stop-to-stop move durations by `playbackRate`. Writing a light-speed multiple there would alter later stop-to-stop moves. The builder flagged this in `Decided without the user:` ("Say if you want the shared field used").
   - **Impact:** Technically sound to avoid breaking `trackController`, but it is an explicit deviation from the ticket that should be confirmed with the user.

2. **[Minor — ownership list] `docs/plans/connected-system/spec.md` edited outside the code ownership list**
   - `docs/plans/connected-system/spec.md:25` changes ticket 06's table status from `ready-for-agent` to `done`. (Also added/edited: `docs/plans/connected-system/issues/06-light-ruler.md` and `docs/plans/connected-system/runtime-checks/2026-12-06-ticket-06/rc.mjs`.)

3. **[Minor — UX] Arrival labels disappear as soon as a ruler run finishes**
   - `RulerLayer.tsx:346, 365` sets `showNeos: trueLayout && (engaged || reducedRef.current)` where `engaged` is `status !== "idle"`. When `rulerController.tick` reaches the end of the track (`u >= 1` at `src/lib/scene/rulerController.ts:138`), it sets `status: "idle"`, which immediately hides all NEO arrival labels.

4. **[Minor — runtime check artifacts] Runtime screenshots not committed**
   - `docs/plans/connected-system/runtime-checks/2026-12-06-ticket-06/rc.mjs` is committed, while the screenshots are noted as saved outside the repo (`~/rc-cs06/shots/`).

---

## Item-by-item check against the ticket

- **Rates:**
  - `1x` is light speed (`1.2822` s per lunar distance within `0.001` via `LIGHT_SECONDS_PER_LUNAR_DISTANCE` in `src/lib/scene/ruler.ts:34-39`).
  - Opt-in: `INITIAL_RULER_STATE` starts `status: "idle"`, `multiple: 1`; `tick` is a no-op when `idle`.
  - Faster presets: `LIGHT_SPEED_RATES = [1, 20, 200]` plus `dayPaceMultiple(today.distance)` (`src/lib/scene/ruler.ts:89-96`, `DAY_CROSSING_SECONDS = 6`) merged and sorted in `rulerRates`. Buttons show `{rate}x` with `aria-label` `"<rate>x light speed"` (and `", crosses the day in about 6 seconds"` on the day pace).
  - Clock: `clockLine` (`src/lib/scene/copy.ruler.ts:27-29`) always formats `${rateLabel(multiple)} · light time traveled ${formatDuration(lightSecondsTraveled)}`, producing `"1x light speed"` at `1x` and never posing as real time.
- **Arrival markers:**
  - Uses `lightTravelTimeLine` via `arrivalLine` (`src/lib/scene/copy.ruler.ts:32-34`), with `lightTravelSeconds(stop.neoDistance * EARTH_RADIUS_KM)` from `space.ts`.
  - Tagged `NASA` (`NASA_TAG`) with `WORKED_FROM_NOTE` (`"worked from NASA's Miss distance"`) as `title` and `sr-only` text (`src/components/Scene/RulerLayer.tsx:314-325`).
  - Lit calmly via `ARRIVAL_LIT_CLASS` (`border-sky-300 bg-sky-950/90 text-sky-50 transition-colors duration-500`), never pulsing or alarm-colored.
  - Mounted from `RulerLayer.tsx`; `NeoObject.tsx` is untouched.
- **The pulse:**
  - Thin, faint expanding `<lineLoop>` (`PULSE_COLOR = "#9fc2f2"`, `opacity: 0.4`, `depthWrite: false`) scaled to `distanceAtTrackPosition(current, scene.trackPosition)` while `engaged && current && trueLayout` (`src/components/Scene/RulerLayer.tsx:350-359`).
  - Under reduced motion: `<lineLoop>` is not rendered (`!reducedMotion`), `RulerHud` returns `null`, `rulerController.setReducedMotion(true)` stops any run and blocks `play()`/`toggle()`, and `showNeos` stays `true` so arrival labels and ring labels are shown still.
- **Ring labels:**
  - `RING_LUNAR_DISTANCES = [1, 10, 100]` (`src/lib/scene/ruler.ts:21`).
  - `RulerLayer.tsx` draws rings at `10` and `100` LD (`MoonOrbitRing` draws `1` LD) and creates DOM labels for `1`, `10`, and `100` LD using `ringLabel` in lunar distances and light travel time (`src/lib/scene/copy.ruler.ts:37-40`). Ring labels wait until the ring is at least `40` CSS px in radius (`RING_LABEL_MIN_RADIUS_PX`) and fade out (`opacity-0`) if overlapping a NEO label.
- **Earth's pip wording:**
  - `EARTH_UNDER_PIXEL_LABEL` in `src/lib/scene/copy.ts:17-18` reads `"Earth, a pip smaller than a pixel at this scale"` and is used by `EarthPip.tsx`.
- **Optional passenger-jet line:**
  - Dropped ("not built (optional; the panel is already four rows tall on a phone)") and explicitly stated in the ticket comments.
- **Controls & input handling (`RulerHud.tsx`):**
  - `RulerHud.tsx` has Play/Pause, rate presets, and the clock. Uses `sceneStore.trackPosition` via `rulerController.tick`, but does **not** use `sceneStore.playbackRate` (Finding 1).
  - Capture-phase `keydown`, `pointerdown`, and `wheel` listeners stop the ruler on any input outside `[data-ruler]` (except modifier keys and `Tab`) and let the event act on its own meaning.
  - `Space` toggles play/pause of the ruler once started (`running`/`paused`); from `idle`, `SceneHud` handles `Space` for the pull-back.
  - `Esc` stops the ruler and falls through to `SceneHud` / `trackController.escape()` (which moves to Today from beyond Today, or to Earth from between Earth and Today); the Today stop button in `TrackReadout` remains clickable at any moment of a run.
- **New strings in `copy.ruler.ts`:**
  - All new strings live in `src/lib/scene/copy.ruler.ts` with `src/lib/scene/copy.ruler.test.ts`; `copy.ts` is untouched.
  - Tested for non-empty strings, no alarm words (`danger`, `dangerous`, `most dangerous`, `threat`, `threats`, `hazardous` alone), American spelling, `"1x light speed"` at `1x`, no `"real time"` on non-real-time rates, and `NASA_TAG` / `WORKED_FROM_NOTE`.

---

## Files outside the ticket's ownership list

- **Forbidden files (all untouched):** `SceneCanvas.tsx`, `sceneState.ts`, `track.ts`, `space.ts`, `copy.ts`, `NeoObject.tsx`, `Earth.tsx`.
- **Other files touched in the diff:**
  - `docs/plans/connected-system/spec.md` (status table row for ticket 06)
  - `docs/plans/connected-system/issues/06-light-ruler.md` (status, checkboxes, comments)
  - `docs/plans/connected-system/runtime-checks/2026-12-06-ticket-06/rc.mjs` (runtime check script)

---

## Tests check

- **Exist & assert what the ticket says:**
  - `src/lib/scene/ruler.test.ts`: asserts `1x` passes 1 LD in `1.2822` s within `0.001`, `20x` is 20x faster, `100` LD at `1x` ~ `128.22` s, `reachedNeoIds`, `dayPaceMultiple` ~ 6s, `rulerRates` sorted/unique, `ringRadiusEarthRadii`, `trackPositionAtDistance` inverse & clamping, and finite outputs for zero/negative/NaN/`1e300`/`Infinity`.
  - `src/lib/scene/copy.ruler.test.ts`: asserts non-empty strings, no alarm words, American spelling, `"1x light speed"` at `1x`, clock names multiple at every rate, no `"real time"` on non-real-time rates, `arrivalLine`, `ringLabel`, `NASA_TAG`, `WORKED_FROM_NOTE`.
  - `src/lib/scene/rulerController.test.ts`: asserts idle start, play/pause/toggle/stop, rate change preserving position & clock, end-of-track stop, `MAX_FRAME_SECONDS` cap, reduced motion, no-track, subscriber notifications, bad multiples.
- **Would they fail before the change?** Yes — `ruler.ts`, `copy.ruler.ts`, and `rulerController.ts` did not exist before `connected-system-06`.

---

## Builder's `Decided without the user:` evaluation

1. **Outward from current position; Play from end restarts at Earth; clock keeps last reading after stop:** Reasonable default; minor note that `u >= 1` sets `status: "idle"` and hides arrival labels (Finding 3).
2. **Not writing `sceneStore.playbackRate`:** **Should go to the user** (or coordinator) to confirm, since it directly conflicts with the ticket text, even though the builder's technical reason (`trackController.ts` divides 6s move durations by `playbackRate`) is valid.
3. **`Space` only toggles ruler once started; `Tab` does not stop; `Esc` uses ticket 05's `escape()`:** Reasonable and accessible.
4. **Arrival labels shown only when engaged or under reduced motion; `WORKED_FROM_NOTE` in `title` + `sr-only`; overlap decluttering; 40 px minimum radius for ring labels:** Reasonable for readability and calm tone.
5. **Plain DOM labels over canvas instead of drei `Html`:** Good choice, consistent with `EarthPip.tsx`.
