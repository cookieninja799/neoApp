# Runtime check: ticket 17 (rocks, sunlight, and the light pulse)

- **Date:** 2026-12-07 (fix round 3, rebased onto `master` after tickets 14 and 18)
- **Branch:** `connected-system-17`
- **Environment:** Headless Chromium (`chromium_headless_shell-1248`) on SwiftShader software GL; Next.js dev server on `http://localhost:3117`
- **Command:** `node docs/plans/connected-system/runtime-checks/2026-12-06-ticket-17/rc.mjs all`
- **Viewports:** Desktop `1280x800`, phone `390x844` (2x DPR, touch enabled)
- **Fixtures:** `?fixture=far` (`fx-far-1`, hazardous `fx-far-2`) and `?fixture=close` (`fx-close-1`, hazardous `fx-close-3`)

## What was checked (directly observed in each PNG)

1. **NEO views (`shots/*-nearest.png`, `shots/*-hazardous.png`, `shots/desktop-earth-lit-ref.png`):**
   - Luminance and warmth (`mean(R - B)`) measured over rock pixels (`lum > 18`) inside each rock's projected bounding box in the saved PNG:
     - `desktop-close-hazardous.png` (`fx-close-3`, 1280×800): median luminance **103.0 / 255** (p90 136.2), warmth **+38.2** (vs `desktop-close-nearest.png` median 87.8, warmth -8.6). Warm tan-ochre day side on top-right, dark shadow side on bottom-left. **3 whole craters** countable on the visible face (large bottom-center bowl, mid-left crater, upper-left-center crater) plus 2 limb craters on left and right edges.
     - `phone-close-hazardous.png` (`fx-close-3`, 390×844): median luminance **102.2 / 255** (p90 135.2), warmth **+37.3** (vs `phone-close-nearest.png` median 81.9, warmth -8.4). Warm day side and dark shadow side; **3 craters** readable (bottom-center, mid-left, right edge).
     - `desktop-far-hazardous.png` (`fx-far-2`, 1280×800): median luminance **83.7 / 255** (p90 120.1), warmth **+33.9** (vs `desktop-far-nearest.png` median 84.6, warmth -8.6). Warm tan-ochre day side on top-right, dark shadow side on bottom-left; **3 whole craters** countable (deep bottom-right bowl with bright rim, mid-right crater, mid-left crater) plus a shallower lower-left depression.
     - `phone-far-hazardous.png` (`fx-far-2`, 390×844): median luminance **86.9 / 255** (p90 122.1), warmth **+34.2** (vs `phone-far-nearest.png` median 81.8, warmth -8.4). Warm day side and dark shadow side; **3 craters** readable (bottom-right, mid-right, mid-left).
   - Console errors: `[]` across all runs.

2. **Light ruler pulse at the Today stop and mid-travel (`shots/*-ruler-today.png`, `shots/*-ruler-mid.png`):**
   - Note on scale: at 6–757 lunar distances, Earth is a sub-pixel dot at the center of the rings. The luminous cyan-white arc concentric with the thin `10 LD` and `100 LD` rings is the expanding light pulse (`ruler-pulse`, `visible: true` in all 8 shots).
   - **Today stop frames (no `ArrowLeft`; slider at `1000/1000`; readout stop name is `Today`, with ruler paused after mid-travel so the pulse stays engaged at Today):**
     - `desktop-far-ruler-today.png`: slider `1000`, readout `Today · 142 million km from Earth, 369 lunar distances · light takes 7 min 53 s to reach it`, `Today` button active, all 4 far NEOs with lit arrival labels, `100 LD` ring in center, glowing cyan-white wavefront sweeping above.
     - `phone-far-ruler-today.png`: slider `1000`, readout `Today · 291 million km from Earth, 757 lunar distances · light takes 16 min 11 s to reach it`, glowing cyan-white wavefront across upper-middle of frame.
     - `desktop-close-ruler-today.png`: slider `1000`, readout `Today · 9.5 million km from Earth, 24.6 lunar distances · light takes 32 s to reach it`, `Today` button active, `10 LD` and Moon rings inside, glowing cyan-white wavefront outside them.
     - `phone-close-ruler-today.png`: slider `1000`, readout `Today · 19.3 million km from Earth, 50.2 lunar distances · light takes 1 min 4 s to reach it`, glowing cyan-white wavefront clearly visible between the `10 LD` and `100 LD` rings.
     - Note: clicking `ruler-play` while already at `Today` (`trackPosition >= 0.999`) restarts the ruler from Earth (`trackPosition = 0`) per ticket 06's `rulerController.ts:103-104`.
   - **Mid-travel frames:** `desktop-far-ruler-mid.png` (`3.3M km / 8.52 LD`), `phone-far-ruler-mid.png` (`7.2M km / 18.7 LD`), `desktop-close-ruler-mid.png` (`2.5M km / 6.63 LD`), `phone-close-ruler-mid.png` (`2.6M km / 6.75 LD`): glowing cyan-white wavefront visible with soft inward trail, no flash.

3. **Reduced motion (`shots/desktop-close-reduced.png`):**
   - `reducedMotion: 'reduce'`: `pulsePresent: false`, `noSpin: true` (rock quaternion unchanged over 2.5 s), lights cut immediately within 250 ms from overview (`1.05 / 0.75 / 2.6 / 0.65`) to NEO-view (`0.08 / 0 / 3.6 / 0.25`).

4. **20-NEO rock build time:**
   - Eager `buildRockGeometry` for 20 NEOs: desktop (`96x72`) median `161.9 ms` (~`8.1 ms`/rock); phone (`32x24` before fix round 2; now `48x36` for sharper phone craters). `RockyNeo.tsx` builds lazily on first need (`0 ms` on mount).

## What was not seen

- Real GPU rendering (SwiftShader software GL only).
- A real touch device (touch emulated in Chromium).
- Live NASA NeoWs feed data (committed `far` and `close` fixtures only).
