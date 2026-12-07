# Standards Review: connected-system-14 (`fd7537a` vs `c3cdacb`)

Reviewed against [docs/agents/standards.md](../../../standards.md), [docs/VISION.md](../../../VISION.md), and the Standards axis of `.agents/skills/code-review/SKILL.md`.

## Blocking findings

None.

## Minor / judgement-call notes (non-blocking)

1. **Dead fields and unused vector allocation in `src/components/Scene/RulerLayer.tsx`** (lines 52–63, 131, 273, 296–298)
   - `placeLabels` now `continue`s early for `label.kind === "neo"` (line 145), and `declutter` only iterates `label.kind === "ring"` (line 213).
   - For `"neo"` labels, `label.world` (allocated via `deriveInventedValues(stop.neoId)` and `new THREE.Vector3(...)`) and `label.rect` (reset to `null` at line 131) are never read.
   - Smell: minor dead code (also noted by the builder in the ticket comments).

2. **Per-frame small JS object allocations in `src/components/Scene/SceneLabels.tsx`** (lines 374, 388–395, 398, 422, 443, 471)
   - Three.js `Vector3` instances (`projected`, `world`) are properly reused on `LayerState`, and DOM layout reads (`overlayPanels`, `measure`, `measureArrival`) are throttled (`LAYOUT_INTERVAL_MS = 100`) or cached once.
   - However, `frameLabels` still allocates `viewport`, `obstacles`, `inputs` (`Map`), `stackRects`, the `toScreen` closure, and `{ x, y }` / `LabelInput` objects on every frame. Low impact, but worth noting if GC pressure shows up on mobile.

3. **Stale screenshot files in `docs/plans/connected-system/runtime-checks/2026-12-06-ticket-14/shots/`**
   - `desktop-far-4-moon-stop.png` and `phone-far-4-moon-stop.png` appear alongside `desktop-far-5-moon-stop.png` and `phone-far-5-moon-stop.png` (`rc.mjs` only writes `5-moon-stop.png`).

## Checklist verification

- **American spelling & calm tone**: Checked `src/lib/scene/copy.ts` (`EARTH_UNDER_PIXEL_LABEL = "Earth (smaller than a pixel from here)"`), `src/lib/scene/copy.labels.ts` (`EARTH_LABEL`, `CLOSEST_TAG`, `HAZARDOUS_NOTE`, `moonLabel`, `nearbyLine`, `neoLabelDistance`, `neoLabelAccessibleName`), and `src/components/Scene/SceneLabels.tsx`. All user-facing strings use American spelling, avoid "pip" and standalone alarm words, and use `"Potentially hazardous (NASA's classification)"`.
- **Tests**:
  - Existing test edited: `src/lib/scene/copy.test.ts` (line 51) updated `EARTH_UNDER_PIXEL_LABEL` expectation from `"Earth, a pip smaller than a pixel at this scale"` to `"Earth (smaller than a pixel from here)"` — exact `.toBe(...)` assertion preserved, not weakened.
  - No other existing tests edited or deleted.
  - New tests in `src/lib/scene/copy.labels.test.ts` and `src/lib/scene/labelLayout.test.ts` assert real invariants (non-empty strings, no alarm words, American spelling, overlap-free placement, viewport bounds, panel avoidance, stability, `+N nearby` count, priority order, and reveal thresholds across `FAR_DAY` and `CLOSE_PASS_DAY` on desktop and phone).
- **Magic numbers**: Reveal and layout thresholds in `src/lib/scene/labelLayout.ts` (`NEO_LABEL_MAX_EARTH_SHARE = 0.2`, `NEO_LABEL_REVEAL_FRACTION = 0.45`, `EARTH_LABEL_MIN_CAMERA_DISTANCE = 45`, `MOON_LABEL_MIN_CAMERA_DISTANCE = 18`, `MOON_LABEL_MAX_CAMERA_DISTANCE = 1800`, `NEAR_GAP_PX = 10`, `FAR_GAP_PX = 32`, `EDGE_MARGIN_PX = 4`, `REVEAL_SLACK_PX = 4`), `SceneLabels.tsx` (`LAYOUT_INTERVAL_MS = 100`, `NEARBY_PX = 66`, `STACK_GAP_PX = 2`, `LEADER_START_PX = 6`, `MOON_DOT_HALF_PX = 3`), and `EarthPip.tsx` (`LABEL_GAP_PX = 6`) are named, commented, and pinned in tests.
- **Types & hygiene**: No `any`, `@ts-ignore`, `@ts-expect-error`, or `TODO`/`FIXME` in the new or changed source files.
- **`sceneLabelShared` registry**: Cleaned up on unmount in `EarthPip.tsx`, `RulerLayer.tsx` (identity-checked `=== label.el` so StrictMode double-mount is safe), and `SceneLabels.tsx` (`removeLayer`). Justified over React state to avoid 60fps re-renders across three R3F layers (judgement-call coupling: relies on `useFrame` order `RulerLayer` at `-3`, `EarthPip` before `SceneLabels` at `0`).
- **Effects & per-frame work**: Event listeners and DOM nodes in `SceneLabels.tsx` are cleaned up on unmount via `removeLayer` (`element.remove()`). Layout runs at most every `LAYOUT_INTERVAL_MS = 100` ms (or on visibility/viewport change), and `overlayPanels` only runs inside that throttled block.
- **Accessibility**: NEO labels are real `<button type="button">` elements with `aria-label` from `neoLabelAccessibleName` (inner spans `aria-hidden="true"`), `focus-visible:ring-2` styling, no focus trap, ordered nearest-first in the Scene box, and hidden labels use `hidden` (`display: none`) so crowded days do not put hidden buttons in the Tab order.
- **Runtime checks**: `docs/plans/connected-system/runtime-checks/2026-12-06-ticket-14/` (`rc.mjs` + `shots/`, ~5.3 MB total) matches the repo's other runtime-check folders (`ticket-09`, `ticket-13`).
