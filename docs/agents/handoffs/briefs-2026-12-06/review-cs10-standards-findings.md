# Standards Review: connected-system-10 (`6ec355e` vs `1a2d867`)

- **Ticket:** `docs/plans/connected-system/issues/10-compressed-view-mode.md`
- **Checks:** `./wf check` passed on commit `6ec355e` (320 tests), per brief.

## Written standards (`docs/agents/standards.md`)

No violations. All user-facing strings in `src/lib/scene/copy.mode.ts` use American spelling (`"center"`, etc.).

## Findings (most severe first)

1. **[Judgement call — Phone touch target] `min-h-9` (36px) on phone radio labels**
   - `src/components/Scene/DistanceModeControl.tsx:114`: The `<label>` for each radio option uses `min-h-9` at all viewport sizes. Other interactive HUD controls in this repo (`src/components/NeoPanel.tsx:38,199,431`, `src/components/Scene/TrackReadout.tsx:90`) use `min-h-11` (44px) on phone and step down on `sm:`. Using `min-h-11 sm:min-h-9` would match the repo's phone touch target sizing.

2. **[Dead code] Unused import `compressedPlacement`**
   - `src/components/Scene/DistanceModeLayer.tsx:8`: `compressedPlacement` is imported from `@/lib/scene/compressedFit` but never used in the file.

3. **[Unused exports] Internal helpers exported from `compressedFit.ts`**
   - `src/lib/scene/compressedFit.ts:85,98,250,368`: `earthShareAt`, `distanceForEarthShare`, `fitRadiusDistance`, and `overviewWeight` are exported, but outside `compressedFit.ts` they have no callers or test imports in `src/`.

4. **[Judgement call — Duplicated Code / Magic numbers]**
   - `src/components/Scene/DistanceModeLayer.tsx:34`: `const MOON_RING_TRUE_RADIUS = 60.336` duplicates `EARTH_RADII_PER_LUNAR_DISTANCE` (`60.336`), which is already imported from `@/lib/scene/space` on line 19 of the same file.
   - `src/lib/scene/compressedFit.ts:35,249`: `const FOV_DEG = 45` and `const TRACK_FIT_PADDING = 1.15` duplicate `DEFAULT_CAMERA_FOV_DEG` and `DEFAULT_FIT_PADDING` exported from `@/lib/scene/track` (already imported in `compressedFit.ts`).
   - `src/components/Scene/DistanceModeLayer.tsx:162,167-169`: Bare numeric literals `1e-12`, `1e-3`, `4`, and `0.999` in the camera near/far plane and threshold checks could be named constants.

## Verified clean

- **`useFrame` allocations:** `DistanceModeLayer.tsx` reuses `scratch` (`useMemo(() => new THREE.Vector3(), [])`) and mutates `entry.object.position` in place while blending NEO positions; `placedRef` and `fitRef` only rebuild when `group.children` or `aspect` changes.
- **Animation cleanup & reduced motion:** `DistanceModeControl.tsx` cancels `requestAnimationFrame` in its `useEffect` cleanup (`cancelAnimationFrame(frame)`), and `stepDistanceMode` jumps immediately to `target` when `reducedMotion` is `true`.
- **`sessionStorage` & SSR safety:** `readModeChoice` and `writeModeChoice` (`src/lib/scene/distanceMode.ts`) guard `getItem`/`setItem` with `try`/`catch`; `browserSessionStorage()` is called only inside `useEffect` and event handlers in `DistanceModeControl.tsx`.
- **Radio group accessibility:** `<fieldset>` + `<legend className="sr-only">`, native `<input type="radio" name={nameId}>` for roving focus and arrow keys, `peer-focus-visible:ring-2` visible focus, native `checked` state, `aria-describedby` note, and `role="status" aria-live="polite"` live announcement.
- **Tier default:** `defaultDistanceMode` is defined in one place (`src/lib/scene/compressedFit.ts`) and called from `DistanceModeControl.tsx`.
- **Pure fit & test quality:** `compressedFit.ts` has no `three`, DOM, or React imports. `compressedFit.test.ts` projects Earth's tangent points, every NEO, and 128 Moon-orbit points through an independent `THREE.PerspectiveCamera`, asserting `share >= 0.15` and NDC `<= 1` for desktop (`1280x800`) and phone (`390x844`) on `FAR_DAY` and `CLOSE_PASS_DAY`.
- **Existing tests edited:** Only `src/components/Scene/SceneLegend.test.tsx` was modified in the diff, adding two new tests with no existing assertions weakened or removed.
- **Types & lint escapes:** No `any`, `@ts-ignore`, `@ts-expect-error`, or assertion-free tests found.
