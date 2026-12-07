# Standards Review: `connected-system-05` (`83caee8` vs `0c95dac`)

Reviewed branch `connected-system-05` at `83caee8` against base `0c95dac` (ticket `docs/plans/connected-system/issues/05-camera-track-in-the-scene.md`), using `docs/agents/standards.md` and the smell baseline in `.agents/skills/code-review/SKILL.md`.

`./wf check` passed on this commit (259 tests), per the brief; not re-run here.

## Documented Standards

No violations.

- **American spelling** (`docs/agents/standards.md`): all user-facing strings in `src/lib/scene/copy.opening.ts` and `src/components/Scene/TrackReadout.tsx` use American spelling (`kilometers`, `km`, `lunar distance(s)`), enforced by `src/lib/scene/copy.opening.test.ts`.

## Judgement-Call Findings (Non-Blocking)

1. **Magic number / duplicated constant** — `src/components/Scene/TrackReadout.tsx` (line 117)
   - `const here = Math.abs(stop.trackPosition - trackPosition) <= 0.01;` hardcodes `0.01` instead of importing `AT_STOP_TOLERANCE` from `@/lib/scene/readout` (which `TrackReadout.tsx` already imports from).
   - Fix: import `AT_STOP_TOLERANCE` and compare against it so the stop-button active state and `currentStopLabel` cannot drift.

2. **Duplicated Code** (baseline smell) — `src/lib/scene/opening.ts` (lines 135–136) and `src/lib/scene/readout.ts` (lines 70–71)
   - Both files compute the bracketing stops around `u` with `[...stops].reverse().find((stop) => stop.trackPosition < u)` and `stops.find((stop) => stop.trackPosition > u)`.
   - Fix: extract a small shared helper (e.g., `bracketingStops(stops, u)`).

3. **Mobile touch-target height on stop buttons and slider** (accessibility note, not a written repo standard) — `src/components/Scene/TrackReadout.tsx` (lines 104, 125)
   - The Skip button uses `min-h-11` (44 px) on mobile (`sm:min-h-8`), while the stop buttons use `min-h-9` (36 px) on all viewports and the range input uses `h-8` (32 px).

## Checklist Summary

- **`useFrame` / per-frame work** (`src/components/Scene/TrackLayer.tsx`): `tmp` (`THREE.Vector3`) is memoized via `useMemo`; `sceneController.tick()` only writes to `sceneStore` while a motion is active, avoiding per-frame React re-renders when idle.
- **Event listeners** (`TrackLayer.tsx`, `src/components/Scene/SceneHud.tsx`): all `wheel`, `pointer*`, and `keydown` listeners registered in `useEffect` are removed in their cleanup functions.
- **Keyboard handling** (`SceneHud.tsx`): `OWN_SPACE_SELECTOR` and `isEditable` prevent Space and `[` / `]` from firing inside inputs/buttons/links or stealing Space from focused controls; arrow keys on the range slider still work and interrupt automatic motion.
- **Accessibility** (`TrackReadout.tsx`): readout uses real DOM text with `sr-only` separators; slider has `aria-label`, `aria-describedby` pointing to `KEYS_HINT`, and `aria-valuetext`; focus order matches visual top-to-bottom order.
- **Scene store & SSR safety** (`src/lib/scene/sceneState.ts`, `src/lib/scene/useSceneState.ts`, `src/lib/scene/opening.ts`): `useSyncExternalStore` uses stable snapshots (only creating a new state object when a field changes) and `() => INITIAL_SCENE_STATE` for server snapshots; `sessionStorage` is accessed only inside `browserSessionStorage()` with `typeof window === "undefined"` and `try/catch` guards.
- **Types, dead code & leftovers**: no `any`, `@ts-ignore`, `@ts-expect-error`, or leftover `sceneFraming` references in `src/`.
- **Tests**: `trackAdapter.test.ts` verifies field mapping, nearest-first sorting, tie-breaking by `id`, empty input, and `createCameraTrack` integration; `opening.test.ts` tests first-visit vs. reload vs. reduced-motion plans, `FlagStorage` error handling, and `captionAt`; `sceneState.test.ts`, `readout.test.ts`, `copy.opening.test.ts`, and `trackController.test.ts` all make concrete assertions.
