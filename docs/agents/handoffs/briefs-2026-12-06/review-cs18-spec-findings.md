# Spec Review: connected-system-18 (`91f27ae` vs `7683e31`)

Ticket: `docs/plans/connected-system/issues/18-neo-view-clear-rock-and-honest-control.md` (including "Added 2026-12-06 21:37 EST").
Verification baseline quoted from brief: `./wf check` passed on `91f27ae` (406 tests); coordinator baseline confirmed the 4 new/changed test files fail on `master` (12 tests).

## Verdict

**Passes** — no blocking spec findings. Three non-blocking observations and two `Decided without the user` items are noted below for the user.

## Item-by-item check

1. **Rock clear of the card at every NEO view (1280x800 and 390x844, both fixture days)**
   - `src/lib/scene/track.ts` defines `NEO_VIEW_CARD_BUDGET_PX`, `NEO_VIEW_CARD_GAP_PX` (8 px), and `NEO_VIEW_ROCK_REACH` (1.25), and `neoViewPlacement(aspect)` computes `share` and `centerY` from that budget. `buildNeoViewStop` passes `placement.centerY` to `computeViewLookAt` and `placement.share` to `computeViewingScale`.
   - `src/lib/scene/track.test.ts` reads `NEO_VIEW_CARD_BUDGET_PX` directly and verifies for every NEO on both `FAR_DAY` and `CLOSE_PASS_DAY` at both `1280x800` and `390x844` that the projected lowest point of the `NEO_VIEW_ROCK_REACH`-scaled sphere is above `cardTopRow` and its highest point is below `clearOfTop`. A separate test verifies that `buildRockGeometry` for every fixture NEO at both tiers has vertex reach `<= NEO_VIEW_ROCK_REACH`.
   - **Share reduction (`Decided without the user`):** Desktop `share` is ~0.275 and phone `share` is ~0.219 (rather than `1/3`). Given the clear band above the card (275 px desktop, 107 px phone) and a spinning sculpted rock reaching up to 1.238 radii (with `NEO_VIEW_ROCK_REACH = 1.25`), this is the smallest reduction that guarantees no rotation touches the card or title card (with `reach = 1`, desktop would be `1/3` but a turning rock could dip ~20 px into the gap/card; phone would still be ~0.274, below `1/3`, because of the 107 px band under the title card). This `Decided without the user` choice should be surfaced to the user in case they prefer `1/3` on desktop.

2. **Distances control highlights what is drawn**
   - `shownDistanceMode(layout)` in `src/lib/scene/compressedFit.ts` returns `1` for finite `layout >= 0.5` and `0` otherwise (pinned in `compressedFit.test.ts` for `0`, `0.49`, `0.5`, `1`, `NaN`, `+Infinity`).
   - `src/components/Scene/DistanceModeControl.tsx` computes `drawn = shownDistanceMode(effectiveLayout(track, trackPosition, distanceMode, neoViewTarget))` and `canCompress = effectiveLayout(track, trackPosition, 1, neoViewTarget) > 0`.
   - `True` is checked at every NEO view and the Earth stop; `Compressed` is disabled there with `TRUE_ONLY_CONTROL_NOTE` (`"Earth and NEO views are always in true proportion"` in `src/lib/scene/copy.mode.ts`) rendered in `data-testid="distance-mode-note"` and linked via `aria-describedby`.
   - `writeModeChoice(browserSessionStorage(), choice)` is called only inside `choose(choice)` on user change; `target` and `chosenRef` preserve the remembered choice so returning to the overview restores it.
   - `src/components/Scene/DistanceModeControl.test.tsx` tests NEO view, Earth stop, Today stop (modes 0 and 1), `aria-describedby`, and every stop/NEO view of both fixture days at both sizes against `legendLineFor(effectiveLayout(...))`.

3. **Card budget constant and its pin**
   - `NEO_VIEW_CARD_BUDGET_PX` in `src/lib/scene/track.ts` (`phone`: `cardHeight: 190`, `cardTopFromBottom: 557`, `clearOfTop: 164`; `desktop`: `cardHeight: 166`, `cardTopFromBottom: 497`, `clearOfTop: 12`) is pinned in `src/lib/scene/track.test.ts`.
   - `NeoViewCard` in `src/components/Scene/NeoViewHud.tsx` binds `--neo-card-h-phone` and `--neo-card-h-desktop` from `NEO_VIEW_CARD_BUDGET_PX` and applies `h-[var(--neo-card-h-phone)] sm:h-[var(--neo-card-h-desktop)]` with `overflow-y-auto`; `src/components/Scene/NeoViewHud.test.tsx` pins those CSS variables and classes.

4. **Toggle, always-visible facts/tags, and step buttons**
   - `NeoViewCard` renders a `<button type="button" data-testid="neo-view-toggle">` labeled `"What is drawn here"`, closed by default (`useState(initialOpen)` with `initialOpen = false`), with `aria-expanded={open}`, `aria-controls`, and `min-h-11` (44 px) on both phone and desktop (`BUTTON_CLASS.replace("sm:min-h-8", "sm:min-h-11")`).
   - Name, Miss distance (`NASA`), speed (`NASA`), `"View, shape and spin"` (`drawn`), and rock size line (`drawn`) are always outside the fold. `Previous NEO`, `Next NEO`, and `Back to Earth` (in-card on desktop, `neo-view-back-top` pill on phone) remain visible.
   - **Non-blocking observations:**
     - **Fold contents (`Decided without the user`):** The Earth sentence (and its `drawn` tag when Earth is off screen) is inside the fold alongside `"What is drawn here"` prose and the working note. Because the Earth sentence itself is hidden when closed, no untagged invented value is exposed.
     - **Unit test vs. browser test for toggle interaction:** `NeoViewHud.test.tsx` tests closed/open states via `initialOpen={false}` and `initialOpen={true}` with `renderToStaticMarkup` because the repo has no DOM testing library; click, Enter, and Space interaction and DOM presence/absence were verified in Playwright (`rc.mjs`).
     - **Closed card wrapping:** On phone the caption wraps to 3 lines (2 on desktop) and the flex-wrap pill wraps to 3 rows (2 on desktop), as documented in the runtime-check README and ticket Comments.

5. **File ownership and test integrity**
   - All edited/added source and test files are within the ticket's ownership list (`track.ts`/`track.test.ts`, `NeoViewHud.tsx`/`NeoViewHud.test.tsx`, `copy.view.ts`/`copy.view.test.ts`, `DistanceModeControl.tsx`/`DistanceModeControl.test.tsx`, `compressedFit.ts`/`compressedFit.test.ts`, `copy.mode.ts`).
   - `copy.view.ts` and `copy.view.test.ts` changed only to shorten `earthOffScreenSentence`.
   - No existing test was weakened or removed (`track.test.ts` updated the rock-in-frame assertions from `DEFAULT_NEO_VIEW_SHARE`/`DEFAULT_NEO_VIEW_CENTER_Y` to `neoViewPlacement(aspect)` while keeping `<= DEFAULT_NEO_VIEW_SHARE`).

6. **Runtime-check README and screenshots**
   - Reviewed `docs/plans/connected-system/runtime-checks/2026-12-06-ticket-18/README.md` and inspected 12 PNGs (`desktop-{far,close}-neo-view{,-open}.png`, `phone-{far,close}-neo-view{,-open}.png`, `desktop-control-{3-today-compressed,5-neo-view}.png`, `phone-control-{2-today,5-neo-view}.png`).
   - All 8 view shots show the rock's full outline clear of the card (and clear of the title card and Earth edge marker on phone) on both fixture days at both sizes, closed and open, with the card height fixed at 166 px (desktop) and 190 px (phone) and `NASA`/`drawn` tags visible when closed.
   - All 4 control shots show the highlighted option (`Compressed` at Today when compressed, `True` with `Compressed` disabled and the note at NEO view) agreeing with the legend.
