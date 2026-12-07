# Standards Review — connected-system-18 (`91f27ae` vs `7683e31`)

Reviewed branch `connected-system-18` at `91f27ae` against base `7683e31` using the Standards axis of `.agents/skills/code-review/SKILL.md` and `docs/agents/standards.md`. No source files were edited and `./wf check` was not re-run (reported passing with 406 tests).

## Findings

**0 blocking findings.**

### Non-blocking (judgement call)

1. **Brittle class-string `.replace()` on `BUTTON_CLASS`** — `src/components/Scene/NeoViewHud.tsx` (`NeoViewCard`, toggle `<button>`)
   - **Baseline smell (judgement call):** `className={BUTTON_CLASS.replace("sm:min-h-8", "sm:min-h-11")}` relies on an exact substring in `BUTTON_CLASS` to keep the toggle's 44 px tap target at the `sm:` breakpoint. If `BUTTON_CLASS` is later edited (for example `sm:min-h-8` → `sm:min-h-9`), `.replace()` silently becomes a no-op and shrinks the toggle's desktop tap target.
   - **Fix:** Split `BUTTON_CLASS` into a shared base string and append `sm:min-h-8` on the other buttons vs `sm:min-h-11` on the toggle.

## Checklist summary

- **Written standards (`docs/agents/standards.md`, `docs/VISION.md`):**
  - *American spelling & calm tone:* Checked every new and changed user-facing string (`TRUE_ONLY_CONTROL_NOTE` in `src/lib/scene/copy.mode.ts`, `earthOffScreenSentence` in `src/lib/scene/copy.view.ts`, `WHAT_IS_DRAWN_LABEL` toggle label and working note in `src/components/Scene/NeoViewHud.tsx`). All use American spelling and calm, non-alarming wording.
- **Tests:**
  - *Existing tests edited:*
    - `src/lib/scene/copy.view.test.ts` (1 line): updated expected string for `earthOffScreenSentence` to match the shortened copy; exact full-string equality assertion preserved.
    - `src/lib/scene/track.test.ts` (2 existing assertions updated + 3 new `it` blocks added): replaced `DEFAULT_NEO_VIEW_CENTER_Y` and `DEFAULT_NEO_VIEW_SHARE` with `neoViewPlacement(DESKTOP_ASPECT).centerY` and `placement.share` with the same tolerances (`3` decimal places on look-angle, `0.03` on `centerY`, `0.01` on `share`) plus `expect(placement.share).toBeLessThanOrEqual(DEFAULT_NEO_VIEW_SHARE)`. Added real pinning/geometric assertions for `NEO_VIEW_CARD_BUDGET_PX`, rock-clear pixel rows, and `buildRockGeometry` reach vs `NEO_VIEW_ROCK_REACH`.
  - *New test files:* `src/components/Scene/DistanceModeControl.test.tsx`, `src/components/Scene/NeoViewHud.test.tsx`, and new cases in `src/lib/scene/compressedFit.test.ts` all assert real behavior (no weakened or vacuous assertions). Note: `NeoViewHud.test.tsx` tests open/closed via `initialOpen` (no DOM click library in `package.json`), with click/Enter/Space verified in `rc.mjs`.
- **Magic numbers:**
  - `NEO_VIEW_CARD_BUDGET_PX`, `NEO_VIEW_CARD_GAP_PX`, `NEO_VIEW_ROCK_REACH`, and `NEO_VIEW_MIN_SHARE` in `src/lib/scene/track.ts` are all named, documented with units/rationale, and pinned in `src/lib/scene/track.test.ts`.
- **Types, dead code, unused exports/imports:**
  - No `any` or `@ts-ignore` / `@ts-expect-error` added.
  - `DEFAULT_NEO_VIEW_CENTER_Y` and native `<details>`/`<summary>` removed cleanly with no remaining references in `src/`. All new exports and imports are used.
- **Accessibility:**
  - `NeoViewHud.tsx` toggle is a native `<button type="button">` with `aria-expanded={open}`, `aria-controls={open ? foldId : undefined}` (only set when mounted), 44 px minimum height (`min-h-11` / `sm:min-h-11`), native Enter/Space support, and `focus-visible:ring-2`.
  - `DistanceModeControl.tsx` uses a `<fieldset aria-describedby={hintId}>` with `<legend className="sr-only">`, native `disabled={disabled}` on the Compressed `<input type="radio">`, and renders `TRUE_ONLY_CONTROL_NOTE` inside `#hintId` when `!canCompress`.
- **Render loop / allocations:**
  - No per-frame allocations or DOM layout reads added to any render loop (`useFrame` or `requestAnimationFrame`).
- **Runtime checks (`docs/plans/connected-system/runtime-checks/2026-12-06-ticket-18/`):**
  - `README.md`, `rc.mjs`, and 25 PNGs (~3.0 MB total, 50–176 KB each) match the repo's established convention in sibling `ticket-04` through `ticket-13` folders and are acceptable in size.
