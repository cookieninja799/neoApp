# Ticket 18 runtime checks (2026-12-06)

Headless Chromium on software GL, dev server on a free port, fixture days (`?fixture=far`, `?fixture=close`). Script: `rc.mjs` (`node rc.mjs views|reduced|control|tab`). Screenshots in `shots/`, all looked at. Rows are CSS pixels from the top of the viewport; the rock's rows are the drawn mesh's projected lowest and highest points (the mesh as it stood in that frame; the rule keeps its worst-case turn clear). The card's top row is read from the section's rectangle.

Budget (`NEO_VIEW_CARD_BUDGET_PX`): card 190 px tall on the phone (top row 287 of 844), 166 px on desktop (top row 302 of 800). Measured card height: 190 and 166, closed and open.

## Rock clear of the card, toggle closed

| Day | Size | NEO | Rock top row | Rock lowest row | Card top row | Share (shorter side) |
| --- | --- | --- | --- | --- | --- | --- |
| far | desktop | fx-far-1 | 43 | 263 | 302 | 0.27 |
| far | desktop | fx-far-2 (Next NEO) | 59 | 261 | 302 | 0.25 |
| far | phone | fx-far-1 | 181 | 264 | 287 | 0.21 |
| far | phone | fx-far-2 (Next NEO) | 183 | 263 | 287 | 0.21 |
| close | desktop | fx-close-1 | 47 | 265 | 302 | 0.27 |
| close | desktop | fx-close-2 (Next NEO) | 36 | 273 | 302 | 0.30 |
| close | phone | fx-close-1 | 180 | 275 | 287 | 0.21 |
| close | phone | fx-close-2 (Next NEO) | 183 | 263 | 287 | 0.25 |

Toggle open (card scrolls inside, top edge unchanged): far desktop 41 to 260, far phone 183 to 266, close desktop 44 to 268, close phone 183 to 273, all above the card's top (302, 287). Reduced motion (close day, closed): desktop 39 to 267, phone 180 to 269.

Before (master, with ticket 06's HUD): phone card top 234 and rock lowest row 270 to 286, desktop card top 278 and rock lowest row 325 to 339 (`before` numbers from the same script; not saved as shots).

## Card

- Closed, drawn tags in view: 2 (View, shape and spin; the rock's size line). The Earth sentence's tag is in the fold.
- Closed lines that wrap: caption 3 lines (phone), 2 (desktop); pill 3 rows (phone), 2 (desktop).
- Tab order at a NEO view: toggle, Next NEO (Previous is disabled at the first), Back to Earth, then the Distances True radio (Compressed is disabled, so skipped), the slider and the stop buttons. Enter and Space each flip `aria-expanded` (false, true, false, true, false); closed, the Earth sentence is not in the DOM (0), open it is (1).

## Control

Phone (compressed default) and desktop (true default), by the script's `control` scenario: Earth stop, Today, a NEO view 1 s in and settled, back at Today. In every state the lit option, the legend line and the readout agree (log in `control`). Phone: Today lights Compressed; the NEO view lights True with Compressed disabled and the note; back at Today lights Compressed again. Desktop: Today True; after choosing Compressed, Today lights Compressed (legend: compressed); a NEO view lights True with the note; back at Today lights Compressed again.

## Not seen

A real screen reader; a real phone; the live NASA day; a mid-transition frame of the control.
