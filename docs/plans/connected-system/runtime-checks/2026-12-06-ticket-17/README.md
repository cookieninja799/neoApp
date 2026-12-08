# Runtime check: ticket 17 (rocks and NEO-view sunlight)

- **Date:** 2026-12-07 (fix round 8, sun-facing NEO-view camera)
- **Branch:** `connected-system-17`
- **Environment:** Headless Chromium (`chromium_headless_shell-1248`) on SwiftShader software GL; Next.js dev server on `http://localhost:3117`
- **Command:** `node docs/plans/connected-system/runtime-checks/2026-12-06-ticket-17/rc.mjs all` (uses real Playwright `click()` / `tap()` / `selectOption()`; on phone taps `readout-more` before tapping `Closest NEO`)
- **Viewports:** Desktop `1280x800`, phone `390x844` (2x DPR, touch enabled)
- **Fixtures:** `?fixture=far` (`fx-far-1`, hazardous `fx-far-2`) and `?fixture=close` (`fx-close-1`, hazardous `fx-close-3`)
- **Scope note:** The light-ruler pulse is **not** part of ticket 17 (removed per fix-round-6 decision; `RulerLayer.tsx` restored to `origin/master`, `pulseProfile.ts` and all ruler shots deleted).

## What was checked (directly observed in each PNG in `shots/`)

1. **Earth day-side reference (`shots/desktop-earth-lit-ref.png`):**
   - Overview rig at Earth stop: ambient `1.05` (`#d4e4f7`), hemisphere `0.75` (`#c8def7`), key `2.6` (`#fff8ee`) at `[16, 12, 26]`, fill `0.65` (`#9fc2f2`) at `[-18, -10, -16]`.
   - Earth's sunlit side is on the upper-right; terminator curves down toward the lower-left shadow side.

2. **NEO-view sunlight rig & camera placement (all 8 rock shots):**
   - NEO-view rig verified on the Three.js scene lights (in sRGB hex): ambient `0.07` (`#6b84a6`), hemisphere `0`, key `3.6` (`#fffaf0`) strictly at `SUN_DIRECTION` `[16, 12, 26]`, rear fill `0.22` (`#466899`) at `[-16, -12, -26]`.
   - Camera stand-off in `track.ts` places the camera 45° off `SUN_DIRECTION` (`dot ≈ 0.707 >= 0.5`) on the sun-facing side for every NEO while keeping Earth `> 45°` off-axis (edge marker `Earth DRAWN` visible on the frame edge). Moves from overview -> nearest NEO -> hazardous NEO (`Next NEO`) land centered on the rock above the card with no jump or clipping.
   - Geodesic `IcosahedronGeometry` mesh (`detail: 32` desktop = 21,780 faces; `detail: 24` phone = 12,500 faces, 43% fewer faces, zero poles, zero UV seam); `18` standard craters (`0.14–0.28` rad) vs `14` larger, deeper hazardous craters (`0.18–0.32` rad).

3. **Potentially hazardous NEO views (`shots/desktop-far-hazardous.png`, `shots/phone-far-hazardous.png`, `shots/desktop-close-hazardous.png`, `shots/phone-close-hazardous.png`):**
   - `shots/desktop-far-hazardous.png` (`fx-far-2`, 1280×800): `34,414` px > 18 lum, median luminance **86.3 / 255** (p90 121.4), warmth **+38.5**. Warm ochre day side on upper-right, deep black shadow side on lower-left; **3 whole smooth rimmed craters** wholly inside the outline (center, lower-left, lower-right) plus limb craters; zero spikes, tears, or beaded rims.
   - `shots/phone-far-hazardous.png` (`fx-far-2`, 390×844): `19,856` px > 18 lum, median luminance **88.3 / 255** (p90 121.4), warmth **+39.4**. Warm ochre day side, dark lower-left shadow side; **3 whole smooth rimmed craters** wholly inside the outline (center, lower-left, lower-right); zero spikes or tears.
   - `shots/desktop-close-hazardous.png` (`fx-close-3`, 1280×800): `35,402` px > 18 lum, median luminance **88.1 / 255** (p90 116.4), warmth **+38.8**. Warm ochre day side on upper-right, deep black shadow side on lower-left; **4 whole smooth rimmed craters** wholly inside the outline (upper-center, center-left, lower-right, mid-right); zero spikes or tears.
   - `shots/phone-close-hazardous.png` (`fx-close-3`, 390×844): `21,702` px > 18 lum, median luminance **88.0 / 255** (p90 115.4), warmth **+38.8**. Warm ochre day side, dark lower-left shadow side; **4 whole smooth rimmed craters** wholly inside the outline (upper-center, center-left, lower-right, mid-right); zero spikes or tears.

4. **Nearest NEO views (`shots/desktop-far-nearest.png`, `shots/phone-far-nearest.png`, `shots/desktop-close-nearest.png`, `shots/phone-close-nearest.png`):**
   - `shots/desktop-far-nearest.png` (`fx-far-1`, 1280×800): `32,216` px > 18 lum, median luminance **80.0 / 255** (p90 111.8), warmth **-4.2**. Cool grey rock lit from upper-right with dark lower-left shadow side; 4 smooth rimmed craters wholly inside the outline; zero spikes or tears.
   - `shots/phone-far-nearest.png` (`fx-far-1`, 390×844): `20,035` px > 18 lum, median luminance **75.7 / 255** (p90 110.8), warmth **-4.1**. Smooth rimmed craters (4 wholly inside outline), dark shadow side, zero spikes or tears.
   - `shots/desktop-close-nearest.png` (`fx-close-1`, 1280×800): `30,906` px > 18 lum, median luminance **80.0 / 255** (p90 112.8), warmth **-4.2**. Smooth rimmed craters (3–4 wholly inside outline), dark shadow side, zero spikes or tears.
   - `shots/phone-close-nearest.png` (`fx-close-1`, 390×844): `19,190` px > 18 lum, median luminance **83.8 / 255** (p90 112.8), warmth **-4.3**. Smooth rimmed craters, dark shadow side, zero spikes or tears.
   - Console errors: `[]` across all runs.

5. **Reduced motion (`shots/desktop-close-reduced.png`, `shots/phone-close-reduced.png`):**
   - Desktop (`1280x800`, `reducedMotion: 'reduce'`): `noSpin: true` (rock quaternion unchanged over 2.5 s), lights cut immediately within 250 ms from overview (`1.05 / 0.75 / 2.6 / 0.65`, `#d4e4f7 / #c8def7 / #fff8ee / #9fc2f2`) to NEO-view (`0.07 / 0 / 3.6 / 0.22`, `#6b84a6 / #c8def7 / #fffaf0 / #466899`), `errors: []`.
   - Phone (`390x844`, `reducedMotion: 'reduce'`): `noSpin: true`, lights cut immediately within 250 ms from overview to NEO-view, `errors: []`.

## What was not seen

- Real GPU rendering (SwiftShader software GL only).
- A real touch device (touch emulated in Chromium).
- Live NASA NeoWs feed data (committed `far` and `close` fixtures only).
- Earth and a rock together in one NEO-view frame (belongs to the guided tour's rock beat; Earth's day side is shown separately in `shots/desktop-earth-lit-ref.png`).
- The light-ruler pulse (removed from ticket 17).
