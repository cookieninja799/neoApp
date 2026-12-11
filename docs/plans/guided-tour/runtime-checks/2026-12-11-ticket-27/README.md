# Runtime check: guided-tour 27 (the line across the opening Earth), 2026-12-11

By builder gt27 on the Mac mini (ai-server), branch `guided-tour-27`, dev server
`npx next dev -p 3048`. Playwright's Chromium, headless, each case twice:

- GPU: `--use-gl=angle --use-angle=metal --enable-gpu --ignore-gpu-blocklist`. Renderer string:
  `ANGLE (Apple, ANGLE Metal Renderer: Apple M5 Pro, Unspecified Version)`.
- Software: `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`.

## The cause

**The light ruler's rings at 10 and 100 lunar distances** (`ruler-ring-10`, `ruler-ring-100`, in
`src/components/Scene/RulerLayer.tsx`), drawn at a fixed 0.28 opacity at every camera distance.
The opening camera is 3.0 Earth radii out (6.5 on the phone) and nearly level with them; the rings
are 603 and 6034 Earth radii, so their far sides project to one straight line at Earth's top edge.
The Moon's ring, the first suspect, was already hidden there (opacity 0).

Found by hiding layers one at a time in the browser: with either ruler ring hidden the line stays,
with both hidden it is gone. It is not a software-rendering artifact: the GPU draws it too.

## The fix

The two rings take the Moon ring's fade (`rulerRingOpacity` in `src/lib/scene/ringFade.ts`):
hidden within 12 Earth radii, full 0.28 from 36, measured against the Moon ring's drawn scale.
Their labels are hidden while the rings are.

## Runs

- `output-before.txt`, `shots-before/`: the code before the fix. **19 passed, 18 failed.**
  At beat 1 the most lit row outside Earth's disc is up to 100% lit.
- `output.txt`, `shots/`: with the fix. **37 passed, 0 failed.**
- `output-final.txt`: after the rebase onto `origin/master`. **37 passed, 0 failed** (shots not kept).

The line is read from the pixels: with the HUD hidden, no screen row may be more than half lit
outside Earth's disc. On the phone's close day the row test passed before the fix too (the rings
were drawn but no line showed in the frame); there the "none of the three rings is drawn" check is
the one that failed.

Also checked on the GPU: at beat 3 (light) the 10 and 100 rings are still drawn at 0.28, and at the
Earth stop in free exploration there is no line and no label for a hidden ring.

Shots kept: beat 1 for every case; the light beat and the Earth stop for a few.

## Not seen

A physical screen and phone; the GPU runs are headless.
