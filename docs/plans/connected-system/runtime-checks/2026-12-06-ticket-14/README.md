# Runtime check: ticket 14, names in the Scene

`rc.mjs` drives headless Chromium (software GL, swiftshader) against a local dev server (`RC_BASE`, default `http://localhost:3114/`). It was run from `~/rc-cs14` with ticket 13's `playwright-core` (`node rc.mjs shots|reduced|tab`); screenshots are in `shots/`.

## Sizes and days

- 1280 by 800 (`desktop-*`) and 390 by 844 at 2x, touch (`phone-*`).
- The far fixture day (`?fixture=far`), the close-pass fixture day (`?fixture=close`) and the real day. The real day was the stored fallback day: the worktree had no `NASA_API_KEY`.

## What was checked

`labels()` in `rc.mjs` lists every shown NEO label, 06's light-time lines, 06's ring captions, Earth's label and the Moon's, and reports any two that overlap (a NEO's name and its own light-time line count as one stack) and any outside the viewport.

- `shots`: per day and size, `1-opening` (no NEO label), `2-mid-pullback` (the nearer labels only), `3-today` (every NEO named or counted in "+N nearby", the Potentially hazardous one gold), `4-label-tap` (a tap or click on a label opens that NEO's panel), `5-moon-stop` (Earth's and the Moon's labels; the 1 lunar distance ring caption gives way to the Moon's), `6-neo-view` (no Scene label in a NEO view).
- `reduced`: `*-reduced-today` with reduced motion: the page opens on Today with the labels and 06's light times stacked under them; label positions compared 2 s apart.
- `tab`: the Tab order and each label's accessible name on the close-pass day, and Enter on a focused label (`desktop-close-enter-on-label.png`).

The desktop `close` and `real` shots were taken again in the first fix round (after the ring captions were added to the overlap check); the others are from the build.

## Results

- Desktop, all three days: no label in the opening frame; labels appear as the pull-back passes them; at Today no overlaps and nothing outside the viewport; a click on a label opens its panel; the NEO view shows no Scene label; at the Moon stop the Moon's label is clear and the 1 lunar distance ring caption is faded.
- Reduced motion: opens on Today with labels shown. Only the Moon's label moves, because the Moon keeps orbiting under reduced motion (`MoonOrbitRing.tsx`, ticket 15's).
- Tab order: the shown labels come first, nearest first, then the list button and the HUD. Hidden labels are not focusable. Enter opens the panel.

## Not seen

- **Phone at Today with motion on shows no NEO label.** The compressed framing puts every NEO and the Moon behind the ruler, readout and legend panels; labels keep off the page's panels, so none shows, and a tap on a label could not be checked on the phone. The phone HUD's room is tickets 16 and 18's (stay, fold or drop; the card budget). With reduced motion (no ruler panel) the phone shows 3 or 4 labels.
- **A NEO neither named nor counted** on the close-pass day at Today (desktop, fix-round run, `desktop-close-3-today.png`): 2 of 4 named, "+0". The Potentially hazardous NEO's label found no free place and no nearby label could grow to carry "+1". On the build's run (a different Moon position) the same frame had 3 named and "+1 nearby". Open, not fixed in this round.
- **06's ring captions at the real day's opening frame** overlap each other (10 and 100 lunar distances) and run past the viewport edge; at its Moon stop the 100 lunar distance caption is partly off screen. That is 06's caption placement, unchanged here.
- A ruler run (06's light-time lines lighting while the pulse moves) was not driven; the stacks were seen under reduced motion only.
