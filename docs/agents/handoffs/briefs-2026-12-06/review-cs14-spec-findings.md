# Spec Review: Ticket 14 (`connected-system-14` @ `fd7537a` vs `c3cdacb`)

## Summary

`./wf check` passed on `fd7537a` (421 tests, per coordinator brief; not rerun here).

Two findings to flag, neither a full blocker on the core `labelLayout` / `SceneLabels` implementation, plus minor notes:

1. **Ring label overlaps Moon label at the Moon stop (visual defect in runtime screenshots)**: In `desktop-close-5-moon-stop.png` and `desktop-real-5-moon-stop.png`, the `1 lunar distance · 1.28 s of light travel` ring label (`RulerLayer.tsx`) visibly overlaps `Moon · 1 lunar distance` (`SceneLabels.tsx`). `RulerLayer.tsx`'s `declutter()` checks `sceneLabelShared.namedRects`, yet `1 lunar distance · 1.28 s of light travel` was not faded out in those shots, and `rc.mjs`'s `labels(page)` helper omits `ruler-ring-label-*` from its overlap check.
2. **Phone (390x844) with motion at Today shows no NEO or Moon labels**: In `phone-close-3-today.png`, the HUD/ruler/legend panels cover the compressed scene so `overlayPanels()` suppresses every NEO and Moon label, and a label tap could not be checked on phone. Under reduced motion (no ruler panel), `phone-close-reduced-today.png` shows 3 NEO labels and `Moon · 1 LD`. The builder documented this under "Not seen" (citing tickets 16 and 18 for phone HUD space); the checkbox item for phone Today + label tap is therefore **unverified with motion** due to external HUD crowding rather than a defect in ticket 14's code.
3. **Missing runtime-check `README.md`**: `docs/plans/connected-system/runtime-checks/2026-12-06-ticket-14/` contains `rc.mjs` and `shots/` but no `README.md`.

---

## Item-by-Item Check Against Ticket 14

- **A name label per NEO** (`src/components/Scene/SceneLabels.tsx`, `src/lib/scene/copy.labels.ts`):
  - **Name & Miss distance**: Renders `neo.name` and `neoLabelDistance(neo.missDistanceLunar, short)` (`"1.8 lunar distances"` on desktop, `"1.8 LD"` on phone). Accessible name (`neoLabelAccessibleName`) always passes `short = false`, spelling out `"lunar distances"` / `"lunar distance"`.
  - **"Closest" tag**: `closestId = space[0]?.id ?? null` (`SceneLabels.tsx:155`), renders `CLOSEST_TAG` (`"Closest"`).
  - **Potentially hazardous**: Uses `SCENE_COLORS.neoHazardousHalo` (`#e5b869` in `constants.ts:119`) for dot and border, never red; `aria-label` and `title` include `HAZARDOUS_NOTE` (`"Potentially hazardous (NASA's classification)"`). *(Minor: when a hazardous NEO is selected, `borderColor()` in `SceneLabels.tsx:318-322` switches its border to `BORDER_SELECTED` `#f8fafc`, while its dot remains `#e5b869`.)*
  - **Button & interaction**: Each label is a `<button type="button">` (`SceneLabels.tsx:207-208`). Click (and keyboard Enter) calls `sceneController.interrupt()` before `select(neo)` (`SceneLabels.tsx:254-257`), stops pointer/click propagation to the canvas wrapper so R3F doesn't treat it as a miss, and forwards `wheel` events to `canvas`.

- **Reveal rule** (`src/lib/scene/labelLayout.ts`):
  - **Named constants & pure function**: `NEO_LABEL_MAX_EARTH_SHARE = 0.2`, `NEO_LABEL_REVEAL_FRACTION = 0.45`, `EARTH_LABEL_MIN_CAMERA_DISTANCE = 45`, `MOON_LABEL_MIN_CAMERA_DISTANCE = 18`, `MOON_LABEL_MAX_CAMERA_DISTANCE = 1800`; pure `earthShareOfView`, `showNeoLabel`, `showEarthLabel`, `showMoonLabel`.
  - **Opening Earth frame**: No NEO, Earth, or Moon label shows (tested in `labelLayout.test.ts` for both fixtures and viewports; verified in `desktop-close-1-opening.png`).
  - **Reduced motion at Today**: Tested at `getTodayStop(track)` in `labelLayout.test.ts` and verified in `desktop-close-reduced-today.png` and `phone-close-reduced-today.png`.

- **Pure overlap layout** (`src/lib/scene/labelLayout.ts`):
  - Pure (no DOM, no `three`).
  - Places labels in priority order (`compareLabelPriority`: `selected`, `closest`, `hazardous`, `missDistanceLunar` ascending, `id` ascending) on `right`, `left`, `above`, or `below` (`NEAR_GAP_PX = 10`, or `FAR_GAP_PX = 32` with `leader: true`).
  - Avoids `obstacles` (Earth and Moon labels), `panels` (`overlayPanels` in `SceneLabels.tsx`), and `placed` labels, and keeps inside `viewport` (`EDGE_MARGIN_PX = 4`).
  - Hidden labels count onto the nearest placed label via `"+N nearby"` (`nearbyLine`), which expands the label's box (`NEARBY_PX = 66`) and updates `aria-label` (not a separate control).
  - Throttled to `LAYOUT_INTERVAL_MS = 100` ms (`SceneLabels.tsx:30, 464`); `candidatesFor(previous)` preserves the previous side while it fits, and `REVEAL_SLACK_PX = 4` prevents flicker.

- **Shared anchor with ticket 06** (`SceneLabels.tsx`, `RulerLayer.tsx`):
  - `RulerLayer.tsx` registers arrival elements in `sceneLabelShared.arrivals`; `SceneLabels.tsx` measures each wanted arrival element, includes its size + `STACK_GAP_PX` (2 px) in the `LabelInput` box, and positions it directly below the NEO's name button (`SceneLabels.tsx:441-447, 485-491`).
  - Verified in `desktop-close-reduced-today.png`.

- **Earth's label** (`EarthPip.tsx`, `copy.ts`, `copy.test.ts`, `copy.labels.ts`):
  - `EARTH_UNDER_PIXEL_LABEL` updated to `"Earth (smaller than a pixel from here)"` (no `"pip"`).
  - `EarthPip.tsx` shows `"Earth"` once `distance > 45` (`showEarthLabel`), or `EARTH_UNDER_PIXEL_LABEL` when under 2 px, shares `earthLabelRect` via `sceneLabelShared`, and hides in a NEO view.

- **The Moon's label and its range** (`SceneLabels.tsx`, `copy.labels.ts`):
  - `moonLabel(short)` returns `"Moon · 1 lunar distance"` / `"Moon · 1 LD"`.
  - Finds `"moon"` via `scene.getObjectByName("moon")` without editing `MoonOrbitRing.tsx`.
  - Shown between 18 and 1,800 Earth radii (`showMoonLabel`).

- **No Scene labels at a NEO view**:
  - Both `SceneLabels.tsx:377-384` and `EarthPip.tsx:77, 91` hide all Scene labels when `sceneStore.getState().neoViewTarget !== null`. Verified in `desktop-close-6-neo-view.png`.

- **Strings in `copy.labels.ts` & tests**:
  - New strings live in `src/lib/scene/copy.labels.ts` with `copy.labels.test.ts` verifying non-empty, American spelling, and no standalone alarm words.

- **Accessible names and Tab order**:
  - Accessible names spell out name, lunar distances, Closest, NASA's Potentially hazardous note, and nearby count; visual spans have `aria-hidden="true"`.
  - Buttons are appended to `host` in `space` order (nearest first), ahead of the HUD/overlays in the DOM, and hidden labels use `hidden` (`display: none`) so they are skipped in Tab order.

---

## Ownership & `Decided without the user` Review

- **Files outside the literal ownership list**:
  - `docs/plans/connected-system/spec.md` (1 line marking ticket 14 `done`; per `roles/spec-review.md`, status is normally set by chief of staff at merge).
  - `SceneCanvas.tsx` mount passes `neos`, `space`, `selectedNeoId`, and `onSelectNeo` (ticket said `onSelectNeo` prop only, though the other three props are already in scope and required for `SceneLabels`).
  - `RulerLayer.tsx` also updates `declutter` for ring labels to give way to `sceneLabelShared.namedRects` (Earth and Moon).
- **`Decided without the user:` entries** (none require escalating to the user):
  1. Screen-space floor (`NEO_LABEL_MAX_EARTH_SHARE = 0.2`): explicitly permitted by the ticket; prevents close-pass labels on the phone's opening Earth frame.
  2. Extra props on `<SceneLabels />` in `SceneCanvas.tsx`: necessary and already in scope.
  3. Keeping labels off `overlayPanels` (even closest/selected when marker is under a panel): sound on desktop; phone crowding is tracked in tickets 16/18.
  4. Lunar distance decimal precision and `stopPropagation` + `wheel` forwarding: matches ticket and R3F interaction needs.

---

## Tests-First & Runtime Check

- **Tests-first (`81eac2d`)**: Added `copy.labels.test.ts`, `labelLayout.test.ts`, and updated the single `EARTH_UNDER_PIXEL_LABEL` assertion in `copy.test.ts`. All new/changed tests necessarily failed on `master` (the new modules did not exist and `EARTH_UNDER_PIXEL_LABEL` still contained `"pip"`). No existing test was weakened or removed.
- **Screenshots inspected**:
  - `desktop-close-1-opening.png`, `desktop-close-2-mid-pullback.png`, `desktop-close-3-today.png`, `desktop-close-4-label-tap.png`, `desktop-close-5-moon-stop.png`, `desktop-close-6-neo-view.png`, `desktop-close-reduced-today.png`, `desktop-far-3-today.png`, `desktop-far-5-moon-stop.png`, `desktop-real-3-today.png`, `desktop-real-5-moon-stop.png`, `phone-close-3-today.png`, `phone-close-reduced-today.png`, `phone-far-5-moon-stop.png`.
  - Desktop opening, mid pull-back, Today (all 3 days), label tap, NEO view, and reduced motion all match the ticket.
  - Moon stop (`desktop-close-5-moon-stop.png`, `desktop-real-5-moon-stop.png`) shows the 1 LD ring label overlapping `Moon · 1 lunar distance`.
  - Phone Today with motion (`phone-close-3-today.png`) shows 0 NEO/Moon labels behind the HUD panels.
