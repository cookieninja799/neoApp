# Runtime check: guided-tour 03 (free exploration), 2026-12-08, fix round 1

By builder gt03 on the local machine (desktop-2o35kmv, WSL), branch `guided-tour-03`, dev server
`npx next dev -p 3103` (Turbopack). Headless Chromium (Playwright) with swiftshader WebGL, which
draws this page at about 2 frames a second; every check polls for its state with a timeout
rather than sleeping a fixed time. Script: `check.mjs`. Sections: `desktop-far`, `desktop-close`
(1280 by 800), `phone-far`, `phone-close` (390 by 844, touch), `width-800-far`,
`width-800-close` (800 by 800), `width-1024-far`, `width-1024-close` (1024 by 768),
`reduced-desktop`, `reduced-phone`.

Added in fix round 1 (the reviews of `52be46b`): the line's text checked word by word (a Range
over each text node, not the outer boxes) for overlaps and for running off either edge; every
control inside the screen; every `aria-controls` naming an element in the page; the contrast of
every word at rest (computed color on the Scene's `#050814`, at least 4.5:1); widths 800 and
1024 on both days; on the phone, taps off the Scene (the title card, a stop, More, the panel's
close button) hiding what was revealed; focus after Skip landing on something drawn; Light speed
from inside More moving focus into its strip; Esc returning focus; a click on the Earth stop not
revealing Earth; More's one tap showing the numbers; the compressed view's shot counted for NEO
markers in frame. The opacity-based "dim at rest" check is replaced by `data-lit` and the
computed color.

## Runs, in order, all on the final code

- `output.txt`: every section. 323 passed, 1 failed: `desktop far` "the compressed view's shot
  has NEO markers on screen" (0). The check pressed Compressed right after the light run, which
  starts at Earth and carries the camera out with the light (`rulerController.ts`); the camera
  was at u 0.411, between Earth and the Moon's orbit, where no NEO is in frame in any view. The
  check now returns to Today first (logged: camera position and every NEO's projection).
- `output-desktop-far-desktop-close.txt`: both desktop sections again with that check
  corrected, no code change between. 120 passed, 0 failed. The far day's compressed view has
  three NEOs in frame (the fourth projects below the frame: the compressed fit's framing).

## What the shots show (each read by the builder)

- `desktop-*-2-today-at-rest.png`: the full line at 1280 px, quiet (`#7a889e`, 5.56:1), no pill,
  no Earth label, no card.
- `phone-close-1-today-at-rest.png`: the compact line: the four stops share the row, "All of
  today's NEOs" wraps onto three short lines rather than running into More; every button 44 px.
- `phone-*-4-more-numbers-one-tap.png`: More, one tap: the readout (the compressed view named,
  the slider, Closest today) and the legend's four lines first, then Light speed, Distances, View
  from a NEO, Start the tour again; `-5-more-controls.png` scrolled to its end.
- `phone-*-5a-light-strip.png`: Light speed from inside More: More closed, the strip above the
  line, focus on its Play button.
- `w800-*-2-more.png`: at 800 px the line is compact; More inside the screen, the same order.
- `w1024-far-*.png`: at 1024 px the far day's line fits in full; `w1024-close-*`: the close
  day's (four stops) does not, so it is compact.
- `desktop-far-9-compressed.png`, `desktop-close-9-compressed.png`: the compressed view at
  Today, labeled top left, NEOs in frame.
- The rest as named: hover, focus, the folds, the light run, the Earth stop (nothing on Earth's
  disc), a NEO view, a NEO's panel, reduced motion.

## Not seen

- A real GPU (frame rate, how quick a hover feels), a real touch screen, and a real screen
  reader (the line was checked from the DOM: a `nav` named "Scene controls" of real buttons).
- On the phone, with a NEO's panel open, its backdrop lies over the title card: the tap there
  landed on `neo-panel-backdrop` (recorded), and the pill hid.
- The Next.js dev indicator is a dev-only overlay, not the page.
