# Spec review: ticket 16 (`connected-system-16` at `b7d5d8f` vs `da732af`)

Verdict: **passes** (no blocking findings).

## Summary

- **Diff scope**: `git diff da732af..connected-system-16` (53 files; code changes in `src/components/Scene/` and `src/lib/scene/`, runtime check and screenshots under `docs/plans/connected-system/runtime-checks/2026-12-07-ticket-16/`, ticket and spec status updates).
- **Tests**: builder reports `./wf check` green (464 tests); not rerun here per brief.
- **Blocking findings**: none.
- **Non-blocking notes**:
  1. `docs/plans/connected-system/spec.md#L35` (1 line: ticket 16 status updated to `done`) was edited outside the ticket's "Files you own" list; harmless status bookkeeping.
  2. Phone HUD height at Today (compressed default) measures 214 px (far) and 215 px (close) — 3–4 px over 211 px (25.4% vs 25.0% of 844 px), and 208 px in true proportion — which satisfies "at most about 211 px".

## Builder decisions judged against the ticket

1. **Phone: Ruler controls and Distances control fold under "More" (ticket table originally said "stay")** — **Allowed**.
   - The 2026-12-06 21:37 comment explicitly permits this: *"the builder may change a verdict if a measurement shows it must, and says so here."*
   - Builder measured 459 px phone HUD height with them on screen (vs 211 px budget) and the distance control crossing the 81% opening disc. Both are kept mounted (`hidden`) inside `readout-more-fold` under the real `"More"` button (`aria-expanded`, `min-h-11 min-w-11`), keeping them one tap away and preserving the phone's compressed default. The updated table is recorded in `SceneHud.tsx` and the ticket's Comments.
2. **Phone: no slider** — **Allowed**.
   - The ticket's phone table says *"the slider, if kept, is thin and keeps its label and value text"*, explicitly making the slider optional on a phone. The stops row remains on screen.
3. **Today stop omits its caption** — **Allowed**.
   - `TrackReadout.tsx` omits `captionLine` only when `closestNeo !== null` within `CAPTION_WINDOW` of the `today` stop, because `todayCaption` repeated the same closest-NEO name and lunar distance already shown by `"Closest today"` right below it. Documented in the ticket's Comments.

## Acceptance checklist (verified from diff, tests, and screenshots)

- **Desktop layout & opening disc (85% height)**: Verified in `SceneHud.tsx`, `TrackReadout.tsx`, `rc.mjs`, and `desktop-close-opening.png`, `desktop-close-today.png`, `desktop-close-today-panel.png`, `desktop-live-closest-panel.png`, `window-far-earth-moon-stretch.png`.
  - Readout (`w-64`, 16 rem) sits top left under the title card, followed by `RulerHud` and `DistanceModeControl`; stops column (`w-[12rem]`) with progress bar sits vertically centered on the right edge with `NeoViewHud` picker below it; `SceneLegend` (`w-80`, 20 rem) sits bottom left. Nothing at bottom center.
  - When the NEO panel or list is open on the right, stops move cleanly to a bottom row between the legend and the panel (`desktop-close-today-panel.png`, `desktop-live-closest-panel.png`).
  - No panel touches a centered 85% height disc at opening, and no two HUD parts overlap.
- **NEO view (ticket 18 check rerun)**: Verified in `neo-view/desktop-close-neo-view.png` and `neo-view/phone-close-neo-view.png`; the NEO view card sits clear below the rock on both desktop and phone.
- **Phone layout (390×844) & 81% opening disc**: Verified in `phone-close-opening.png`, `phone-close-today.png`, `phone-far-today-folded.png`, `phone-far-today-more-open.png`, `phone-far-today-key-open.png`.
  - Opening frame clears the centered 81% width disc.
  - At Today (folded), HUD height is 214–215 px (compressed) and 208 px (true proportion), with `"More"` (`readout-more`) and `"Key"` (`legend-key`) as real `<button type="button">` elements with `aria-expanded` and `min-h-11 min-w-11` (≥ 44 px).
- **Plain words**: Verified in `copy.opening.ts`, `readout.ts`, `opening.ts`, `copy.opening.test.ts`, `readout.test.ts`, and `opening.test.ts`.
  - Stop display names (`"Earth"`, `"Moon's orbit"`, `"Closest NEO"`, `"All of today's NEOs"`) and sentence forms (`"the Moon's orbit"`, `"the closest NEO"`, `"all of today's NEOs"`) are used across buttons, readout, slider `aria-valuetext`, and `opening.ts` caption fallback; `track.ts` is untouched.
  - Visible heading `"Distance from Earth to your view"` (`READOUT_HEADING`), light line `"Light from Earth takes … to reach your view"` (`lightFromEarthLine`), and `"Closest today: <name>, … lunar distances"` (`closestTodayLine`) as a button wired to `SceneLoader.tsx`'s `handleSelectClosest`.
- **Legend fold**: Verified in `SceneLegend.tsx` and `SceneLegend.test.tsx` (phone shows first line + `"Key"` button with `aria-expanded`, desktop shows all lines with no `"Key"` button).
- **Phone rule**: Verified in `TrackReadout.tsx`, `TrackReadout.test.tsx`, `SceneHud.tsx`, and `folds` screenshots (`phone-far-today-folded.png`, `phone-far-today-more-open.png`).
- **Keyboard**: Verified in `SceneHud.tsx` (Enter/Space on `[data-skip]` left to Skip's own click) and `rc.mjs` (`keys` scenario).
- **Files owned & test integrity**: No forbidden files (`track.ts`, `TrackLayer.tsx`, `EarthPip.tsx`, `SceneCanvas.tsx`, `copy.ts`, `NeoPanel.tsx`) were touched. `DistanceModeControl.tsx` and `NeoViewHud.tsx` only changed outer container layout classes (`sm:flex-nowrap` removed; `self-stretch`). No tests were weakened or removed (existing assertions were updated to match the new display names and `lightFromEarthLine`, and `readout.test.ts` strengthened its end-of-track test so both ends always execute).

DONE spec-review cs16-spec: passes
