# Standards Review: connected-system-08 (`2f3f321` vs `0c95dac`)

Ticket: `docs/plans/connected-system/issues/08-art-earth-sky-bloom.md`
Check status: `./wf check` passed on `2f3f321` (215 tests, quoted from brief; not rerun).
`package.json`: unchanged (no new dependencies added).

## Standards

No hard violations of `docs/agents/standards.md` or `docs/VISION.md`:
- No user-facing product text was added (American spelling rule in `docs/agents/standards.md` is not triggered).
- Art modules (`Earth.tsx`, `Starfield.tsx`, `EffectsLayer.tsx`, `earthShaders.ts`, `sky.ts`, `toneCompensation.ts`, `artConstants.ts`) read no NEO data (Vision Principle 2).
- `EffectsLayer` returns `null` when `phone || reducedMotion`, skipping `EffectComposer` entirely; `Starfield` uses `starCountFor(phone)` (900 vs 2600) (Vision Principle 7).
- Pure modules (`sky.ts`, `toneCompensation.ts`, `artConstants.ts`, `earthShaders.ts`) have no `three`, `window`, or `matchMedia` at module top level; scene components use `"use client";`.
- Resources are disposed on unmount (`Starfield.tsx` disposes `geometry`; `EffectsLayer.tsx` disposes `composer`; R3F JSX geometries/materials in `Earth.tsx` and `Starfield.tsx` are managed by R3F).
- Custom shaders in `earthShaders.ts` include Three's four log-depth chunks, `<tonemapping_fragment>`, and `<colorspace_fragment>`, use named uniforms (`uDayMap`, `uSunDir`, `uRimColor`, `uPixelRatio`), and are valid for `three` `^0.167.1` (WebGL 2).
- No `any` types or `@ts-ignore` comments.

### Non-blocking judgement calls

1. **Per-frame Newton solver allocations in `src/components/Scene/EffectsLayer.tsx` (`Bloom` `useFrame`, lines 63–77)**
   On desktop (skipped on phones and reduced motion), `useFrame` calls `compensateForAces` every frame. `compensateForAces` (`src/lib/scene/toneCompensation.ts:79-108`) runs up to 40 Newton iterations with finite-difference Jacobians and `m.map(...)` in `solve3`, allocating temporary arrays on every frame even when `scene.background` has not changed. Caching the compensated `[r, g, b]` for the last seen `background` RGB would eliminate the per-frame work.

2. **Duplicated Code (smell) in `src/lib/scene/toneCompensation.ts` (`solve3`, lines 61–73)**
   The 3x3 determinant formula is written twice inside `solve3` (`det` and `d(x)`). Extracting a single `det3` helper removes the duplication.

3. **Duplicated constants & unused exports (smell, noted for parallel-ticket isolation)**
   - `SUN_DIRECTION` (`[16, 12, 26]`) in `src/components/Scene/earthShaders.ts:6` duplicates the key light position in `src/components/Scene/SceneCanvas.tsx:173`.
   - `DEFAULT_SKY_TINT` (`#050814`, `#6aa6e8`) in `src/lib/scene/sky.ts:130-133` duplicates `SCENE_COLORS.background` and `SCENE_COLORS.earthAtmosphere` in `src/components/Scene/constants.ts:104-106`.
   - Old `STAR_*` and `EARTH_*` material constants in `src/components/Scene/constants.ts` are now unused dead exports (noted by the builder as left for later cleanup to avoid parallel-ticket merge conflicts).

4. **Weak band-geometry assertion in `src/lib/scene/sky.test.ts` (lines 55–58)**
   The test `"puts a share of stars in a faint band (a thin slab through the sky)"` asserts `0 < field.bandCount < field.count`, but does not check that the first `bandCount` stars actually lie within the tilted `BAND_HALF_THICKNESS` slab. The remaining 11 new tests in `sky.test.ts` and `toneCompensation.test.ts` make concrete assertions.
