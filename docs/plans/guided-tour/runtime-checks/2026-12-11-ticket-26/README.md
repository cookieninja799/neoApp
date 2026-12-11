# Runtime check: guided-tour 26 (the next-arrival line under the light clock), 2026-12-11

Worktree `guided-tour-26`, on the Mac mini. Dev server `npx next dev -p 3049` (Turbopack), headless Chromium with SwiftShader (software WebGL), fixture days `?fixture=far` and `?fixture=close`, at 1280x800 and 390x844 (touch).

Run: `node check.mjs` (about 3.5 min), writing `output.txt` and `shots/`. `--label=x` writes `output-x.txt` and `shots-x/`. `--only=beat3-phone-far,ruler-desktop-close,reduced-phone` picks sections.

A sampler reads, on every animation frame and in one pass, the line, the clock and every NEO's own countdown label. To hold a frame at a chosen light time, the script wraps `performance.now` and `requestAnimationFrame` before the app loads. In `output.txt` a quoted line shows the NEO's id where the page showed its name: the script swaps it to compare, and checks the name against the NEO's pill separately.

## Result

119 of 119 passed (`output.txt`).

The first run was 111 of 119: the line printed the NEO's id ("fx-far-1") because a track stop's `name` was its id. Fixed by passing the name from the day's data through `NeoSpaceValue` and `toTrackInput`; `output.txt` and `shots/` are from the run after the fix.

- The line names the NEO as its pill does, and picks the nearest NEO whose countdown is not at zero, on every sampled frame, with that countdown's time; it counts down and never up.
- It is absent before the run, and gone once every NEO is reached (beat 3, the clock stays) and when the ruler's run ends. It stays while the ruler is paused mid-run.
- It is on one row, inside the viewport, and clear of the caption, Skip, Next, the clock's heading and amount, and the ruler's buttons.
- Reduced motion: no line (far day, both sizes).

## Beside prototype B (`full-proto-b-1280_01-t5.png`)

The shot is in `docs/research/2026-12-07-prototype-against-build/shots/`. Compared by eye with `shots/beat3-desktop-far-mid.png` (about 4.5 s of light time; the prototype's is 4.59 s).

- Prototype B: top-left card, a large "4.59 s", and under it in small gray "Next arrival: (2016 NV) in 13.7 s".
- Build: bottom edge, left of Skip, three right-aligned rows: "LIGHT TIME", "4.4 s · 79x light speed", "Next to be reached: (fixture far 1), in 2 min 10 s". Same size as the clock, so it reads as part of the clock; less set apart than the prototype's, and a ring line passes behind it.
- The times differ because the days differ.

## What the other shots show

- Phone beat 3 (`beat3-phone-*-mid.png`): jet caption, the clock on one row, the new line on its own row, then Skip and Next. The caption moves up 14 px to make room. Nothing overlaps.
- Phone ruler panel (`ruler-phone-*-paused.png`): the panel grows by one row (17 px) and stays clear of the NEO labels.
- Desktop close beat 3: the "LIGHT TIME" heading starts about 3 px under the "(fixture close 4)" countdown label. Not overlapping, and the block's top is where it was without the line.

## Not seen

A real GPU, a real phone, a live NASA day.
