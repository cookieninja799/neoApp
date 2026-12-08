# Ticket 16 runtime checks (2026-12-07)

Headless Chromium on software GL, dev server on a free port (3116), fixture days (`?fixture=far`, `?fixture=close`) and the live NASA day. Script: `rc.mjs` (`node rc.mjs layout|longStretch|stretch|panel|closest|folds|keys`); the NEO views are ticket 18's `rc.mjs views`, rerun into `shots/neo-view/`. Every screenshot in `shots/` was looked at. Boxes are CSS pixels `[left, top, right, bottom]` of each visible HUD part. "Rule disc" is a centered disc of 85% of the shorter side (desktop) or 81% of the width (phone), Earth's size at the opening with ticket 15. "Earth's disc" is the drawn Earth's silhouette projected from the camera. "HUD height" is the union of the parts' rows below the title card.

Which run each section is from:

- **Fix round 2** (after the rebase onto 15): the NEO views (`shots/neo-view/`, all twelve).
- **After the rebase onto ticket 15** (the update round, same day): `layout`, `longStretch` and `folds`. Their shots and numbers below show 16's layout with 15's camera path and large Earth.
- **Fix round 1, before 15:** `stretch` (`window-far-earth-moon-stretch.png`, `desktop-far-earth-moon-stretch.png`).
- **First build, before 15:** `panel`, `closest`, `keys`.

The overlap check counts the title card as a part.

## Layout (both fixture days)

| Size | Stop | Overlaps | Hits rule disc | Hits Earth's disc | HUD height |
| --- | --- | --- | --- | --- | --- |
| 1280x800 | Today (far, close) | none | none | none | 542, 562 |
| 1280x800 | Earth stop (opening) | none | none | none (Earth 85% of height) | 590 |
| 1264x779 (the user's window) | Today (far, close) | none | none | none | 535, 552 |
| 1264x779 | Earth stop (opening) | none | none | none (Earth 85% of height) | 582 to 590 |
| 1264x779 | Between Earth and the Moon's orbit (the user's stop; before 15) | none | none | none | 577 |
| 390x844 | Today (far, close; compressed default) | none | none | none | **206, 207** |
| 390x844 | Today, true proportion, folded | none | none | none | **204** |
| 390x844 | Earth stop (opening) | none | none | none (Earth 81% of width) | 204, 205 |
| 1280x800, 390x844 | Between the Moon's orbit and Today (far) | none | none | none | 587, **206** |

Desktop at 1280x800: readout `[16,102,272,309]`, ruler `[16,317,272,438]`, distance control `[16,446,272,492]`, stops `[1072,288,1264,468]`, picker under the stops, legend `[16,632,336,784]`. Nothing between x 272 and x 1072 except the Scene. Compare `shots/window-far-earth-moon-stretch.png` with the user's `docs/research/2026-12-06-tora-apps-visual-clutter/user-desktop-overlays-2026-12-06-2149.png`: same window size and stretch, centre now clear.

With 15's Earth at the opening (`*-opening.png`), every panel sits outside Earth's disc at both sizes. In `desktop-close-opening.png` and `desktop-far-opening.png` the ruler's ring label ("1 lunar distance · 1.28 s of light travel") is drawn across Earth's face; that label is in the canvas (06, 15), not a HUD panel.

Phone at Today: title card `[12,12,202,94]`, picker `[218,56,373,100]` (16 px right of the title card), readout (with the stops row) `[12,625,378,776]`, legend `[12,782,378,832]`. The picker's closed text reads "View from a NEO…" in full in `phone-*-today.png` and `phone-*-opening.png`: the title card on a phone is now at most 100vw − 12.5rem (its date and count were already on two lines, so its bottom stays at 94) and the picker's box is 10 rem.

The longest stretch label, "Between the Moon's orbit and all of today's NEOs", shows whole at both sizes (`desktop-far-moon-today-stretch.png`, two lines in the 16 rem desktop readout; `phone-far-moon-today-stretch.png`, one line). On a phone the stretch line now sits under the More row at the panel's full width (344 px; the label's scroll width equals that width), so the HUD stays at 206 px while it shows.

## Panel open

Desktop (a label click, close day; and the live day through "Closest today"): panel `[848,64,1264,704]`. The stops become a row at the bottom `[367,741,801,777]` with the picker above it. No overlaps. Phone: the panel is the modal bottom sheet over a backdrop and covers the bottom HUD, as before this ticket.

## Closest today (live day)

From the first frame: "Closest today: (2019 VS5), 26.8 lunar distances" with its NASA tag, desktop and phone. Pressing it opened that NEO's panel (heading "(2019 VS5)") at both sizes. With a fixture day the button cannot open a panel: the fixture NEOs are not the day's NEOs `SceneLoader` looks the name up in.

## Phone folds (far day, Today)

| State | More | Light line | Ruler, distance control shown | Key | Legend's other lines |
| --- | --- | --- | --- | --- | --- |
| first | false | absent | no | false | absent |
| More open (compressed) | true | absent (compressed: no camera distance) | yes | false | absent |
| More open, True | true | "Light from Earth takes 16 min 11 s to reach your view" | yes | false | absent |
| More closed, True | false | absent | no | false | absent |
| Key open | false | absent | no | true | present |
| Key closed again | false | absent | no | false | absent |

Shots: `phone-far-today-folded.png`, `phone-far-today-more-open.png`, `phone-far-today-true-folded.png`, `phone-far-today-key-open.png`.

## Keyboard

- Skip during the pull-back, focused and Enter: the stretch line went from "Earth" to "All of today's NEOs" and Skip went away, on desktop and phone. Before the fix in `SceneHud.tsx` the same check left the camera at Earth: the "any key stops the move" rule hid Skip before its click.
- Tab order at Today, desktop: the Scene's NEO labels, the list button, the slider (`aria-valuetext` "All of today's NEOs, 9.5 million kilometers, 24.6 lunar distances"), Closest today, Run at light speed, the four rates, Distances True, the four stops (Earth, Closest NEO, Moon's orbit, All of today's NEOs), the picker.
- Phone: the labels, the list button, the picker, More, Closest today, the four stops, Key. The folded ruler and distance control are not in the order while folded.

## NEO view (ticket 18's check, rerun)

| Day | Size | NEO | Rock top row | Rock lowest row | Card top row |
| --- | --- | --- | --- | --- | --- |
| far | desktop | fx-far-1 / fx-far-2 / open | 54 / 32 / 35 | 252 / 271 / 274 | 458 |
| far | phone | fx-far-1 / fx-far-2 / open | 180 / 182 / 181 | 265 / 264 / 265 | 432 |
| close | desktop | fx-close-1 / fx-close-2 / open | 42 / 26 / 40 | 261 / 284 / 267 | 458 |
| close | phone | fx-close-1 / fx-close-2 / open | 180 / 183 / 181 | 273 / 264 / 275 | 431 |

Fix round 2 run, with 15 in. Ticket 18's off-screen Earth marker ("← Earth DRAWN", `earth-edge-marker`) on desktop measured `[13,249,128,30]` on the far day and `[13,343,128,30]` on the close day: under the left HUD column (the readout, then the distance control), so only its left edge shows (`desktop-far-neo-view-open.png`, at x 13, y 263). It is drawn by `NeoViewLayer.tsx` at `z-[6]`, under the HUD's `z-10`; not fixed here (see the ticket's Comments). On the phone it shows whole above the card (`phone-*-neo-view*.png`).

Fix round 1:

- Desktop: the card moved up from a top row of 498 to 458, so its bottom (624) is 8 px above the legend's top (632) and the legend no longer sits on the card's text (`desktop-*-neo-view*.png`). It stays inside ticket 18's budget (card top no higher than row 303): the rock's lowest row is 284 at most, above the card's top (458).
- "What is drawn here" open (fix round 2, retaken after it): the opened text is the card's first block, so it shows at once with no scrolling. In all four `*-neo-view-open.png` the three lines read whole: "Earth is off screen, 55 (far) / 53 (close) degrees to the left", "The rock is drawn at a size chosen to fill a third of the frame; Earth and the Moon are at their true apparent size", "The distance and the Moon comparison are worked from NASA's Miss distance". Under them the caption's first line or two show, and the rest of the caption and the facts are cut off by the buttons (they are reached by scrolling the card). The toggle, Previous NEO and Next NEO (and Back to Earth on desktop) show at the card's bottom edge. Closed, the card's content (164 desktop, 188 phone) fits its height (166, 190) and does not scroll.
- At a NEO view the readout's stretch line names the NEO ("Beside (fixture close 2)") and no stop is lit, in the phone's row (`phone-close-neo-view-next.png`) or the desktop column (`desktop-close-neo-view-next.png`). The track caption is not shown there.

In every state the lit option, the legend and the readout agree: True lit, Compressed disabled, the note shown. No console errors.

## Not seen

The pull-back's first frame (the Earth stop it starts from was measured); a real phone; a screen reader; the empty-day and stored-day notices with this layout. The round "N" at the bottom left of every shot is Next.js's dev indicator, not part of the app.
