# Runtime check: ticket 17 (rocks and NEO-view sunlight)

- **Date:** 2026-12-08 (fix round 10, `master`'s camera restored)
- **Branch:** `connected-system-17`
- **Environment:** Headless Chromium (`chromium_headless_shell-1248`) on SwiftShader software GL; Next.js dev server on `http://localhost:3117` (branch) and `http://localhost:3118` (`master` baseline)
- **Commands:**
  - Branch: `node docs/plans/connected-system/runtime-checks/2026-12-06-ticket-17/rc.mjs all`
  - `master` baseline: `RC_BASE=http://localhost:3118/ RC_OUT=docs/plans/connected-system/runtime-checks/2026-12-06-ticket-17/shots/before-master node docs/plans/connected-system/runtime-checks/2026-12-06-ticket-17/rc.mjs neo`
- **Viewports:** Desktop `1280x800`, phone `390x844` (2x DPR, touch enabled)
- **Fixtures:** `?fixture=far` (`fx-far-1`, hazardous `fx-far-2`) and `?fixture=close` (`fx-close-1`, hazardous `fx-close-3`)
- **Scope note:** The light-ruler pulse is **not** part of ticket 17 (moved to the guided tour; `RulerLayer.tsx` matches `master`, `pulseProfile.ts` and ruler shots deleted). `track.ts`, `track.test.ts`, and `neoView.test.ts` are identical to `master`.

## What was checked (directly observed in the PNGs and script output)

1. **NEO-view sunlight rig (verified in script light readouts):**
   - Overview rig (`shots/desktop-earth-lit-ref.png`): ambient `1.05` (`#d4e4f7`), hemisphere `0.75` (`#c8def7`), key `2.6` (`#fff8ee`) at `[16, 12, 26]`, fill `0.65` (`#9fc2f2`) at `[-18, -10, -16]`. The opening Earth disc in `shots/desktop-earth-lit-ref.png` is lit across its visible face (no visible night-side terminator in this still).
   - NEO-view rig (all 8 rock shots, sRGB hex): ambient `0.07` (`#6b84a6`), hemisphere `0`, key `3.6` (`#fffaf0`) strictly at `SUN_DIRECTION` `[16, 12, 26]`, rear fill `0.22` (`#466899`) at `[-16, -12, -26]`.
   - Geodesic `IcosahedronGeometry` mesh (`detail: 32` desktop = 21,780 faces; `detail: 24` phone = 12,500 faces, 43% fewer faces, zero poles, zero UV seam); `18` standard craters (`0.14–0.28` rad) vs `14` larger, deeper hazardous craters (`0.18–0.32` rad).

2. **Before-and-after pairs from `master` (same NEO, same viewport, same `master` camera):**
   - `shots/before-master/desktop-far-nearest.png` -> `shots/desktop-far-nearest.png` (`fx-far-1`, 1280×800, `dot = +0.8795`, `28.4°`): pale flat-shaded icosahedron with no craters and no dark side (median lum **174.8**, warmth -31.6) -> smooth grey cratered rock with a sunlit upper-right face and dark lower-left shadow side (median lum **82.9**, `33,719` px > 18 lum, warmth -4.3; 3–4 rimmed craters wholly inside the outline; slight scalloping/beading visible along crater rim edges).
   - `shots/before-master/phone-far-nearest.png` -> `shots/phone-far-nearest.png` (`fx-far-1`, 390×844): pale flat-shaded rock (median lum **173.0**, warmth -32.9) -> smooth grey cratered rock with lit and dark sides (median lum **80.8**, `22,675` px, warmth -4.3; slight rim scalloping on the ordinary rock).
   - `shots/before-master/desktop-close-nearest.png` -> `shots/desktop-close-nearest.png` (`fx-close-1`, 1280×800, `dot = +0.9225`, `22.7°`): pale flat-shaded rock (median lum **177.0**, warmth -34.0) -> smooth grey cratered rock with lit and dark sides (median lum **81.8**, `35,330` px, warmth -4.2).
   - `shots/before-master/phone-close-nearest.png` -> `shots/phone-close-nearest.png` (`fx-close-1`, 390×844): pale flat-shaded rock (median lum **175.0**, warmth -34.8) -> smooth grey cratered rock with lit and dark sides (median lum **78.8**, `22,258` px, warmth -4.1).
   - `shots/before-master/desktop-far-hazardous.png` -> `shots/desktop-far-hazardous.png` (`fx-far-2`, 1280×800): pale flat-shaded dodecahedron (median lum **155.9**, warmth +35.0) -> **backlit** (`dot = -0.7685`, `140.2°`; only `1,921` px > 18 lum, median **53.8**, warmth +16.0; dark eclipsed disk with a thin warm sunlit rim on the upper-right).
   - `shots/before-master/phone-far-hazardous.png` -> `shots/phone-far-hazardous.png` (`fx-far-2`, 390×844): pale flat-shaded dodecahedron (median lum **155.0**, warmth +33.7) -> **backlit** (`dot = -0.7685`, `140.2°`; `1,708` px > 18 lum, median **53.1**, warmth +16.6; dark eclipsed disk with a thin warm upper-right rim).
   - `shots/before-master/desktop-close-hazardous.png` -> `shots/desktop-close-hazardous.png` (`fx-close-3`, 1280×800): pale flat-shaded dodecahedron (median lum **164.2**, warmth +37.0) -> **backlit** (`dot = -0.9021`, `154.4°`; `901` px > 18 lum, median **79.7**, warmth +11.3; dark eclipsed disk with a thin warm upper-right rim).
   - `shots/before-master/phone-close-hazardous.png` -> `shots/phone-close-hazardous.png` (`fx-close-3`, 390×844): pale flat-shaded dodecahedron (median lum **162.1**, warmth +38.5) -> **backlit** (`dot = -0.9021`, `154.4°`; `816` px > 18 lum, median **71.8**, warmth +8.6; dark eclipsed disk with a thin warm upper-right rim).
   - **Why the shipped hazardous shots are backlit:** `master`'s camera places the viewer on the anti-sunward side of both `fx-far-2` (`dot = -0.7685`) and `fx-close-3` (`dot = -0.9021`) while the sun is fixed at `SUN_DIRECTION` (`[16, 12, 26]`) with `0.07` ambient and `0.22` rear fill. Guided-tour ticket 05 places the rock camera.
   - Console errors: `[]` across all runs.

3. **Hazardous rock craters (judged on `shots/f7b63f3-sun-side-camera/`):**
   - **Same mesh and lights as this commit, taken with a camera that is not shipped (`f7b63f3`), kept only to show the craters.** Between `f7b63f3` and this commit, `rockGeometry.ts` only cached the identical welded unit geodesic sphere template per tier and derived `ROCK_VIEW_REACH_CLAMP` from `NEO_VIEW_ROCK_REACH` (same value `1.249`); vertices, normals, colors, craters, and lights are unchanged.
   - The ticket's hazardous-shot bar (`fix-cs17-5.md`: at least 3 craters wholly inside the outline with a visible rim, no spikes or tears, a lit and a dark side) is judged on these four shots:
     - `shots/f7b63f3-sun-side-camera/desktop-far-hazardous.png` (`fx-far-2`, 1280×800): warm ochre day side on upper-right, dark shadow side on lower-left; **3 whole rimmed craters** wholly inside the outline (center, lower-left, lower-right); no spikes or tears.
     - `shots/f7b63f3-sun-side-camera/phone-far-hazardous.png` (`fx-far-2`, 390×844): warm ochre day side, dark shadow side; **3 whole rimmed craters** wholly inside the outline (center, lower-left, lower-right); no spikes or tears.
     - `shots/f7b63f3-sun-side-camera/desktop-close-hazardous.png` (`fx-close-3`, 1280×800): warm ochre day side, dark shadow side; **4 whole rimmed craters** wholly inside the outline (upper-center, center-left, lower-right, mid-right); no spikes or tears.
     - `shots/f7b63f3-sun-side-camera/phone-close-hazardous.png` (`fx-close-3`, 390×844): warm ochre day side, dark shadow side; **4 whole rimmed craters** wholly inside the outline (upper-center, center-left, lower-right, mid-right); no spikes or tears.

4. **Reduced motion (`shots/desktop-close-reduced.png`, `shots/phone-close-reduced.png`):**
   - Desktop (`1280x800`, `reducedMotion: 'reduce'`): `noSpin: true` (rock quaternion unchanged over 2.5 s), lights cut immediately within 250 ms from overview (`1.05 / 0.75 / 2.6 / 0.65`) to NEO-view (`0.07 / 0 / 3.6 / 0.22`), `errors: []`.
   - Phone (`390x844`, `reducedMotion: 'reduce'`): `noSpin: true`, lights cut immediately within 250 ms from overview to NEO-view, `errors: []`.

5. **Rock geometry build time for a 20-NEO day (measured in Node, 5-run median):**
   - Before caching the welded unit geodesic sphere template: desktop `1172.8 ms` (`58.64 ms/rock`), phone `604.9 ms` (`30.24 ms/rock`).
   - After caching (`getGeodesicTemplate` in `rockGeometry.ts`): desktop **`213.9 ms` (`10.69 ms/rock`)**, phone **`127.6 ms` (`6.38 ms/rock`)**.
   - Because `RockyNeo.tsx` builds lazily on first need (and latches on first activation), a 20-NEO day pays `0 ms` on mount and builds only the rock opened in a NEO view (`~6.4 ms` phone, `~10.7 ms` desktop).

## What was not seen

- Real GPU rendering (SwiftShader software GL only).
- A real touch device (touch emulated in Chromium).
- Live NASA NeoWs feed data (committed `far` and `close` fixtures only).
- Camera movement / transitions between views (`rc.mjs` captures settled stills after waiting; `Next NEO` is not pressed by the script).
- A still showing Earth's night-side terminator, or Earth and a rock together in one NEO-view frame (by code both use `SUN_DIRECTION`; Earth in frame at a rock belongs to guided-tour 05).
- A lit hazardous fixture rock from `master`'s shipped camera (both `fx-far-2` and `fx-close-3` are backlit from `master`'s camera; craters are shown in `shots/f7b63f3-sun-side-camera/`).
- The light-ruler pulse (moved out of ticket 17).
