# Standards Review: connected-system-07 (`f224d6a` vs `aee7a99`)

Reviewed against `docs/agents/standards.md` and the `.agents/skills/code-review/SKILL.md` Standards axis (Fowler smell baseline), plus the brief's runtime/accessibility/test checks.

## Findings

### 1. Per-frame allocations and forced synchronous layout inside `useFrame` (Important)
- **File & lines:** `src/components/Scene/NeoViewLayer.tsx:418-534` (also `368`, `399`)
- **What:**
  - `const factors = new Map<string, number>();` (`:423`) and `const mix = ...` (`:425`) are allocated on **every frame**, even when `neoViewTarget === null` and `move === null`.
  - While settled in a NEO view, `useFrame` allocates a `CameraPose` and `TrackVec3` objects for `earthDirectionFromPose(...)` (`:490-499`), queries the DOM with `document.querySelector('[data-testid="neo-view-hud"]')` (`:504`), reads `marker.root.offsetWidth` (`:500`) and `getBoundingClientRect()` on both `gl.domElement` and `hud` (`:505-507`), and mutates `marker.root.setAttribute("aria-label", ...)` (`:481`) and `classList` (`:485-486`) every frame.
- **Why it matters:** Calling `querySelector`, `offsetWidth`, and `getBoundingClientRect()` after DOM attribute/class writes inside a 60fps `useFrame` loop causes forced synchronous layout/reflow every frame, which a phone will feel.
- **Fix:** Reuse a pre-allocated `Map` / scratch pose in `useRef`, cache the HUD element height/top via a `ResizeObserver` (or only when the HUD mounts/resizes), and only update `aria-label` when the string changes.

### 2. Earth edge marker uses `aria-label` on a generic `<div>` without a role (Minor)
- **File & lines:** `src/components/Scene/NeoViewLayer.tsx:311-314`, `:481-484`
- **What:** `marker.root` is a plain `<div>` with `aria-label` set dynamically, but no ARIA `role` (e.g., `role="img"`).
- **Why it matters:** `aria-label` on a generic `<div>` without a role is ignored by many screen readers. (The live caption in `NeoViewHud.tsx` already announces `earthOffScreenSentence`, so adding `role="img"` or marking the visual marker `aria-hidden="true"` makes the accessibility tree consistent.)

### 3. `<summary>` in `NeoViewHud` lacks `focus-visible` ring and 44px mobile touch target (Minor)
- **File & lines:** `src/components/Scene/NeoViewHud.tsx:214-216`
- **What:** `<summary className="cursor-pointer text-slate-300 hover:text-slate-100">` omits the `focus-visible:ring-2 focus-visible:ring-sky-300` and `min-h-11 sm:min-h-0` styling used on every other interactive control in `NeoViewHud.tsx` and `NeoPanel.tsx`.

### 4. Uncleaned `setTimeout` in `NeoViewLayer` double-tap handler (Minor)
- **File & lines:** `src/components/Scene/NeoViewLayer.tsx:277-279`
- **What:** `window.setTimeout(() => { swallowClick = false; }, DOUBLE_TAP_MS)` is not cleared in the `useEffect` cleanup (harmless since it only mutates a closure boolean, but inconsistent with the rest of the effect's cleanup).

### 5. Duplicated camera-basis math in `track.ts` (Judgement call — Baseline smell: Duplicated Code)
- **File & lines:** `src/lib/scene/track.ts:95-113` (`computeViewingScale`) and `:146-166` (`computeViewLookAt`)
- **What:** Both functions independently compute the same `forward`, `right`, `up` camera basis from `(position, target)` using `WORLD_UP = (0, 1, 0)`. Extracting a small `cameraBasis(position, lookAt)` helper removes the duplication.

---

## Checklist Verification

- **Written standards (`docs/agents/standards.md`):** Pass. All user-facing strings in `copy.view.ts`, `NeoViewHud.tsx`, `NeoViewLayer.tsx`, and `NeoPanel.tsx` use American spelling ("center", "kilometers"/"km", "degrees").
- **Listeners & cleanup:** Pass (except the minor `setTimeout` noted in #4). `sceneStore.subscribe`, `keydown`/`pointerdown`/`wheel`, `pointer*`/`click`, and DOM `marker.root` are all cleaned up on unmount.
- **Keyboard handling:** Pass. `NeoViewHud.tsx:100-121` guards `metaKey`/`ctrlKey`/`altKey`, only acts on `[` and `]`, and skips editable elements via `isEditable(event.target)`. `NeoViewLayer.tsx:214-217` does not prevent default or stop propagation.
- **Pure helpers & real tests:** Pass. `neoView.ts` and `neoViewControl.ts` are pure (no `three`, no DOM). `neoView.test.ts` tests real geometry, boundaries, and geometric pose blending. `track.test.ts` projects a 4000-point sampled sphere independently of `track.ts` formulas.
- **SSR safety, `any`, `ts-ignore`, unused exports:** Pass. No `any` or `ts-ignore`; no `three` or `window`/`document` at module top level in server-rendered modules; exports are used.

## Existing Tests Edited in `src/lib/scene/track.test.ts`

1. **`track module constants` (`:128-133`):** Updated `DEFAULT_NEO_NEAR_STANDOFF_FRACTION` to `DEFAULT_NEO_NEAR_FRONT_FRACTION` and added `DEFAULT_NEO_VIEW_SHARE`. **Judgement:** Valid update for renamed constant; not weakened.
2. **`builds NEO view stops...` (`:489-517`):** Replaced `dot(lookDir, toEarthDir) === 1` with the tilted rock look-at angle check (`acos(dot(lookDir, toNeoDir))`), `stop.neoCenter` check, and `dot(lookDir, toEarthDir) < 1`. **Judgement:** Required by ticket 07's pose change; still asserts exact look-at angle.
3. **`never clips the rock at a NEO view...` (`:520-540`, carried blocking item from ticket 02):** Now measures `frontDepth = dot(neoCenter - position, forward) - neoRadius * viewingScale` along the look axis and asserts `near > 0`, `near < frontDepth`, and `near <= frontDepth * 0.9`. **Judgement:** Fixed; directly tests clipping along the view axis and can fail if `near` clips the rock.
4. **`keeps the far plane past Earth and the Moon's orbit...` (`:542-560`):** Split out from the old `never clips` test and strengthened from `neoDistance + DEFAULT_EARTH_RADIUS` to `+ DEFAULT_MOON_ORBIT_RADIUS`. **Judgement:** Strengthened.
5. **`marks every real NEO view as needing the logarithmic depth buffer, and a huge rock as not` (`:562-582`):** Replaced tautological `requiresLogDepth === (far / near > cap)` with `requiresLogDepth === true` for all NEOs in `FAR_DAY` and `CLOSE_PASS_DAY`, plus a synthetic huge rock (`radius: 100` at `distance: 120`) asserting `false`. **Judgement:** Fixed; can fail for both true and false cases.
6. **`advances track position by playback rate multiple...` (`:778-785`):** Changed step from `0.5` s to `0.01` s and added `expect(u20x).toBeLessThan(1)` so 20x does not saturate. **Judgement:** Fixed; previously risked clamping at `1`.
