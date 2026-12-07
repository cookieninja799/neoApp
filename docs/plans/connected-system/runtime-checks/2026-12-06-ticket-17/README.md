# Runtime check: ticket 17 (rocks, sunlight, and the light pulse)

- **Date:** 2026-12-07 (rebased onto `master` after tickets 14 and 18)
- **Branch:** `connected-system-17`
- **Environment:** Headless Chromium (`chromium_headless_shell-1248`) on SwiftShader software GL; Next.js dev server on `http://localhost:3117`
- **Command:** `node docs/plans/connected-system/runtime-checks/2026-12-06-ticket-17/rc.mjs all`
- **Viewports:** Desktop `1280x800`, phone `390x844` (2x DPR, touch enabled)
- **Fixtures:** `?fixture=far` (`fx-far-1`, hazardous `fx-far-2`) and `?fixture=close` (`fx-close-1`, hazardous `fx-close-3`)

## What was checked (observed directly in each PNG)

1. **NEO views (`shots/*-nearest.png`, `shots/*-hazardous.png`, `shots/desktop-earth-lit-ref.png`):**
   - `desktop-close-hazardous.png` (`fx-close-3`, 1280×800): warm ochre-brown rock completely clear of the HUD card, sunlit crescent on top-right, **2 clearly countable craters** (one deep crater bowl with bright raised rim at bottom-center, a second carved crater on the left limb, plus a notched rim on the lower right).
   - `phone-close-hazardous.png` (`fx-close-3`, 390×844): same warm ochre-brown rock with **2 visible craters** (deep lower-center bowl with raised rim and left-limb indentation) and sunlit upper-right rim.
   - `desktop-far-hazardous.png` (`fx-far-2`, 1280×800): warm ochre-brown rock with sunlit top-right rim, **2 visible craters** (deep bowl on lower-left, crater notch on upper-left/lower-right) and surface ridges.
   - `phone-far-hazardous.png` (`fx-far-2`, 390×844): warm ochre-brown rock with sunlit rim, **1–2 crater indentations** visible on the lower-left and notched silhouette.
   - `desktop-far-nearest.png` / `desktop-close-nearest.png` / phone equivalents: cool-grey cratered rocks with hard sunlight from `SUN_DIRECTION` (`[16, 12, 26]`, matching Earth's day side in `desktop-earth-lit-ref.png`) and a dark shadow side.
   - Console errors: `[]` across all runs.

2. **Light ruler pulse at 20x (`shots/*-ruler-mid.png`, `shots/*-ruler-today.png`):**
   - Note on scale: at 6–662 lunar distances, Earth is a sub-pixel dot at the center of the rings (not visible as a globe). The luminous electric-cyan-white arc concentric with the thin `10 lunar distances` and `100 lunar distances` rings is the expanding light pulse (`ruler-pulse`, `visible: true` in all 8 shots).
   - **Real Today stop frames:**
     - `desktop-far-ruler-today.png`: readout `110 million km from Earth, 287 lunar distances` (`Today's NEOs: closest (fixture far 1) at 105 lunar distances`), all four NEOs with ticket 14's stacked name + lit arrival labels, full `100 lunar distances` ring in center, glowing cyan-white wavefront sweeping past `(fixture far 4)`.
     - `phone-far-ruler-today.png`: readout `255 million km from Earth, 662 lunar distances`, glowing cyan-white wavefront across upper-middle of frame.
     - `desktop-close-ruler-today.png`: readout `8.1 million km from Earth, 21.1 lunar distances`, full `10 lunar distances` ring inside, glowing cyan-white wavefront outside it.
     - `phone-close-ruler-today.png`: readout `16 million km from Earth, 41.7 lunar distances`, glowing cyan-white wavefront clearly visible between the `10 LD` and `100 LD` rings.
   - **Mid-travel frames:**
     - `desktop-far-ruler-mid.png` (`3.7 million km, 9.64 LD`), `desktop-close-ruler-mid.png` (`2.4 million km, 6.27 LD`), `phone-far-ruler-mid.png` (`6.8 million km, 17.7 LD`), `phone-close-ruler-mid.png` (`2.2 million km, 5.6 LD`): glowing cyan-white wavefront visible with soft inward trail, no flash.

3. **Reduced motion (`shots/desktop-close-reduced.png`):**
   - `reducedMotion: 'reduce'`: `pulsePresent: false`, `noSpin: true` (rock quaternion unchanged over 2.5 s), lights cut immediately within 250 ms from overview (`1.05 / 0.75 / 2.6 / 0.65`) to NEO-view (`0.08 / 0 / 3.6 / 0.65`).

4. **20-NEO rock build time:**
   - Eager `buildRockGeometry` for 20 NEOs: desktop (`96x72`) median `161.9 ms` (~`8.1 ms`/rock); phone (`32x24` before fix round 2; now `48x36` for sharper phone craters). `RockyNeo.tsx` builds lazily on first need (`0 ms` on mount).

## What was not seen

- Real GPU rendering (SwiftShader software GL only).
- A real touch device (touch emulated in Chromium).
- Live NASA NeoWs feed data (committed `far` and `close` fixtures only).
