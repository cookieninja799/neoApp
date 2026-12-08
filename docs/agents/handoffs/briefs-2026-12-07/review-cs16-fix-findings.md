# Spec review: connected-system-16 fix rounds (`b66c179..connected-system-16`)

Reviewed commits `9a16d6b`, `baf6249`, and `d40f046` on `connected-system-16` against `docs/plans/connected-system/issues/16-readout-declutter.md`, the three fix briefs (`fix-cs16-1.md`, `update-cs16.md`, `fix-cs16-2.md`), `master` (ticket 15), and `docs/agents/standards.md`.

## Findings

No blocking findings.

### Fix briefs checklist

- **`fix-cs16-1.md`**:
  1. Phone title card vs. picker overlap: fixed in `src/components/Scene/SceneLoader.tsx` (`calc(100vw-12.5rem)`) and `src/components/Scene/SceneHud.tsx` (`w-[10rem]`); `rc.mjs` `PARTS` now includes `[data-title-card]` in overlap checks.
  2. Desktop NEO view legend vs. card overlap: fixed in `src/components/Scene/SceneHud.tsx` (`bottom-[11rem]`, 8 px above the legend).
  3. "What is drawn here" open hiding toggle/Previous/Next: fixed in `src/components/Scene/NeoViewHud.tsx` (`sticky -bottom-1.5 -mb-1.5 ... sm:-bottom-2 sm:-mb-2` on `data-testid="neo-view-buttons"`).
  4. Phone/desktop NEO view highlighting "Closest NEO" and showing track stretch/caption: fixed in `src/components/Scene/TrackReadout.tsx` (`offTrack` passed to `StopsList` in both `ReadoutPanel` and `TrackStops`, track caption suppressed when `offTrack`, stretch line shows `neoViewStretchLabel(neoViewName)` = `"Beside <name>"` from `src/lib/scene/copy.opening.ts`).
  5. Stretch line truncation on far-day views: fixed in `src/components/Scene/TrackReadout.tsx` (removed `truncate` from `data-testid="readout-stretch"`).
  6. Phone HUD height at Today: reduced from 214–215 px to 206–207 px via `py-1` in `TrackReadout.tsx` and `py-0.5` in `SceneLegend.tsx`.
  7. Ticket 16 status in `docs/plans/connected-system/spec.md`: reverted to match `master` (0 diff in `spec.md` between `master` and `connected-system-16`).

- **`update-cs16.md`**:
  1. Rebase onto ticket 15 and runtime check: `README.md` documents the post-rebase runs (`layout`, `longStretch`, `folds`) with 15's large Earth and camera path, and notes the `earth-edge-marker` (`NeoViewLayer.tsx`) and canvas ring label (`06`/`15`).
  2. Picker clipping ("View from a N") and 223 px phone HUD side effects: fixed by `w-[10rem]` on the picker / `12.5rem` title-card inset (picker text uncut) and moving `{stretch}` below the `More` row in `TrackReadout.tsx` so the longest stretch label fits on one line at full panel width (206 px).
  3. `spec.md` row matches `master`: confirmed.

- **`fix-cs16-2.md`**:
  - "What is drawn here" opened text hidden behind sticky buttons until scrolled: fixed in `src/components/Scene/NeoViewHud.tsx` by moving `{open && (<div id={foldId} data-testid="neo-view-fold" ...>)}` above the caption and facts, so it shows immediately at 1280x800 and 390x844 while the buttons stay pinned at the bottom edge.

### Ticket 15 preservation

- `git diff --stat master...connected-system-16` vs `git diff --stat 2fcee5d..master` shows zero overlapping `src/` files between ticket 15 and ticket 16, and zero diff in `docs/plans/connected-system/spec.md`. Nothing of ticket 15's behaviour is undone.

### Tests

- No existing tests were weakened or removed.
- New tests in `src/components/Scene/NeoViewHud.test.tsx`, `src/components/Scene/TrackReadout.test.tsx`, and `src/lib/scene/copy.opening.test.ts` directly assert the new behaviour (fold order before caption/buttons, sticky button row classes, `Beside <name>` stretch text, no `aria-current="true"` when `offTrack`, stretch line after `readout-more`, no `truncate` class) and would fail without their corresponding fixes.

### Edits outside owned files

- `src/components/Scene/NeoViewHud.tsx` (and `NeoViewHud.test.tsx`): Ticket 16's owned-files list covers only the outer container classes of `NeoViewHud.tsx`. The edits inside `NeoViewCard` (sticky `neo-view-buttons` row and moving `neo-view-fold` to the top of the card) are **justified**: they were explicitly requested by `fix-cs16-1.md` (item 3) and `fix-cs16-2.md` because ticket 16's HUD placement gives the card a fixed height where the opened fold and buttons would otherwise be inaccessible without scrolling.
- `src/components/Scene/SceneLoader.tsx`: Adjusting `[data-title-card]` max-width (`10.5rem` → `12.5rem`) is an overlay offset change within `SceneLoader.tsx`'s owned scope for ticket 16.

### Standards (`docs/agents/standards.md`)

- American spelling rule holds (`Beside ${name}` in `copy.opening.ts`; no British spellings introduced).

DONE spec-review cs16-fix: passes
