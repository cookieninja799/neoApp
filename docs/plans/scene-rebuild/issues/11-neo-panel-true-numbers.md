# 11: Tap a NEO: the panel with its true numbers and terms

Parent spec: [../spec.md](../spec.md).

## What to build

Tapping or clicking a NEO opens its panel (a bottom sheet on a phone, a side panel on desktop): name; estimated diameter as a range labelled an estimate; speed; Miss distance leading with lunar distances (NASA's own figure) and kilometres on the line below; the Close approach date; the Potentially hazardous classification with ticket 08's in-place explanation; and a link to the NEO's NASA JPL page. Every value is tagged `NASA` or `drawn`. Terms (Miss distance, Close approach, NEO, lunar distance) are explained where they appear, by an inline expandable note or tooltip that works on touch and keyboard, with the wording from ticket 08 and one link per term. The panel closes by tap outside, a close control and `Esc`.

Spec sections: Slice 5 ("NEO panel", "Terms explained where they appear", "Links out"), Stories 12, 13 (the lunar-distance half), 15 to 18, Principles 3, 4, 6.

**Blocked by:** 07, 08, 10.

**Stops at:** None.

**Where:** local.

**Removes:** Nothing.

**One-way door:** no.

**Builder fit:** broad (UI, interaction, wording). Standard row or above.

**Size:** M.

**Status:** done (2026-12-06, on branch scene-rebuild-11, not merged)

- [x] Tests first: reuse and extend ticket 09's value formatter for the panel's lines (a function shared by list and panel, not a copy); a test that the panel's lines for a NEO equal the list's lines for it; seen failing before the change.
- [x] Runtime check with screenshots on desktop and phone width: tap opens the panel with true numbers; the Potentially hazardous explanation shows in place for a hazardous NEO; each term's note opens by touch and keyboard.
- [x] No red, no pulsing, no warning symbol, no "danger" or "threat" anywhere in the panel (grep and eyes).
- [x] `./wf check` passes.

## Comments

- Extended `src/lib/neo/format.ts` with `formatNeoPanel(neo)` (delegating directly to `formatNeoLines(neo)`, sharing all formatted lines with `AccessibleNeoList`, adding `TERMS` from `src/lib/terms.ts` and a calm `drawn` Scene note without depending on `src/lib/scene/values.ts`).
- Built `src/components/NeoPanel.tsx` as a responsive bottom sheet on phones (`< sm`) with tap-outside backdrop and a right-hand side panel on desktop (`sm+`), closing via tap outside, Close button, and `Esc`. Inline expandable term notes (`NEO`, `Miss distance`, `lunar distance`, `Close approach`, and `Potentially hazardous`) work on touch, mouse, and keyboard with one NASA link per term.
- Wired `NeoPanel` into `src/components/Scene/SceneLoader.tsx`, replacing the ticket 07 temporary selection indicator, and added optional `onSelectNeo` / `"Open panel"` triggers to `src/components/AccessibleNeoList.tsx` so keyboard users can open a NEO's panel from the list and return focus to `"Today's NEOs list"` on `Esc`.
- Decided without the user: closing the NEO panel when opened from the accessible list drawer returns focus to the `"Today's NEOs list"` header button (the closest existing pattern from ticket 10's drawer focus return) so `Esc` leaves a clean Scene without dropping focus to `document.body`.
- Browser check (headless Chromium on port 3111): verified 1280x800 desktop side panel, 390x844 phone bottom sheet, inline term notes, tap-outside close on phone, and full keyboard path (`Tab` -> list -> `Open panel` -> panel `h2` focus -> `Tab`/`Enter` on term note -> `Esc` closes and returns focus to `"Today's NEOs list"`). Snapshot day (`2026-12-06`) had 0 Potentially hazardous NEOs; in-place hazardous explanation is covered by `src/components/NeoPanel.test.tsx` and `src/lib/neo/format.test.ts`.
- Fix round: removed the panel's `drawn` note and `formatNeoPanel` wrapper (panel now calls `formatNeoLines` and imports `TERMS` directly), shared `ValueTagBadge` between list and panel, closed the desktop panel on pointer press outside (legend/title card) while preserving Scene NEO swaps and list toggle, raised phone button touch targets to >= 44 px (`>= 24 px` at `sm+`), cleaned up `AccessibleNeoList` (`Open panel for <name>`, dropped `selectedNeoId`/`aria-pressed`), and fixed `SceneLoader` updater purity and focus-return bookkeeping.
- Decided without the user: the panel carries no "drawn" note (the always-visible legend says what is drawn), and the NEO's name and the JPL link carry no tag, as in the list.
