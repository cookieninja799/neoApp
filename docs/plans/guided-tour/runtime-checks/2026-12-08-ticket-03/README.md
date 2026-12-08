# Runtime check: guided-tour 03 (free exploration), 2026-12-08

By builder gt03 on the local machine (desktop-2o35kmv, WSL), branch `guided-tour-03`, dev server
`npx next dev -p 3103` (Turbopack). Headless Chromium (Playwright) with swiftshader WebGL, which
draws this page at about 2 frames a second; every check polls for its state with a timeout
rather than sleeping a fixed time. Script: `check.mjs` (sections `desktop-far`, `desktop-close`,
`phone-far`, `phone-close`, `reduced-desktop`, `reduced-phone`).

## Runs, in order

- `output.txt`: every section, after the last code change but one. 132 passed, 1 failed: `desktop
  close` "hovering Earth shows Earth's label". On the close day "(fixture close 1)" (0.3 lunar
  distances) is drawn within 12 px of Earth's point, so the pointer names that NEO first, as the
  rule says (a marker drawn in front of Earth comes first). The check was wrong for that
  geometry and now asserts the rule; Earth is reached there by the line's Earth stop (passed).
- `output-desktop-close.txt`: that section again, with the corrected check. 43 passed, 0 failed.
- `output-desktop-far-phone-far.txt`: after the last code change (fold text wraps:
  `whitespace-normal` on the folds; the readout's "Closest today" ran past its card), with a new
  check that nothing runs past the readout's card. 62 passed, 0 failed.
  `phone-close`, `reduced-desktop` and `reduced-phone` were not run again after that CSS-only
  change; they passed in `output.txt`.

## What the shots show (each read by the builder)

- `desktop-far-2-today-at-rest.png`, `desktop-close-2-today-at-rest.png`: free exploration at rest:
  the Scene, the title card, Today's NEOs list and the dim line; no pill, no Earth label, no card.
- `desktop-far-3-neo-hovered.png`: one pill, "(fixture far 1) 105 lunar distances CLOSEST", for the
  hovered marker only.
- `desktop-far-5-neo-focused.png`: the same pill with its focus ring, reached by Tab.
- `desktop-far-5b-earth-stop-focused.png`: the line's Earth stop focused, Earth's label shown.
- `desktop-far-6-numbers-summoned-readout.png`: "Distance from Earth" open above the line: 143
  million km, 372 lunar distances, the light line, the stretch, the slider, Closest today, inside
  the card.
- `desktop-far-7-key.png`, `-8-light-run.png`, `-9-compressed.png`: the legend, the light run's
  strip with its clock, the compressed view labeled top left.
- `desktop-far-10-earth-stop.png`: the Earth stop; the distance control has given way to "Earth and
  NEO views are always in true proportion"; nothing on Earth's disc.
- `desktop-far-11-neo-view.png`: a NEO view; ticket 18's card just above the line, no overlap; the
  line without Light speed or the picker.
- `desktop-far-12-neo-panel.png`: a click on a marker opens its NEO panel.
- `phone-far-1-today-at-rest.png`: the phone at Today: the stops and More on one 44 px row; the HUD
  is 50 px tall from the bottom edge.
- `phone-far-2-neo-tapped.png`: a tap on a NEO opens its panel (as on `master`); the pill shows
  under it (checked in the DOM, not visible in the shot); `-3-tapped-elsewhere.png`: hidden again.
- `phone-far-4-more.png`, `-5-numbers-summoned.png`: More open; then the readout above the line.
  In `-5` the readout looks dimmer than on desktop: probably caught in the line's 150 ms opacity
  transition at 2 frames a second; not confirmed.
- `phone-far-5b-earth-stop.png`: the Earth stop on the phone; nothing touches Earth's disc.
- `phone-far-6-neo-view.png`: a NEO view on the phone; card and line apart.
- `reduced-desktop-ended.png`, `reduced-phone-ended.png`: reduced motion: the line there at once
  (opacity 1, no transition), no pill at rest.

## Not seen

- A real GPU (frame rate, how quick a hover feels), a real touch screen, and a real screen reader.
  The screen reader was checked from the DOM only: the line is a `nav` named "Scene controls" of
  real buttons; each marker on screen is a button in the tab order (sr-only until revealed) whose
  name carries the NEO's name and distance.
- `desktop-far-1-line-appearing.png` was taken a frame into the fade; the fade itself was read
  from computed style (0.7 s), not watched.
- The Next.js dev indicator ("N", bottom left on the phone) is a dev-only overlay, not the page.
