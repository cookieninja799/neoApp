# Spec review: `connected-system-08` (commit `2f3f321` vs base `0c95dac`)

Ticket: `docs/plans/connected-system/issues/08-art-earth-sky-bloom.md`
Parent spec: `docs/plans/connected-system/spec.md` (Slice 7, Slice 2 sky & depth notes + log-depth update, Slice 10 rule 5, Assumption 6, Testing Decisions)
Vision: `docs/VISION.md` (principles 2 and 7)
Automated checks: `./wf check` passed on `2f3f321` (215 tests, quoted from brief).

**Verdict: no findings (passes).**

---

## Item-by-item check against ticket and spec

### 1. Earth atmosphere and day/night edge
- **Pass.** `src/components/Scene/Earth.tsx` replaces the plain `meshStandardMaterial` / `meshBasicMaterial` look with custom shaders in `src/components/Scene/earthShaders.ts` while keeping `EarthFallback` unchanged.
- `TexturedEarthSphere` (`EARTH_VERTEX`, `EARTH_FRAGMENT`) shades the lit side toward `SUN_DIRECTION = [16, 12, 26]` (matching `SceneCanvas`'s key light), uses a soft terminator (`smoothstep(-0.2, 0.3, ndotl)`), keeps the dark side readable in deep blue (`nightColor`), adds ocean glint and a faint warm terminator band, soft-caps `dayColor` under the bloom threshold, and adds a Fresnel limb rim (`uRimColor`).
- The atmosphere mesh (`name="earth-atmosphere"`, `scale={EARTH_ATMOSPHERE_SCALE}` = `1.05`, `THREE.BackSide`, `THREE.AdditiveBlending`, `depthWrite={false}`) uses `ATMOSPHERE_VERTEX` and `ATMOSPHERE_FRAGMENT` for a thin rim glow with no hard outer edge.

### 2. Log-depth chunks in every custom `ShaderMaterial`
- **Pass.** `git grep -n "shaderMaterial\|ShaderMaterial" connected-system-08 -- src/` finds exactly three `<shaderMaterial>` usages (`Earth.tsx:63`, `Earth.tsx:101`, `Starfield.tsx:79`), all backed by `src/components/Scene/earthShaders.ts`, and every vertex/fragment shader includes all four `logdepthbuf_*` chunks:
  1. **Earth surface** (`EARTH_VERTEX` / `EARTH_FRAGMENT`, `Earth.tsx:63`):
     - Vertex: `#include <logdepthbuf_pars_vertex>`, `#include <logdepthbuf_vertex>`
     - Fragment: `#include <logdepthbuf_pars_fragment>`, `#include <logdepthbuf_fragment>`
  2. **Earth atmosphere** (`ATMOSPHERE_VERTEX` / `ATMOSPHERE_FRAGMENT`, `Earth.tsx:101`):
     - Vertex: `#include <logdepthbuf_pars_vertex>`, `#include <logdepthbuf_vertex>`
     - Fragment: `#include <logdepthbuf_pars_fragment>`, `#include <logdepthbuf_fragment>`
  3. **Starfield** (`STARS_VERTEX` / `STARS_FRAGMENT`, `Starfield.tsx:79`):
     - Vertex: `#include <logdepthbuf_pars_vertex>`, `#include <logdepthbuf_vertex>`
     - Fragment: `#include <logdepthbuf_pars_fragment>`, `#include <logdepthbuf_fragment>`

### 3. Earth texture & no new third-party runtime assets or dependencies
- **Pass.** `Earth.tsx` uses `EARTH_TEXTURE_PATH` (`/textures/earth-blue-marble.png` from `constants.ts`).
- `package.json` is not in `git diff --stat 0c95dac..connected-system-08` (untouched). `EffectsLayer.tsx` imports `EffectComposer`, `RenderPass`, `UnrealBloomPass`, and `OutputPass` from `three/examples/jsm/postprocessing/*` (part of the already-installed `three`). No new runtime assets were added.

### 4. Star backdrop
- **Pass.** `src/components/Scene/Starfield.tsx` + `src/lib/scene/sky.ts`:
  - Richer field: `STAR_COUNT_DESKTOP = 2600` (vs old `380`), 3 brightness/size classes (`BRIGHTNESS_CLASSES`), 5 calm color classes (`STAR_COLOR_CLASSES`), and a tilted faint band (`BAND_SHARE = 0.32`, `BAND_TILT_RAD = 0.66`, `BAND_HALF_THICKNESS = 0.2`).
  - Camera-attached: `useFrame` copies `camera.position` to `groupRef.current.position`.
  - Depth test off: `depthTest={false}`, `depthWrite={false}`, `renderOrder={-1000}`, `frustumCulled={false}`.
  - Lighter on phones: `starCountFor(phone)` returns `STAR_COUNT_PHONE = 900` when `useSceneTier().phone` is true.

### 5. Desktop-only bloom, hazardous gold ring, and log-depth composer claim
- **Pass.**
  - `EffectsLayer.tsx`: `useSceneTier()` returns `null` when `phone || reducedMotion` is true; `<Bloom />` renders only on desktop with motion enabled.
  - Gold ring: `NeoObject.tsx` is untouched (non-pulsing, `neoHazardousHalo: "#e5b869"` with `opacity={0.9}`). Its linear luminance (~0.52) is well below `BLOOM_THRESHOLD = 0.95`, so it stays a ring and does not glow.
  - Composer + log-depth claim (Assumption 6): Real and verified within the scope of this branch. `EffectComposer` renders the scene via `RenderPass(scene, camera)` into a `THREE.WebGLRenderTarget` (`HalfFloatType`, `samples: 4`) using the canvas renderer's `logarithmicDepthBuffer: true` (`near = 0.05`, `far = 1,000,000`), while `UnrealBloomPass` and `OutputPass` operate on color only. The builder's `rc.mjs` tested this on both `?fixture=far` and `?fixture=close` at Today, close Earth (`9.6` Earth radii), terminator (`8.9` Earth radii), and far camera (`101.6` Earth radii, beyond Moon's orbit) with zero console/page errors. (Note: NEO-view extreme depth ratios up to `1e9` are not tested here because `NeoViewLayer` is still a stub from ticket 04/07.)

### 6. Sky tint hook
- **Pass.** `src/lib/scene/sky.ts` defines `DEFAULT_SKY_TINT = { sky: "#050814", rim: "#6aa6e8" }` (matching `SCENE_COLORS.background` and `SCENE_COLORS.earthAtmosphere`) and `resolveSkyTint(tint)`.
- `Earth({ tint })` defaults to `DEFAULT_SKY_TINT.rim` via `uRimColor`.
- `Starfield({ tint })` leaves `SceneCanvas`'s background untouched when `tint?.sky` is omitted and sets/restores `scene.background` when provided; `EffectsLayer`'s `useFrame` reads `state.scene.background` and ACES-compensates it, so `tint.sky` works with bloom too.

### 7. Layers, palette, and copy
- **Pass.** Only `EffectsLayer.tsx` is filled; `DistanceModeLayer.tsx`, `NeoViewLayer.tsx`, `RulerLayer.tsx`, `TrackLayer.tsx`, and `SceneCanvas.tsx` are untouched, and no other layer was added.
- No red anywhere; gold remains only for Potentially hazardous (`Earth`, `Starfield`, `sky.ts` use blues/slates/warm whites and a faint `0.025` max twilight warmth on Earth's terminator).
- No new user-facing strings; no `copy.art.ts` needed, and `copy.ts` is untouched.

### 8. No data-driven value changes & file ownership
- **Pass.** `git grep -nE "neo\.|space\.|spaceValues|missDistance|diameter|velocity" connected-system-08 -- src/components/Scene/Earth.tsx src/components/Scene/Starfield.tsx src/components/Scene/EffectsLayer.tsx src/components/Scene/artConstants.ts src/components/Scene/earthShaders.ts src/lib/scene/sky.ts src/lib/scene/toneCompensation.ts` returned 0 matches.
- `NeoObject.tsx`, `SceneCanvas.tsx`, `space.ts`, `track.ts`, `copy.ts`, `constants.ts`, and `package.json` are all untouched. Only owned files (`Earth.tsx`, `Starfield.tsx`, `EffectsLayer.tsx`, `artConstants.ts`, `earthShaders.ts`, `sky.ts`, `sky.test.ts`, `toneCompensation.ts`, `toneCompensation.test.ts`), the ticket file, and the ticket-08 runtime-check folder were changed.

### 9. Tests
- **Pass.**
  - `src/lib/scene/sky.test.ts` (9 tests): verifies `generateStarField` determinism for a seed, variation for a different seed, radius band `[0.99 * r, 1.01 * r]`, brightness/color/size classes, non-empty `bandCount < count`, `starCountFor(true) < starCountFor(false)`, and `resolveSkyTint` defaults (`#050814`, `#6aa6e8`) and partial overrides.
  - `src/lib/scene/toneCompensation.test.ts` (3 tests): verifies `compensateForAces` inverts `acesFilmic` for `#050814` linear light, avoids negative outputs on black, and raises dark colors.
  - All 12 tests test new pure modules (`sky.ts`, `toneCompensation.ts`) that did not exist before the change, so they would fail prior to the change. Rendering remains untested by automation per spec "Testing Decisions".

### 10. Phone frame rate vs ticket 04
- **Pass.** Builder's `## Comments` in `08-art-earth-sky-bloom.md` reports both ticket 04's figures (22.3 far, 17.4 close) and ticket 08's four software-GL phone runs (far: 25.8, 27.5, 23.3, 31.9; close: 14.2, 14.9, 17.0, 17.0), within the stated 3.5 fps tolerance (lowest close run is 3.2 under).

### 11. Assessment of `Decided without the user:` lines
None of the five `Decided without the user:` items need to go to the user:
1. Optional `tint?: SkyTintInput` prop on `Earth` and `Starfield` (`sky` sets `scene.background` only when given) — directly implements the ticket's hook spec.
2. `useSceneTier()` gating bloom (`phone || reducedMotion`) and star counts (`900` phone / `2600` desktop) — directly implements ticket/spec tier rules.
3. ACES inverse compensation (`toneCompensation.ts`) on `scene.background` in `EffectsLayer` — preserves the existing `#050814` sky color across tiers.
4. Soft-capping lit Earth surface under `BLOOM_THRESHOLD = 0.95` — keeps snow caps from blooming so only the limb glows and the gold halo stays a ring.
5. Placing new look constants in `artConstants.ts` and leaving unused `STAR_*`/`EARTH_*` constants in `constants.ts` — avoids merge conflicts with parallel tickets.
