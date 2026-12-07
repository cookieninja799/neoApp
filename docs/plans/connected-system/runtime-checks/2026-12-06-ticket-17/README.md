# Runtime check: ticket 17 (rocks, sunlight, and the light pulse)

- **Date:** 2026-12-06
- **Branch:** `connected-system-17`
- **Environment:** Headless Chromium (`chromium_headless_shell-1248`) on SwiftShader software GL; Next.js dev server on `http://localhost:3117`
- **Command:** `node docs/plans/connected-system/runtime-checks/2026-12-06-ticket-17/rc.mjs all`
- **Viewports:** Desktop `1280x800`, phone `390x844` (2x DPR, touch enabled)
- **Fixtures:** `?fixture=far` (`fx-far-1`, hazardous `fx-far-2`) and `?fixture=close` (`fx-close-1`, hazardous `fx-close-3`)

## What was checked

1. **NEO views (`shots/*-nearest.png`, `shots/*-hazardous.png`, `shots/desktop-earth-lit-ref.png`):**
   - Craters, raised rims, and ridges visible on `fx-far-1` and `fx-close-1` at both desktop and phone widths, with hard sunlight matching Earth's day side (`SUN_DIRECTION = [16, 12, 26]`) and a dark shadow side (not pale).
   - Potentially hazardous rocks (`fx-far-2`, `fx-close-3`) read as warm ochre-brown, cratered rocks with visible ridges and sunlit top-right crescents on both desktop and phone widths (calm, no red, no pulsing).
   - Console errors: `[]` across all runs.
2. **Light ruler pulse at 20x (`shots/*-ruler-mid.png`, `shots/*-ruler-today.png`):**
   - Every shot captured with `ruler-pulse` `visible: true` on both fixture days and both viewport widths (phone switched from compressed to True first).
   - The expanding blue-white wavefront (bright leading edge at `distanceAtTrackPosition` with soft cyan inward trailing glow) is visible concentric with the 10 LD / 100 LD rings in every mid-travel and Today-scale frame, constant brightness (no flash).
3. **Reduced motion (`shots/desktop-close-reduced.png`):**
   - `reducedMotion: 'reduce'`: `pulsePresent: false`, `noSpin: true` (rock quaternion unchanged over 2.5 s), lights cut immediately within 250 ms from overview (`1.05 / 0.75 / 2.6 / 0.65`) to NEO-view (`0.08 / 0 / 3.6 / 0.65`).
4. **20-NEO rock build time:**
   - Eager `buildRockGeometry` for 20 NEOs: desktop (`96x72`) median `161.9 ms` (~`8.1 ms`/rock); phone (`32x24`) median `15.7 ms` (~`0.8 ms`/rock). `RockyNeo.tsx` builds lazily on first need (`0 ms` on mount).

## What was not seen

- Real GPU rendering (SwiftShader software GL only).
- A real touch device (touch emulated in Chromium).
- Live NASA NeoWs feed data (committed `far` and `close` fixtures only).
