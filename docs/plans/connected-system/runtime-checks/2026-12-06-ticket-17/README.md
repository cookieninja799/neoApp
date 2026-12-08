# Runtime check: ticket 17 (rocks, sunlight, and the light pulse)

- **Date:** 2026-12-07 (fix round 4, rebased onto `master` after tickets 14 and 18)
- **Branch:** `connected-system-17`
- **Environment:** Headless Chromium (`chromium_headless_shell-1248`) on SwiftShader software GL; Next.js dev server on `http://localhost:3117`
- **Command:** `node docs/plans/connected-system/runtime-checks/2026-12-06-ticket-17/rc.mjs neo` (ruler shots kept from round 3)
- **Viewports:** Desktop `1280x800`, phone `390x844` (2x DPR, touch enabled)
- **Fixtures:** `?fixture=far` (`fx-far-1`, hazardous `fx-far-2`) and `?fixture=close` (`fx-close-1`, hazardous `fx-close-3`)

## What was checked (directly observed in each full and cropped PNG)

1. **NEO views (`shots/*-nearest.png`, `shots/*-hazardous.png`, `shots/desktop-earth-lit-ref.png`):**
   - Luminance and warmth (`mean(R - B)`) measured over rock pixels (`lum > 18`) inside each rock's projected bounding box in the saved PNG:
     - `desktop-close-hazardous.png` (`fx-close-3`, 1280×800): median luminance **102.0 / 255** (p90 135.2), warmth **+38.4** (vs `desktop-close-nearest.png` median 86.8, warmth -8.6). Warm tan-ochre day side on top-right, dark shadow side on bottom-left. **4 whole rimmed craters** wholly inside the outline on the lit face (upper-left, upper-center-right, mid-right, bottom-center), each with a bright lit rim edge and a shadowed inner wall from 3D geometry.
     - `phone-close-hazardous.png` (`fx-close-3`, 390×844): median luminance **99.2 / 255** (p90 133.9), warmth **+37.6** (vs `phone-close-nearest.png` median 82.8, warmth -8.4). Warm day side and dark shadow side; **4 whole rimmed craters** wholly inside the outline on the lit face (upper-left, upper-center, mid-right, bottom-center).
     - `desktop-far-hazardous.png` (`fx-far-2`, 1280×800): median luminance **83.2 / 255** (p90 119.2), warmth **+34.5** (vs `desktop-far-nearest.png` median 85.8, warmth -8.6). Warm tan-ochre day side on top-right, dark shadow side on bottom-left; **4 whole rimmed craters** wholly inside the outline on the lit face (top-center, upper-right, mid-left, lower-right), each with a bright lit rim and shadowed inner bowl, plus a 5th crater at bottom-left.
     - `phone-far-hazardous.png` (`fx-far-2`, 390×844): median luminance **83.9 / 255** (p90 121.1), warmth **+34.3** (vs `phone-far-nearest.png` median 82.8, warmth -8.4). Warm day side and dark shadow side; **4 whole rimmed craters** wholly inside the outline on the lit face (top-center, upper-right, mid-left, lower-right).
   - Console errors: `[]` across all runs.

2. **Light ruler pulse at the Today stop and mid-travel (`shots/*-ruler-today.png`, `shots/*-ruler-mid.png`, unchanged from round 3):**
   - Note on scale: at 6–757 lunar distances, Earth is a sub-pixel dot at the center of the rings. The luminous cyan-white arc concentric with the thin `10 LD` and `100 LD` rings is the expanding light pulse (`ruler-pulse`, `visible: true` in all 8 shots).
   - **Today stop frames (no `ArrowLeft`; slider at `1000/1000`; readout stop name is `Today`, with ruler paused after mid-travel so the pulse stays engaged at Today):**
     - `desktop-far-ruler-today.png`: slider `1000`, readout `Today · 142 million km from Earth, 369 lunar distances · light takes 7 min 53 s to reach it`.
     - `phone-far-ruler-today.png`: slider `1000`, readout `Today · 291 million km from Earth, 757 lunar distances · light takes 16 min 11 s to reach it`.
     - `desktop-close-ruler-today.png`: slider `1000`, readout `Today · 9.5 million km from Earth, 24.6 lunar distances · light takes 32 s to reach it`.
     - `phone-close-ruler-today.png`: slider `1000`, readout `Today · 19.3 million km from Earth, 50.2 lunar distances · light takes 1 min 4 s to reach it`.
   - **Mid-travel frames:** `desktop-far-ruler-mid.png` (`3.3M km / 8.52 LD`), `phone-far-ruler-mid.png` (`7.2M km / 18.7 LD`), `desktop-close-ruler-mid.png` (`2.5M km / 6.63 LD`), `phone-close-ruler-mid.png` (`2.6M km / 6.75 LD`).

3. **Reduced motion (`shots/desktop-close-reduced.png`):**
   - `reducedMotion: 'reduce'`: `pulsePresent: false`, `noSpin: true` (rock quaternion unchanged over 2.5 s), lights cut immediately within 250 ms from overview (`1.05 / 0.75 / 2.6 / 0.65`) to NEO-view (`0.08 / 0 / 3.6 / 0.25`).

4. **20-NEO rock build time:**
   - `RockyNeo.tsx` builds rock geometry lazily on first need (`0 ms` on 20-NEO mount; desktop `128x96`, phone `64x48`).

## What was not seen

- Real GPU rendering (SwiftShader software GL only).
- A real touch device (touch emulated in Chromium).
- Live NASA NeoWs feed data (committed `far` and `close` fixtures only).
