# Runtime check: guided-tour 04 (beat 3, light crosses the rings while the camera holds still), 2026-12-10

Build `097d134` on branch `guided-tour-04`. `npx next dev --webpack -p 3000`, Playwright's Chromium (headless, SwiftShader: **software WebGL**, so frame rates here say nothing about a device), fixture days `?fixture=far` and `?fixture=close` (the page's own date reads 2026-12-06). Sizes: 1280x800 ("desktop") and 390x844 touch/mobile ("phone"). Real clock throughout.

Run: `node check.mjs --label run1` (about 8 min), writing `output-run1.txt` and `shots/run1/`. A later run uses another label and never overwrites this one. `--only=beat3,fps,reduced,free` picks sections.

## How it reads the page

`window.__tour` (getTour, getScene), `window.__scene.get()` (camera, the mesh `ruler-pulse`), and the DOM: `tour-light-clock`, `ruler-arrival-*`, `ruler-ring-label-*`, `tour-caption-light` (`data-placement`), `tour-captions-live` (a MutationObserver), `tour-compressed-label`, `tour-skip`, `tour-next`. The ruler's own state is not on window, so the light's start is the first change of the clock text after the step into beat 3. The camera is read as `trackPosition`, `distanceMode` and the camera's position and quaternion (equal within 1e-9). On the desktop, SwiftShader draws 2 frames a second, so a timed reading can land late; each INFO line gives the actual time it was read.

## Scenarios

- `beat3` (both days, both sizes): readings and a shot at about 0.5, 1.3, 5 and 12 s after the light starts, then the end (every arrival lit); the delay from the step to the clock moving; the clock text and rate; arrival lines; ring labels; jet caption text, placement and line count; compressed label; pulse mesh; overlapping boxes. Also: the camera at all five moments (scenario 2); phone: caption and clock above Skip and Next (3); the live region (6).
- `fps` (both days, both sizes): rAF callbacks from 1 s to 4 s after the light starts, on an idle page.
- `reduced` (both days, both sizes): beat 3's still frame.
- `free` (close day, both sizes): Skip, wait for the camera to stop, dim line (More first on the phone) then "Light speed", "Run at light speed"; arrival lines while running and paused (Space); resume at the top rate until the end, arrivals hide; camera unchanged; then hover (desktop) or tap (phone) the closest NEO at rest.

## Results, run1: 56 passed, 9 failed (the failures are findings, below)

**Held**
- The clock starts about 0.1 to 1.9 s after the step into beat 3 (phone 119 to 219 ms for it to show, about 150 to 220 ms to move; desktop 0.6 to 1.9 s, slow frames).
- Close day: 1x throughout (clock rates seen: only "1x light speed"). Far day: 1x at 0.5 s, then 79x (desktop) and 160x (phone) once past the Moon's orbit.
- The camera does not move in beat 3: `trackPosition` 1, `distanceMode` 1 and camera pose identical at 5 moments, on both days, both sizes (desktop 0,13.1664,9.2179; phone 0,26.7622,18.7364).
- Every run ends: all four arrivals `data-lit="true"` reading "light has reached it" (desktop 33 s far / 43 s close after the start, phone about 14 s).
- Jet caption text: "Light takes 2 min 14 s to reach (fixture far 1). A passenger jet would take about 5.1 years." (close: "0.38 s ... about 5 days"), on the bottom edge (`data-placement="bottom-edge"`) at both sizes. Lines: desktop 4 to 5 measured (caption about 256 px wide), phone 3. Phone clock: 1 line, caption bottom 756, clock bottom 776, Skip top 788: both above Skip and Next.
- Live region: exactly one non-empty text in beat 3, the jet caption (with its NASA source tag), on all four runs.
- Pulse mesh `ruler-pulse` present and visible while the light runs; gone once the run ends (far day: before the 5 s reading).
- Reduced motion: no pulse mesh, no clock; 3 ring labels and the jet caption shown.
- Free exploration (close day): the strip opens with "Run at light speed"; the camera does not move (desktop u 1, phone u 1, same pose before and after); arrivals show while running and while paused; all hide when the run ends (within 0.5 s of the end). Desktop paused showed 2 of 4 where running showed 3 of 4 (the others had been reached or were off the drawn view; not chased).
- Frame rate: phone 14.3 fps (far) and 12.0 fps (close); desktop 2.0 and 1.7 fps (software WebGL, 1280x800).

**Did not hold**
1. **Arrival lines are never shown in beat 3**, on any day or size, at any moment, including the end state. All four `[data-testid^="ruler-arrival-"]` elements keep the `hidden` class (`display:none`), though their text is right ("light has reached it", `data-lit="true"` at the end). So no NEO gets a "light reaches it in N s" line, the phone shows 0/4 arrival labels, and the "shown arrival elements are in the page, not display:none" check has nothing to find. In `RulerLayer.tsx` the lines are handed to the labels layer (`sceneLabelShared.arrivals`, a file outside this ticket) and `hidden` is added unless it wants them; that decision looks like the cause. Free run shows them.
2. **Reduced motion: the NEOs' still light times are not shown** ("light takes 13.7 s to reach it" is in the DOM in `ruler-arrival-words-*` but under `hidden`): 0 of 4 on every run. Same cause as 1.
3. **Close-pass day at 1280x800: "Distances compressed" is shown** (`[data-testid="tour-compressed-label"]`) and the Scene is `distanceMode` 1 throughout beat 3. The brief expects true proportion there, with no label.
4. **Ring labels overlap each other.** Compressed rings sit close together, so the three labels (`ruler-ring-label-1`, `-10`, `-100`) overlap in boxes and text: desktop close (shots t1_3, t5, end: "100 lunar distances" over "1 lunar distance · Moon"), phone far and close. Phone far: `ring-10` and `ring-100` overlap the `neo-label-fx-far-4` pill. Desktop far (rings well spread) has no overlap.
5. Desktop reduced close: the jet caption overlaps the `fx-close-4` name pill.

**Not seen**
- Pulse uniforms (the material exposes no numeric uniforms), so the front's distance is not checked against the light's. Its scale grows (far desktop 2.49 to 9.26; close 2.66 to 6.3) and it is drawn.
- Real-device frame rate, motion between frames (desktop frames 0.5 s apart), live NASA days.
- The 1.3 s reading on slow desktop frames was taken at 9 s (far) and 8 s (close) after the start; the far-day 1.3 s moment already is past the Moon's orbit there (79x). The phone's 1.3 s reading was at 2.2 to 2.4 s.
- Free-run hover/tap: the name pill shows for the NEO at rest, **no arrival line shows with it** (0 arrivals), as the brief expected for now. The tap on the phone did not open the NEO view (beat "ended" still).

## What the shots show (read by eye)

- Against prototype B (`full-proto-b-1280_01-t5.png`, `run-proto-b-light-1280_03-pulse-20x-4s.png`): the glow is the same idea, a wide soft light ring with a bright rim that sweeps out, and it reads as a glowing expanding wave. Here it is paler and hazier (grey-blue, less saturated, rim less bright) than B's saturated blue-white, and in the compressed view it fills most of the screen on the close day (clipped at the bottom edge by Skip/Next). B shows NEO boxes with ETAs and a side panel; this build in beat 3 shows no NEO name or arrival label at all on the desktop (no pills, no arrival lines), only dots and trails, so the "who is the light reaching" reading B has is missing.
- Against master "before" (`full-master-light-1280_01-light-3s.png`, `..._03-light-20s.png`): the camera used to travel with panels and a slider; now the camera is still and only the light moves, which is the point of the ticket. The light visibly crosses the Moon's ring and the outer rings with the camera held (far day t0_5 to t1_3: the pulse grows past the ring labelled "1 lunar distance"). On the close day the rings are nearly stacked, so the light crossing the rings is hard to read.
- Wrong-looking: ring labels stacked on each other at the top of the picture (close day desktop); the Scene compressed at 1280x800 on the close day; pulse over Earth? No: the disc is dark in the middle and Earth is clear. Jet caption sits on the bottom edge, not beside the closest NEO, at both sizes; it does not cover a stack of labels but a four-line box sits just above Skip and Next.

## Run2 (build `b35e2f5`, 2026-12-10): 101 passed, 5 failed

Run: `node check.mjs --label run2` (485 s), `output-run2.txt`, `shots/run2/`. Same scenarios and sizes as run1. Run1's files are untouched.

**Expectations changed in `check.mjs` (what the new build is meant to do; none loosened to pass)**
- Beat 3 arrival lines: now required shown (not `hidden`, not display:none) at every moment and the end on all four NEOs; text "light reaches it in …" then "light has reached it"; each still counting at 0.5 s must read less by 1.3 s; each must sit under its own name pill (INFO). Reduced motion still expects "light takes … to reach it" for every NEO (unchanged, now reachable).
- Free exploration: new check that hover (desktop) or tap (phone) on a NEO at rest shows its name pill and its arrival time (run1 expected no arrival line).
- Distance mode: new check, `distanceMode` 0 on the close day at 1280x800 (and no "Distances compressed" label), 1 on the far day and on the phone. The label check itself already expected that.
- Jet caption: phone must read "By jet to the closest: about 5.1 years" / "about 5 days" with a NASA tag, and be 1 line. Desktop accepts the old or the new wording (the build still shows the long one). Desktop close day: `data-placement="beside"` required.
- Overlaps by selector, per kind, over all 5 readings: ring label x ring label, arrival x arrival, arrival x ring label, jet caption x name pill / arrival; the same for the reduced frame.
- Reduced "ring labels and the jet caption show": was "all 3 ring labels drawn", now "at least one", because ring labels now give way (opacity-0) to inner ones or to name stacks by design. This is the only one relaxed; it still FAILS on the phone far day (0 drawn).

**Held**
- Beat 3 arrival lines: every NEO shows one on both days at both sizes except fx-close-2 (see below); they count down (e.g. far desktop "2 min 14 s" > "1 min 10 s" > "light has reached it"; close "10.2 s" > "8.3 s" > "6.5 s" > "4.8 s" > reached) and end "light has reached it". Stacked under their own pill in all runs.
- Reduced motion: all four far-day NEOs show "light takes 2 min 14 s to reach it" etc. on both sizes; no pulse, no clock; no overlaps.
- Close day desktop: true proportion, `distanceMode` 0, no compressed label; camera pose still equal at 5 moments (0,1217.96,852.70); far day and phone mode 1 with the label.
- Phone jet caption: "By jet to the closest: about 5.1 years" / "about 5 days" + NASA, 1 line at all four moments, bottom edge, above Skip (caption bottom 756, clock 776, Skip 788).
- Desktop close: jet caption `beside` the closest NEO, no overlap with any name pill or arrival line, 5 lines of text at 256 px.
- No overlaps of ring label x ring label, arrival x arrival, arrival x ring label, caption x pill/arrival in any beat 3 run (ring labels give way: close desktop shows 2 of 3, phone close 1 of 3, far desktop 3 of 3).
- Clock: starts 0.2 s to 2 s after the step, 1x at 0.5 s; close day 1x throughout; far day 79x (desktop) / 160x (phone) after the Moon's orbit. Camera does not move in free run; arrival lines show running and paused and hide at the end. Hover (desktop) and tap (phone) on fx-close-1 at rest show its name and "light takes 0.4 s to reach it". Live region: one non-empty text, the jet caption (NASA tag included), on all four runs. No page errors.
- Frame rate (software WebGL): phone 14.3 fps far, 13 fps close; desktop 2 fps far, 1 fps close.

**Did not hold**
1. `[data-testid="ruler-arrival-fx-close-2"]` is never shown in beat 3 on the close day (desktop 3/4, phone 3/4 at every moment; also hidden in reduced motion on the phone close day). fx-close-2 is the "+1 nearby" NEO folded into fx-close-1's name stack (both sizes), so its own pill and arrival line are not drawn. Reading: by design of the stack, or a gap in the brief's "every NEO"; not chased.
2. Reduced, desktop close: jet caption overlaps `neo-label-fx-close-4` and `ruler-arrival-fx-close-4` (also in run1).
3. Reduced, phone far: 0 of 3 ring labels drawn (all hidden); the relaxed "at least one" check fails. Phone close reduced shows 1 of 3.

**Not seen**
- Pulse uniforms, real-device frame rate, live NASA days (as run1). The desktop's 1.3 s readings were taken at 12 to 13 s (slow frames); on the far day that is already past the Moon's orbit.
- Tap on the phone leaves the tour in "ended"; the check reads the name and arrival only.

**By eye (run2)**: beat-3 shots beside `full-proto-b-close-1280_01-t5.png`. Far desktop t1_3: every NEO has its pill with the countdown stacked under it, the glow is a wide soft band crossing the Moon ring and 10 LD ring while Earth and the framing are unchanged. Close desktop t5: true proportion, the front (about 3.3 LD at 4.2 s) has passed the Moon ring, fx-close-3 at 4.4 LD reads "in 1.5 s", the jet caption sits beside fx-close-1 without covering it. Phone close t0_5: one-line jet caption above Skip and Next, three arrival lines. The glow is paler and hazier than prototype B's saturated blue-white rim. In the far shot the ring labels are pale and the 10 LD label sits on a dark chip over the glow; "1 lunar distance" label is partly lost against the glow.

## Run3 (build `927d878`, 2026-12-10): 105 passed, 3 failed

Run: `node check.mjs --label run3` (502 s), `output-run3.txt`, `shots/run3/`. Run1 and run2 files untouched.

**Changed in `check.mjs`**: added a reduced-motion jet caption placement check on the desktop (close day `beside`, far day `bottom-edge`). The ring-label expectation stays "at least 1 of 3" (not restored to 3, see below). Nothing else loosened.

**Held**
- Reduced desktop close: jet caption `beside`, no overlap with `neo-label-fx-close-4` / `ruler-arrival-fx-close-4` (run2 failure fixed). Beat 3 desktop close also `beside` at all 5 moments; far day `bottom-edge`.
- No overlaps of any kind (ring x ring, arrival x ring, caption x pill/arrival) in any run.
- Ring labels: desktop far 3 of 3; desktop close 1 of 3 (`ring-10` only); phone close 1 of 3 (`ring-1` only).

**Did not hold**
1. Reduced, phone far: `ruler-ring-label-1`, `-10`, `-100` all hidden (0/3); the "at least 1" check fails. Beat 3 phone far also 0 drawn at all 5 readings. At 390 px the far-day rings run past both screen edges and the NEO stacks sit on the upper and lower arcs, so no spot round the ring was accepted. Not the hoped result (at least one visible).
2. `ruler-arrival-fx-close-2` hidden on the phone close day (3/4 at every moment, beat 3 and reduced; the two "every NEO" checks fail). Same as run2: it is the "+1 nearby" NEO folded into fx-close-1's stack.

**Why "at least 1" stays**: all 3 ring labels show only on desktop far. Labels give way where the ring is not wide enough or the spot is taken: desktop close hides `ring-1` (Moon ring, small, inside fx-close-1/2 stack) and `ring-100` (off screen); phone close hides `ring-10` and `ring-100` (off screen); phone far hides all three (see 1).

**By eye (run3)**: reduced-desktop-close: jet caption sits just above-left of fx-close-1 (leader to its dot), clear of the name pills and arrival lines; only the 10 LD label shows, at the top of its ring, clear of everything, none over Earth and none off screen. The small Moon ring has no label. reduced-phone-far: Earth, 4 NEO stacks, one-line caption above Skip/Next, no ring labels at all, the rings run off both edges. beat3-phone-far-t1_3: glow ring crosses the rings, stacks and arrival counts clear, no ring labels, nothing jumping or off screen.


## Run3b (phone far day only, src with RING_LABEL_ANGLES_DEG over the whole ring, uncommitted): 25 passed, 0 failed

`node check.mjs --label run3b --sizes phone --fixtures far --only beat3,reduced` (55 s), `output-run3b.txt`, `shots/run3b/`. check.mjs gained `--sizes`, `--fixtures` and a `RINGDIAG` read (classList, transform, offsetWidth, distanceMode, canvas, camera) at beat 3 t=0.5 s and in the reduced frame.

Scene: distanceMode 1, trackPosition 1, canvas 390x844, camera (0, 26.76, 18.74), fov 45. Same in beat 3 and reduced.
- `ruler-ring-label-1`: (c) visible, transform translate(195px, 593px), width 257. It now sits at the near (bottom) side of the ring, under Earth, clear of the stacks.
- `ruler-ring-label-10`: (b) `opacity-0`, not `hidden`: placeRingLabel passed every early return; no spot round the ring was clear (label 219 px wide on a 390 px screen; the ring runs past both edges). Parked at (195, 80).
- `ruler-ring-label-100`: (b) `opacity-0`, same reason, width 256, parked at (195, 22).

So the earlier all-hidden result was spots, not an early return; none is `hidden`. The two outer rings cannot fit a 220 to 260 px label on the screen. By eye (reduced-phone-far.png): the Moon label shows under the ring at about y 593, clear of Earth, the stacks and Skip/Next.

## Run4 (after rebase onto origin/master): 106 passed, 2 failed

`node check.mjs --label run4` (486 s), `output-run4.txt`, `shots/run4/`. Full run, both days, both sizes, no expectation changed. Earlier runs untouched.

**Did not hold**
1. Phone close day: `ruler-arrival-fx-close-2` not shown (3/4 at every moment), and in reduced motion (`fx-close-2: hidden`). Same cause as run2 and run3: folded into fx-close-1's "+1 nearby" stack.

**Held, better than run3**: the ring-label "at least 1 of 3" check passes everywhere, including the phone far day (1 of 3: `ring-1` under Earth, as in run3b; `ring-10` and `-100` stay `opacity-0`). No overlaps, no page errors. Desktop close shows fx-close-2's arrival line.
