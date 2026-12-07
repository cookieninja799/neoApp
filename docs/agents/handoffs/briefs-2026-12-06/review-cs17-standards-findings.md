# Standards review: connected-system-17 (10333a1 against 9498067)

Reviewer: standards-review (cs17-std). Read through git only. No check rerun (`./wf check` passed, 404 tests, per the brief). No script that turns a checker's result into a pass or fail is in the diff.

Written standards: `docs/VISION.md` "Principles" holds no rule yet. `docs/agents/standards.md` has one rule: American spelling in product text. The smell baseline in `code-review` applies on top. Every finding below that is not the spelling rule is therefore a baseline judgement call or an item the brief asked for.

## Blocking

1. **A test lost its meaning: "leaves no crack" (`src/components/Scene/rockGeometry.test.ts`, last test).** The role card says to report a weakened test as blocking.
   - The test is unchanged in code but now runs against an indexed `SphereGeometry`. It only asserts that some position appears more than once.
   - On a sphere that is true from the UV seam and the poles alone, whatever the displacement does. Before, on a non-indexed mesh, every shared corner appeared more than once, so a crack (shared corners that moved apart) would have shown up. Now a crack at the seam would still pass.
   - The builder also deleted the comment that said what it proves.
   - Fix: assert that the coincident vertices (same unit direction before displacement, so the seam and poles) end up at the same displaced position. Or delete the test and say the smooth-normals test and the seam code cover it.
   - Judgement: the ticket's own list does not name "no crack", and the new smooth-normals test (same position, same normal) does cover the normals. Still, the position half is no longer checked.

## Not blocking

2. **`rockFaceCount({ hazardous })` and the test "for both silhouettes" are now empty (`rockGeometry.ts:136`, `rockGeometry.test.ts:90-101`).** `baseGeometry(phone)` ignores `hazardous`.
   - The parameter is dead, and the test loops over both silhouettes asserting the same number twice.
   - The old test "gives the Potentially hazardous rock a distinct silhouette" (different face count) was removed. Its replacement tests colors and crater count and size.
   - The hazardous rock's stronger broad ridges (`BROAD_AMP.hazardous`, 0.19 against 0.15) are not tested.
   - Fix: drop the `hazardous` option and the loop. Pin the ridge amplitude in a test, or call it an untested drawn value.
   - Baseline smell: Speculative Generality (a parameter kept for a need that is gone).

3. **Unnamed magic numbers in `buildRockGeometry` (`rockGeometry.ts`).** The brief asked for named and commented values, pinned by a test where a number matters.
   - Named and commented: ridge amplitudes, crater configs, palettes, the rim ratio.
   - Not named:
     - the fourth octave's frequencies (`26.0`, `24.5`, `25.0`)
     - the height-to-color mapping (`0.85`, `0.32`, `0.62`, `1.45`)
     - the crater floor darkening (`craterTint * 0.5`)
     - the crater PRNG salt (`0x9e3779b9`)
     - the `1.2` divisor, which already existed and is now more visible
     - `1e-8` in the seam code
   - Crater depth and radius ranges are pinned only in relation to each other (hazardous has fewer and larger). Depth is not pinned at all.
   - Fix: name them, or put them in one palette-and-height block with a one-line "drawn, not data" comment as `constants.ts` does.

4. **Pulse constants are named but loosely pinned (`pulseProfile.ts`, `pulseProfile.test.ts`).**
   - `PULSE_LEADING_SIGMA` is never asserted.
   - `PULSE_ALPHA_CAP` is checked only as an upper bound.
   - The tests import `PULSE_TRAIL_WIDTH` and `PULSE_ALPHA_CAP` and compare against them, so changing either constant never fails a test.
   - The GLSL in `PULSE_FRAGMENT` re-implements `pulseIntensity` by hand: `smoothstep(W, 0, d)` equals `u*u*(3-2u)`, which is correct today. Nothing in the tests ties the two together, so they can drift apart.
   - The shader colors `vec3(0.38, 0.76, 1.0)` and `vec3(0.90, 0.97, 1.0)` are unnamed.
   - The plane size `2.04` in `RulerLayer.tsx` is unnamed and uncommented. It is a quiet coupling to the shader's `r > 1.0` cut: the plane must reach past 1.
   - Fix: pin literal values for the cap and peak, and name the plane margin and the colors.

5. **`SceneLights`: hemisphere colors are blended but never applied, and light colors are written twice (`sceneLights.ts`, `SceneLights.tsx`).**
   - `blendLightRig` blends `hemisphere.skyColor` and `groundColor`, but both rigs hold identical values and `useFrame` never sets them. This is dead data and dead blend code.
   - The overview hex colors (`#d4e4f7`, `#c8def7`, `#233554`, `#fff8ee`, `#9fc2f2`) are written in `sceneLights.ts` and again as JSX props in `SceneLights.tsx`. Changing one place leaves the other wrong at first paint.
   - Baseline smell: Duplicated Code.
   - Fix: give the JSX its colors from `OVERVIEW_LIGHT_RIG`. Drop the unused hemisphere color blending, or apply it.

6. **Allocation in a render loop, only during the light transition (`sceneLights.ts`, `SceneLights.tsx`).** At rest (`t` is 0 or 1) `blendLightRig` returns the constant rigs, so nothing is allocated.
   - During the roughly 1.4 s blend it builds a fresh rig each frame: about 25 objects and tuples from `lerp3` and the nested literals.
   - It is short-lived and small, so a judgement call. The ticket brief did ask for no per-frame allocation.
   - Fix: write into preallocated scratch objects, or accept it and say so in a comment.

7. **A stale comment (`RulerLayer.tsx` doc block above `RulerLayer`).** It still says "the thin pulse at the camera's travel distance". The pulse is now a soft additive wavefront. Update the sentence.

8. **Runtime-check folder (`docs/plans/connected-system/runtime-checks/2026-12-06-ticket-17/`).** It belongs there: every ticket from 04 to 13 keeps its `rc.mjs` and screenshots in that folder. At about 2.4 MB for 18 PNGs it is below ticket 13's (roughly 60 PNGs) and ticket 09's (24).
   - Six sibling folders (04, 05, 07, 08, 09, 13) also hold a `README.md`. This one does not, and its results sit in the ticket comment instead. That is fine, but a README with the command and the results would match.
   - `rc.mjs` hardcodes a fallback to `$HOME/rc-cs07/node_modules` and a Chromium path (`chromium_headless_shell-1248`). Ticket 07's script has the same fallback, so it is the repo's pattern.

## Checked and fine (no finding)

- **Tests edited or removed in the diff.** Judged one by one:
  - `positionsOf`: edited to copy the array before disposing. Fine, and an improvement.
  - The face-count test: now counts `geometry.index` triangles, same assertion. See 2 for its emptiness.
  - "Distinct silhouette" (removed): replaced by the warmer-colors and craters test. See 2.
  - "Leaves no crack": see 1 (code unchanged, comment deleted).
  - "Keeps every vertex inside the bound" and "deterministic" and "differs for different ids": unchanged, and still cover phone and hazardous.
  - New tests assert real behavior: crater profile, bowls on a built rock (more than 20 vertices), smooth normals, warmth and crater trait, the light rigs and blend, the pulse profile.
  - No lint rule, gate or hook was weakened.
- **Types, dead code and unused exports.** No `any` and no ts-ignore in the diff. The old rock recipe, `UNIT_RING`, `PULSE_COLOR` and the four light elements are gone from `SceneCanvas.tsx`, and the removed constants were not left behind. The kept `AMBIENT_LIGHT_INTENSITY` and its siblings are used by `sceneLights.ts`. `SCENE_COLORS.neoStandard` and `neoHazardous` are still used by `NeoObject` and `NeoTrail`, so they are not orphaned.
- **Dispose and render loop.** `pulseGeometry` and `pulseMaterial` are created once and disposed on unmount. `RockyNeo` builds its geometry in `useMemo`, disposes it in an effect, and shares one placeholder geometry. The uniforms are never recreated, and the pulse's per-frame work is `scale.setScalar`. The shader includes `logdepthbuf_*`. No console calls.
- **Reduced motion and flashing.**
  - The pulse mesh is not rendered under reduced motion.
  - The light blend cuts to its target.
  - The pulse has constant brightness and no time term. The light blend is a one-way change over 1.4 s, not a flicker. This matches VISION principle 4.
  - Whether the rock spin stops sits in `NeoObject`, outside this diff. The ticket reports it checked.
- **Spelling.** No British forms or alarm words in the added strings, comments or docs. "Hazardous" appears in identifiers and in the comment about the shape trait only, which `standards.md` leaves alone.
- **Cohesion.** The split follows the repo's pattern: `sceneLights.ts` holds pure rigs and blend with `SceneLights.tsx` as the thin R3F component, and `pulseProfile.ts` holds the profile and shader strings with `RulerLayer.tsx` as the component. `rockGeometry.ts` grew by about 284 lines and now holds crater math, seam-normal code and the colors. It still has one reason to change, but `smoothSeamNormals` and the palette could each be their own module if it grows again. Judgement only.
- **The ticket's Status line** and checkboxes: not a finding in a local flow (the role card says so).
