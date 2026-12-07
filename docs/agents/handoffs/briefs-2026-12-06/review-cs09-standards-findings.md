# Standards Review: `connected-system-09` (`c29281e` vs `0c95dac`)

Ticket: `docs/plans/connected-system/issues/09-art-rocky-shapes-and-trails.md`  
Checks: `./wf check` passed on `c29281e` (224 tests; quoted from brief, not rerun).

## Summary

No hard violations of documented standards (`docs/agents/standards.md`, `docs/VISION.md`).  
Three non-blocking judgement-call findings (baseline smells and minor magic-number / resource-sharing notes).

## Findings (non-blocking)

1. **Duplicated Code (baseline smell) — `createFadeTexture()` duplicates `markerTextures.ts` and allocates per NEO**  
   - File: [NeoTrail.tsx](file:///home/cookieninja/projects/neoApp-cs09-review-std/src/components/Scene/NeoTrail.tsx#L18-L34), [NeoTrail.tsx](file:///home/cookieninja/projects/neoApp-cs09-review-std/src/components/Scene/NeoTrail.tsx#L66)  
   - Existing helper: [markerTextures.ts](file:///home/cookieninja/projects/neoApp-cs09-review-std/src/components/Scene/markerTextures.ts#L11-L24)  
   - `NeoTrail.tsx` creates a `128x4` `<canvas>` and `THREE.CanvasTexture` (`SRGBColorSpace`) inside `createFadeTexture()` per `NeoTrail` instance (disposed on unmount). `markerTextures.ts` already exists in `src/components/Scene/` to build and cache shared `CanvasTexture`s (`getDiscTexture()`, `getRingTexture()`) once for all NEOs. Sharing a cached trail fade texture (and optionally a shared unit `PlaneGeometry`) would avoid N identical GPU textures/geometries.

2. **Duplicated Code (baseline smell) — `pxToScale` formula duplicated in `NeoTrail` and `NeoObject`**  
   - File: [NeoTrail.tsx](file:///home/cookieninja/projects/neoApp-cs09-review-std/src/components/Scene/NeoTrail.tsx#L104)  
   - Existing site: [NeoObject.tsx](file:///home/cookieninja/projects/neoApp-cs09-review-std/src/components/Scene/NeoObject.tsx#L124)  
   - Both compute `const pxToScale = (2 * Math.tan(fovRad / 2)) / Math.max(heightPx, 1);` inside `useFrame`. A small shared helper in `src/components/Scene/` would keep the screen-space conversion in one place.

3. **Magic numbers — unnamed tuning constants in geometry and material code**  
   - [rockGeometry.ts](file:///home/cookieninja/projects/neoApp-cs09-review-std/src/components/Scene/rockGeometry.ts#L59-L88): `1.2` in `ROCK_RADIUS_MIN / 1.2` and `ROCK_RADIUS_MAX / 1.2`, noise amplitudes (`0.2`, `0.03`, `0.075`, `0.01`), frequency multipliers (`2.5, 2.2, 2.6, 5.8, 6.3, 6.0, 13.5, 12.8, 14.2`), and vertex-shade constants (`0.68`, `1.6`, `0.42`, `0.95` at [rockGeometry.ts](file:///home/cookieninja/projects/neoApp-cs09-review-std/src/components/Scene/rockGeometry.ts#L105)).  
   - [RockyNeo.tsx](file:///home/cookieninja/projects/neoApp-cs09-review-std/src/components/Scene/RockyNeo.tsx#L49), [RockyNeo.tsx](file:///home/cookieninja/projects/neoApp-cs09-review-std/src/components/Scene/RockyNeo.tsx#L68-L69): `(0.22 + emphasis * 0.43) * invented.glow + 0.12`, `roughness` (`0.7` / `0.9`), `metalness` (`0.08`).  
   - [NeoTrail.tsx](file:///home/cookieninja/projects/neoApp-cs09-review-std/src/components/Scene/NeoTrail.tsx#L20-L26): `128`, `4`, and gradient stops `0.55`, `0.45`.

## Brief Checklist

- **Per-frame allocations in `useFrame`:** Clean. Both `NeoObject.tsx` and `NeoTrail.tsx` pre-allocate `scratchWorld` / `scratch` (`Vector3`s and `Matrix4`) via `useMemo`; `trailLengthPx` is computed outside `useFrame`.
- **Resource lifecycle:** `RockyNeo.tsx` and `NeoTrail.tsx` create geometries/textures in `useMemo` and dispose them in `useEffect` cleanup.
- **Rock generator & tests:** `buildRockGeometry` is pure and deterministic (`createSeededPrng(input.shapeSeed)`). `rockGeometry.test.ts` asserts determinism, difference across ids, `[ROCK_RADIUS_MIN, ROCK_RADIUS_MAX]` vertex bounds, lower phone face counts for both silhouettes, distinct hazardous silhouette, and shared-corner crack-freeness.
- **Trail length & direction tests:** `trailGeometry.test.ts` covers floor (`24`), cap (`64`), monotonicity (`0..120`), strict increase (`20 > 5`), `0`, negative, `NaN`, `Infinity`, and `1e300`, plus `trailDirection` determinism, unit length, and orthogonality to radial.
- **`any` / `ts-ignore` / dead code / unused exports:** None found in changed/added files.
- **SSR safety:** `NeoTrail.tsx` and `RockyNeo.tsx` are `"use client"` with `typeof document === "undefined"` guard in `createFadeTexture()`; `trailGeometry.ts` and `copy.trails.ts` are pure with no `three` or DOM imports; `SceneLegend.tsx` imports only pure copy/term modules.
- **Existing tests weakened or deleted:** None (`SceneLegend.test.tsx` only added a new test).
- **Legend test:** `SceneLegend.test.tsx` asserts `TRAILS_LEGEND` is rendered and tagged `>drawn<`; `copy.trails.test.ts` asserts `"drawn"`, `"stretched"`, no path/orbit/prediction wording, calm tone, and American spelling.
