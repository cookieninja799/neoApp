# Ticket 16 runtime checks (2026-12-07)

Headless Chromium on software GL, dev server on a free port (3116), fixture days (`?fixture=far`, `?fixture=close`) and the live NASA day. Script: `rc.mjs` (`node rc.mjs layout|longStretch|stretch|panel|closest|folds|keys`); the NEO views are ticket 18's `rc.mjs views`, rerun into `shots/neo-view/`. Every screenshot in `shots/` was looked at. Boxes are CSS pixels `[left, top, right, bottom]` of each visible HUD part. "Rule disc" is a centered disc of 85% of the shorter side (desktop) or 81% of the width (phone), Earth's size at the opening once ticket 15 lands. "Earth's disc" is the drawn Earth's silhouette projected from the camera. "HUD height" is the union of the parts' rows below the title card.

Fix round 1 (same day) retook `layout`, `stretch` (it now also writes `desktop-far-earth-moon-stretch.png`), `longStretch` (new), `folds` and the NEO views; the sections below give the retaken numbers. `panel`, `closest` and `keys` were not retaken: their sections are from the first build. The overlap check now counts the title card as a part.

## Layout (both fixture days)

| Size | Stop | Overlaps | Hits rule disc | Hits Earth's disc | HUD height |
| --- | --- | --- | --- | --- | --- |
| 1280x800 | Today (far, close) | none | none | none | 542, 562 |
| 1280x800 | Earth stop (opening) | none | none | none (Earth 41% of height) | 590 |
| 1264x779 (the user's window) | Today (far, close) | none | none | none | 535, 552 |
| 1264x779 | Earth stop (opening) | none | none | none | 582 to 590 |
| 1264x779 | Between Earth and the Moon's orbit (the user's stop) | none | none | none | 577 |
| 390x844 | Today (far, close; compressed default) | none | none | none | **206, 207** |
| 390x844 | Today, true proportion, folded | none | none | none | **200** |
| 390x844 | Earth stop (opening) | none | none | none (Earth 40% of width) | 200, 201 |
| 1280x800, 390x844 | Between the Moon's orbit and Today (far) | none | none | none | 587, **223** |

Desktop at 1280x800: readout `[16,102,272,309]`, ruler `[16,317,272,438]`, distance control `[16,446,272,492]`, stops `[1072,288,1264,468]`, picker under the stops, legend `[16,632,336,784]`. Nothing between x 272 and x 1072 except the Scene. Compare `shots/window-far-earth-moon-stretch.png` with the user's `docs/research/2026-12-06-tora-apps-visual-clutter/user-desktop-overlays-2026-12-06-2149.png`: same window size and stretch, centre now clear.

Phone at Today: title card `[12,12,234,94]`, picker `[250,56,378,100]` (16 px right of the title card; before the fix it started at x 223, inside the card), readout (with the stops row) `[12,625,378,776]`, legend `[12,782,378,832]`. In `phone-*-today.png` and `phone-*-opening.png` the picker's closed text is cut to "View from a N" at its new 8 rem width.

The phone HUD at Today went from 214–215 px to 206–207 px by trimming the readout's and the legend's vertical padding (2 px each, top and bottom). The longest stretch label, "Between the Moon's orbit and all of today's NEOs", now wraps to two lines instead of being cut off (`desktop-far-moon-today-stretch.png`, `phone-far-moon-today-stretch.png`; the line's scroll width equals its width at both sizes); on a phone that costs one line, 223 px while it shows.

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
| far | desktop | fx-far-1 / fx-far-2 / open | 44 / 32 / 34 | 258 / 269 / 267 | 458 |
| far | phone | fx-far-1 / fx-far-2 / open | 180 / 183 / 181 | 265 / 265 / 264 | 436 |
| close | desktop | fx-close-1 / fx-close-2 / open | 43 / 34 / 43 | 254 / 278 / 262 | 458 |
| close | phone | fx-close-1 / fx-close-2 / open | 181 / 183 / 180 | 274 / 265 / 275 | 435 |

Fix round 1:

- Desktop: the card moved up from a top row of 498 to 458, so its bottom (624) is 8 px above the legend's top (632) and the legend no longer sits on the card's text (`desktop-*-neo-view*.png`). It stays inside ticket 18's budget (card top no higher than row 303): the rock's lowest row is 278 at most.
- "What is drawn here" open, both sizes: the toggle, Previous NEO, Next NEO (and Back to Earth on desktop) stay at the card's bottom edge while the open text scrolls under them (`*-neo-view-open.png`); the text no longer shows below the buttons. Closed, the card's content (164 desktop, 188 phone) fits its height (166, 190) and does not scroll.
- At a NEO view the readout's stretch line names the NEO ("Beside (fixture close 2)") and no stop is lit, in the phone's row (`phone-close-neo-view-next.png`) or the desktop column (`desktop-close-neo-view-next.png`). The track caption is not shown there.

In every state the lit option, the legend and the readout agree: True lit, Compressed disabled, the note shown. No console errors.

## Not seen

Earth at ticket 15's 85% (not landed: the rule disc stands in); the pull-back's first frame (the Earth stop it starts from was measured); a real phone; a screen reader; the empty-day and stored-day notices with this layout. The round "N" at the bottom left of every shot is Next.js's dev indicator, not part of the app.
