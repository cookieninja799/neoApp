# Runtime check: ticket 17 (rocks and NEO-view sunlight)

- **Date:** 2026-12-07 (fix round 6)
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

2. **Sun-facing nearest NEO views (`shots/desktop-far-nearest.png`, `shots/phone-far-nearest.png`, `shots/desktop-close-nearest.png`, `shots/phone-close-nearest.png`):**
   - NEO-view rig verified on the Three.js scene lights (in sRGB hex): ambient `0.07` (`#6b84a6`), hemisphere `0`, key `3.6` (`#fffaf0`) strictly at `SUN_DIRECTION` `[16, 12, 26]`, rear fill `0.22` (`#466899`) at `[-16, -12, -26]`.
   - Geodesic `IcosahedronGeometry` mesh (`detail: 32` desktop = 21,780 faces; `detail: 24` phone = 12,500 faces, 43% fewer faces, zero poles, zero UV seam).
   - `shots/desktop-far-nearest.png` (`fx-far-1`, 1280×800): `33,057` pixels above `lum > 18`, median luminance **84.8 / 255** (p90 111.8), warmth **-4.4**. Cool grey rock lit from the upper-right with a dark lower-left shadow side; 3–4 smooth rimmed craters wholly inside the outline, zero spikes, tears, torn bottom flange, or beaded rims.
   - `shots/phone-far-nearest.png` (`fx-far-1`, 390×844): `22,561` pixels above `lum > 18`, median luminance **81.7 / 255** (p90 110.8), warmth **-4.3**. Same smooth cratered silhouette and upper-right day / lower-left night split, zero spikes or tears.
   - `shots/desktop-close-nearest.png` (`fx-close-1`, 1280×800): `35,210` pixels above `lum > 18`, median luminance **82.7 / 255** (p90 115.8), warmth **-4.2**. Smooth rimmed craters (3–4 wholly inside the outline), clean lit/shadowed crater bowls, zero spikes, tears, or black notches.
   - `shots/phone-close-nearest.png` (`fx-close-1`, 390×844): `22,082` pixels above `lum > 18`, median luminance **79.5 / 255** (p90 115.0), warmth **-4.1**. Smooth rimmed craters, zero spikes or tears.

3. **Backlit Potentially hazardous NEO views (`shots/desktop-far-hazardous.png`, `shots/phone-far-hazardous.png`, `shots/desktop-close-hazardous.png`, `shots/phone-close-hazardous.png`):**
   - Under strict `SUN_DIRECTION` (`[16, 12, 26]`) with `0.07` ambient (`#6b84a6`) and `0.22` rear fill (`#466899`), both `fx-far-2` and `fx-close-3` sit on the anti-sunward side of their NEO-view cameras, so the camera views their eclipsed night side:
     - `shots/desktop-far-hazardous.png` (`fx-far-2`, 1280×800): only **`1,706` pixels** above `lum > 18` (median **56.9 / 255**, p90 91.2, warmth **+16.4**). 95%+ of the rock disk is near-black night side with a thin warm sunlit crescent rim along the upper-right edge; **0 countable whole craters** on the lit face. Silhouette is smooth with zero spikes or tears.
     - `shots/phone-far-hazardous.png` (`fx-far-2`, 390×844): **`1,688` pixels** above `lum > 18` (median **56.9 / 255**, p90 99.4, warmth **+17.4**). Same eclipsed night side with a thin warm upper-right crescent rim; **0 countable whole craters**. Smooth outline, zero spikes or tears.
     - `shots/desktop-close-hazardous.png` (`fx-close-3`, 1280×800): **`918` pixels** above `lum > 18` (median **80.6 / 255**, p90 128.6, warmth **+11.7**). 97%+ dark eclipsed disk with a thin warm sunlit sliver on the upper-right rim; **0 countable whole craters**. Smooth outline, zero spikes or tears.
     - `shots/phone-close-hazardous.png` (`fx-close-3`, 390×844): **`786` pixels** above `lum > 18` (median **66.6 / 255**, p90 112.8, warmth **+6.9**). Same eclipsed disk with a thin warm upper-right rim; **0 countable whole craters**. Smooth outline, zero spikes or tears.
   - Console errors: `[]` across all runs.

4. **Reduced motion (`shots/desktop-close-reduced.png`, `shots/phone-close-reduced.png`):**
   - Desktop (`1280x800`, `reducedMotion: 'reduce'`): `noSpin: true` (rock quaternion unchanged over 2.5 s), lights cut immediately within 250 ms from overview (`1.05 / 0.75 / 2.6 / 0.65`, `#d4e4f7 / #c8def7 / #fff8ee / #9fc2f2`) to NEO-view (`0.07 / 0 / 3.6 / 0.22`, `#6b84a6 / #c8def7 / #fffaf0 / #466899`), `errors: []`.
   - Phone (`390x844`, `reducedMotion: 'reduce'`): `noSpin: true`, lights cut immediately within 250 ms from overview to NEO-view, `errors: []`.

## What was not seen

- Real GPU rendering (SwiftShader software GL only).
- A real touch device (touch emulated in Chromium).
- Live NASA NeoWs feed data (committed `far` and `close` fixtures only).
- Earth and a NEO rock together in one un-orbited NEO-view frame: on `master`, `track.ts` places Earth 51–56° off-axis from every NEO view, and dragging to orbit exits the NEO view (ticket 07). Earth's day side is shown separately in `shots/desktop-earth-lit-ref.png`.
- The light-ruler pulse (removed from ticket 17).
