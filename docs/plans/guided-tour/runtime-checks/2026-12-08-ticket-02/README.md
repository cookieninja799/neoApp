# Runtime check: guided-tour 02 (beat 2's pull-back and captions), 2026-12-08

Builder gt02 (Opus), branch `guided-tour-02`, on desktop-2o35kmv (WSL). `npx next dev --webpack -p 3043`, Playwright's Chromium (headless, SwiftShader: no GPU), fixture days `?fixture=far` and `?fixture=close`, at 1280×800 and 390×844.

Run: `node check.mjs --base=http://localhost:3043`. Result: `output.txt`, **87 passed, 0 failed**. Shots: `shots/`.

## What the script checks (per size and fixture day)

- Beat 2 starts from beat 1 at the Earth stop and ends still at all of Today's NEOs (`u` 1).
- The pull-back measured from the tour's own clock: 12.02 s and 12.38 s on the desktop, 11.96 s and 11.94 s on the phone (within one frame; desktop frames here come up to 2.8 s apart).
- In every sampled frame: never two captions above 5% opacity; captions in order Earth, the Moon's orbit, the closest NEO, each once; none over Earth's disc; all inside the viewport; on the desktop each within 40 px of its thing; on the phone on the bottom edge above Skip and Next.
- The closest NEO's caption holds at the end with its exact words.
- The distance line: present all beat, counting up, never falling; on the desktop it ends just left of Skip; on the phone it sits above Skip and Next.
- The live region (a MutationObserver on `[data-testid="tour-captions-live"]`) said each caption once, in order.
- A step during the pull-back (while the Moon's caption is on screen): the caption goes on beat 3's first frame; no caption after; the camera moves on through frames, no cut.
- A step back from beat 3 (ArrowUp), at both sizes: no caption on the way back to Earth (22 frames on the phone, 1 to 2 on the desktop), then Earth, the Moon's orbit, the closest NEO again.
- Reduced motion, at both sizes: the step cuts to the final frame; three still lines, no `transition-opacity`; read once, together; the distance line at that view.
- No page errors.

## What I saw in the shots (each PNG read)

- `gt02-desktop-far-t1`: Earth's disc filling the middle; "Earth, 12,742 km across `NASA`" just right of the disc at its height; the distance line ("Distance from Earth to your view / 26,983 km · 0.07 lunar distances") at the bottom left of Skip.
- `gt02-desktop-{far,close}-moon-caption`: the Moon's ring small at the center; "The Moon's orbit: 384,400 km, 1 lunar distance `NASA` (worked from NASA's Miss distance)" just outside the ring on the right, at Earth's height. On the close day a NEO's name pill sits clear of it.
- `gt02-desktop-far-end` / `-t8` / `-t12`: all of Today's NEOs with their pills; "Closest today: (fixture far 1), 105 lunar distances `NASA`" diagonally below-right of its marker; pills keep off it. `gt02-desktop-close-t4` (the close day ends sooner): the caption above-right of the closest marker, by the Earth label.
- `gt02-phone-*`: the captions on one centered line above the distance line, above Skip and Next. The distance line says the compressed line once the picture is drawn compressed (a decision under the ticket's Comments). The first shot of the run had the heading run into the value ("…YOUR VIEWDistances compressed"); fixed (heading stacked above), and the shots here are after the fix.
- `gt02-{desktop,phone}-far-back-replay-t0.8`: back at Earth, the Earth caption showing again.
- `gt02-desktop-far-step-during-*`: beat 3 with no caption and no distance line.
- `gt02-{desktop,phone}-far-reduced-beat2`: the final frame with the three still lines stacked above Skip and Next.

Beside prototype A (`full-proto-a-1280_01-t5.png`, `_02-t15.png`): the same quadratic 12 s ease in code, so the same pace at the same track place. A's final frame has pills over each other and the Earth label (row 7, not copied); here they do not overlap the caption, Earth's label or each other in the shots read.

## What was not seen

- No real screen reader: the live region was read from the DOM (text and the order of changes), not heard.
- No real phone or GPU: SwiftShader in headless Chromium. Desktop frames came 1 to 3 s apart, so the desktop's smoothness, and the fade, were not seen as a visitor would; the phone viewport ran at 20 to 50 frames a second.
- The 4 s desktop shots are taken by wall clock and land late (frames are slow and a shot stalls them); the Moon's caption was shot separately when it showed.
- A drag during beat 2 (the Today caption does not follow a turned Scene; in the ticket's Comments).
- A resize during the beat.
- Live NASA days: fixture days only.
