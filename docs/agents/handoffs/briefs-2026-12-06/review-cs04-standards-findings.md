# Standards review: `connected-system-04` (`d6814d3` vs `98df5d3`)

Checked against `docs/agents/standards.md` and the smell baseline in `.agents/skills/code-review/SKILL.md`.
`./wf check` passed on `d6814d3` (174 tests, per brief; not rerun).

## Blocking findings

None.

## Non-blocking findings and judgement calls

1. **Duplicated Code (baseline smell, judgement call)** — `src/components/Scene/SceneLegend.tsx:5-17` and `src/components/Scene/SceneLoader.tsx:21-33`
   `TagBadge` is duplicated verbatim between `SceneLegend.tsx` and `SceneLoader.tsx`. The builder noted this was left duplicated to keep `SceneLoader.tsx` edits strictly to the legend block; when `SceneLoader.tsx` can be edited, export `TagBadge` from `SceneLegend.tsx` (or a shared module) and import it in both places.

2. **Unused exports / dead code** — `src/lib/neo/overlay.ts:8` and `src/lib/scene/values.ts:43`
   - `SCENE_LEGEND_DRAWN` in `src/lib/neo/overlay.ts:8` is no longer used anywhere in `src/` outside `src/lib/neo/overlay.test.ts`.
   - `mapNeosToSceneValues` (and the rest of `src/lib/scene/values.ts`, except `EARTH_RADIUS` still imported by `src/components/Scene/Earth.tsx:7`) is now unused outside `src/lib/scene/values.test.ts`. Both files are outside ticket 04's owned files and can be cleaned up by a follow-up ticket.

3. **Unnecessary per-frame DOM writes in `useFrame`** — `src/components/Scene/EarthPip.tsx:64-75`
   `label.style.transform` and `label.classList.remove("hidden")` / `add("hidden")` are executed on every frame even when visibility and projected screen coordinates have not changed. Caching the previous `show` state and rounded `(x, y)` coordinates would avoid redundant style writes on still frames. (No Three.js objects, textures, or materials are allocated in any `useFrame`.)

4. **Mysterious Name (baseline smell, judgement call)** — `src/components/Scene/EarthPip.tsx:26,51`
   `const origin = useMemo(() => new THREE.Vector3(0, 0, 0), []);` is passed to `spriteRef.current.getWorldPosition(origin)`, which mutates it in place. Naming it `scratchWorld` (matching `src/components/Scene/NeoObject.tsx:41`) would make the in-place mutation clear.

## Checklist notes (no findings)

- **Written standards (`docs/agents/standards.md`)**: Product copy in `src/lib/scene/copy.ts` and `src/components/Scene/SceneLegend.tsx` uses American spelling.
- **Per-frame allocations and disposal**: No Three.js objects, textures, or materials are created inside `useFrame` in `EarthPip.tsx`, `NeoObject.tsx`, `MoonOrbitRing.tsx`, or `Starfield.tsx`. `NeoObject.tsx` and `Starfield.tsx` dispose their `BufferGeometry` on unmount; `markerTextures.ts` caches shared `CanvasTexture` singletons intentionally across instances.
- **Dev-only fixture parameter**: `useDevFixtureNeos` and `DevHandle` in `src/components/Scene/SceneCanvas.tsx` guard `?fixture=far|close` and `window.__scene` with `if (process.env.NODE_ENV === "production") return;`, so they are eliminated in production builds.
- **Pure framing function and tests**: `src/components/Scene/sceneFraming.ts` is pure (no `three` or DOM). `src/components/Scene/sceneFraming.test.ts` projects NEOs and sampled Moon-orbit points to NDC and asserts real framing bounds, distance relationships, clipping planes, and `NaN`/`Infinity` handling.
- **Magic numbers**: Near/far planes (`CAMERA_NEAR`, `CAMERA_FAR`), pick target (`NEO_MIN_PICK_PX = 24`), pip thresholds (`EARTH_PIP_PX = 6`, `EARTH_PIP_BELOW_PX = 2`), and marker floor/cap (`MARKER_FLOOR_PX`, `MARKER_CAP_PX` from `space.ts`) are all named constants.
- **Types and lint**: No `any` or `@ts-ignore` / `@ts-expect-error` in the diff.
- **Layer stubs**: All five stubs (`DistanceModeLayer.tsx`, `EffectsLayer.tsx`, `NeoViewLayer.tsx`, `RulerLayer.tsx`, `TrackLayer.tsx`) return `null` and are mounted once in `SceneCanvas.tsx`.
- **Accessibility**: `SceneLegend.tsx` uses `<aside aria-label="Scene legend" data-testid="scene-legend">` with `aria-hidden="true"` on decorative swatches. `EarthPip.tsx` toggles `hidden` (`display: none`) when Earth is >= 2 px.
- **Tests**: `SceneLegend.test.tsx` and `sceneFraming.test.ts` all make concrete assertions.
- **SSR safety**: `SceneCanvas.tsx` is loaded with `ssr: false` in `SceneLoader.tsx`; `sceneFraming.ts` and `SceneLegend.tsx` have no `three` or `window` access; `useDevFixtureNeos` and `DevHandle` access `window` only inside `useEffect`.
