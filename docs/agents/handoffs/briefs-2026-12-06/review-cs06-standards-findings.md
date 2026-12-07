# Standards Review: `connected-system-06` (`901927a` vs `aee7a99`)

Reviewed against [docs/agents/standards.md](../../../standards.md), the smell baseline in `.agents/skills/code-review/SKILL.md`, and the performance/accessibility/testing checklist in the review brief.

**Documented repo standards:** No violations. All product copy in `src/lib/scene/copy.ruler.ts`, `src/components/Scene/RulerHud.tsx`, and `src/components/Scene/RulerLayer.tsx` uses American spelling.

**Existing tests edited:** None. All 3 test files in the diff (`copy.ruler.test.ts`, `ruler.test.ts`, `rulerController.test.ts`) are new and contain real assertions.

---

## Findings (most severe first)

### 1. Layout thrash and `offsetWidth === 0` while `hidden` in `placeLabels`
- **Where:** `src/components/Scene/RulerLayer.tsx:157, 161-183`
- **Issue:** In `placeLabels`, `label.el.offsetWidth` is read (`if (label.width === 0) label.width = label.el.offsetWidth`) *before* `label.el.classList.remove("hidden")` (line 183). Because labels are created with `LABEL_BASE` (which includes `hidden`, i.e. `display: none`), `offsetWidth` returns `0` on the first frame a label is shown, so `label.width` remains `0` and its flip check / bounding `rect` are computed with width `0` for that frame. On subsequent frames, reading `offsetWidth` for unmeasured labels after writing `style.transform` and removing `hidden` on earlier labels in the loop forces interleaved layout reads and writes (layout thrash). Additionally, toggling `lit` on line 157 (`label.el.className = lit ? ARRIVAL_LIT_CLASS : ARRIVAL_CLASS`) re-applies `hidden` from `LABEL_BASE` until line 183 removes it.
- **Fix:** Remove `hidden` before measuring (or batch all `offsetWidth` reads before writing `style.transform`), and toggle only the color/border classes when `lit` changes.

### 2. Per-frame allocations inside `useFrame`
- **Where:** `src/components/Scene/RulerLayer.tsx:97-107, 167-181, 195-197`
- **Issue:** Every frame while `engaged`, `placeLabels` allocates a new `Set`, `labels.filter(...)`, `.map((label) => ({ id, distance }))`, and `reachedNeoIds(...)` (which allocates two more arrays). Every frame (including while idle), `declutter` allocates `placed`, `neos`, and `ordered` (`[...neos.filter(...), ...neos.filter(...)]`), and `placeLabels` allocates a new `Rect` object per visible label. On a phone, this creates steady per-frame GC pressure.
- **Fix:** Reuse preallocated scratch arrays/sets/rects (or pre-split ring and NEO label lists when `labelsRef` is built) and skip `declutter` when no labels are visible.

### 3. React state updated every frame for the clock
- **Where:** `src/lib/scene/rulerController.ts:139-142`, `src/components/Scene/RulerLayer.tsx:336`, `src/components/Scene/RulerHud.tsx:36`
- **Issue:** `rulerController.tick(delta)` runs inside `useFrame` and calls `update({ traveledLightSeconds: traveled })` on every frame, notifying `useRulerState()` and re-rendering the entire `RulerHud` component (including `trackStops.find`, `dayPaceMultiple`, `rulerRates`, and mapping over rate buttons) at 60fps while running.
- **Fix:** Update the clock text via a DOM ref or only notify React subscribers when the formatted clock string (or `status`/`multiple`) actually changes.

### 4. Judgement call: Magic numbers
- **Where:** `src/components/Scene/RulerLayer.tsx:127, 162-166`, `src/components/Scene/RulerHud.tsx:83`
- **Issue:** `RulerLayer.tsx` uses inline `10` four times (lines 162–166) for the NEO arrival label horizontal offset in CSS pixels, and `45` (line 127) as a fallback FOV instead of `CAMERA_FOV` from `./constants`. `RulerHud.tsx:83` uses inline `20` as the fallback day-pace multiple.
- **Fix:** Extract named constants (e.g., `ARRIVAL_LABEL_OFFSET_X_PX = 10`, `DEFAULT_DAY_MULTIPLE = 20`) and reuse `CAMERA_FOV`.

### 5. Judgement call: Duplicated Code (`code-review/SKILL.md` baseline smell)
- **Where:** `src/components/Scene/RulerHud.tsx:20-21` and `src/components/Scene/SceneHud.tsx:19-20`
- **Issue:** `OWN_SPACE_SELECTOR` is duplicated verbatim between `RulerHud.tsx` and `SceneHud.tsx`.
- **Fix:** Export `OWN_SPACE_SELECTOR` from a shared HUD helper or `SceneHud.tsx` and import it in `RulerHud.tsx`.

---

## Checked and clean
- **Timers, animation frames, listeners, disposal:** `RulerHud.tsx` cleans up its `keydown`, `pointerdown`, and `wheel` capture listeners; `RulerLayer.tsx` removes all created DOM labels and disposes `pulseGeometry` and `pulseMaterial` on unmount; `tick()` no-ops when not `"running"`.
- **Accessibility & keyboard handling:** Controls have accessible names (`RULER_REGION_LABEL`, `RATE_GROUP_LABEL`, `PLAY_LABEL`/`PAUSE_LABEL`, `rateLabel`), 44px mobile touch targets (`min-h-11`), no `aria-live` noise on the clock, and `onKeyDown` yields `Space`/`Enter` to focused ruler buttons and `Space` to focused `OWN_SPACE_SELECTOR` elements outside the ruler without stealing keys.
- **Pure helpers & tests:** `ruler.test.ts`, `rulerController.test.ts`, and `copy.ruler.test.ts` test travel distances at 1x and 20x, reached NEOs, clock text naming the multiple, and finite results for zero/NaN/negative/huge inputs.
- **Types, dead code, SSR safety:** No `any`, no `@ts-ignore`, no unused exports, and no `three` or `window` at module top level in SSR-rendered modules.
