# Runtime check: guided-tour 02 (beat 2's pull-back and captions), 2026-12-08, after fix round 1

Builder gt02 (Opus), branch `guided-tour-02`, on desktop-2o35kmv (WSL). `npx next dev --webpack -p 3043`, Playwright 1.64's Chromium (headless, SwiftShader: no GPU), fixture days `?fixture=far` and `?fixture=close`, at 1280×800 ("desktop") and 390×844 ("phone").

Run: `node check.mjs --base=http://localhost:3043`. Result: `output.txt`, **119 passed, 0 failed**, on the final code. Shots: `shots/`.

## Two clocks

- **`main` runs on the real clock**, and an in-page sampler records every animation frame. Desktop frames here are slow (software rendering): 23 to 26 frames over the 12 s beat. Phone frames are quick: 417 to 446.
- **`moments`, `step`, `back` and `drag` run on Playwright's clock, paused and driven forward.** Each `fastForward` fires one animation frame at that time, so the camera's place and the captions are exactly those of that moment of the beat, whatever the renderer's speed. A real-time wait follows before reading a caption's opacity or taking a shot (the fade is real-time CSS).

## What `check.mjs` asserts

**main** (each size × each fixture day):

- Beat 1 is at the Earth stop; Next starts beat 2; the beat ends still at Today's stop, waiting.
- **The pull-back measured:** from the step to the first frame with the camera at Today, it is at least 11.85 s, and at most 12.15 s plus the gap before that frame (the arrival is known only to that gap). Measured: 12.45 s (gap 0.77 s) and 12.19 s (gap 0.46 s) on the desktop; 11.93 s and 11.94 s on the phone (gaps 0.02 to 0.03 s).
- No frame has two captions above 5% opacity.
- The captions show in order Earth, the Moon's orbit, the closest NEO, each once. The Earth caption is the first, within the beat's first three frames.
- **The last frame's shown caption text is exactly:** "Closest today: (fixture far 1), 105 lunar distances" (or "(fixture close 1), 0.3 lunar distances") followed by its NASA tag.
- **In every frame each visible caption:**
  - is on screen and never over Earth's disc, tested as the projected circle;
  - on the desktop, has `data-placement="beside"` and is within 40 px of its thing, measured in the page with the camera: Earth's disc edge, the nearest point of the Moon's ring, the closest NEO's center. Farthest: 14.7 px on the far day, 31.8 px on the close day;
  - on the phone, has `data-placement="bottom-edge"` and sits above Skip.
- **The distance line on the desktop:**
  - It shows in km and lunar distances in every frame.
  - It never falls from one frame to the next, and has at least 5 distinct values.
  - It sits on the bottom edge, ending left of Skip, on Skip's row.
- **The distance line on the phone:**
  - It never says "compressed".
  - While it shows it counts in km and is one row (14 px tall) above Skip and Next. It is not drawn while the picture is compressed (from about the second second).
- The polite live region's text changes three times, each caption once.

**moments** (each size × each fixture day, driven clock):
- **Shots:**
  - at 1, 4, 8 and 12 s;
  - on the first 250 ms frame on which the Moon's caption shows (5.5 s on the far day, 6.75 s on the close day);
  - at 14 s.
- At 1 s the Earth caption is shown and fully drawn. At 12 s the closest NEO's is.
- At 14 s the camera is still at Today's stop, waiting.
- In each shot one caption at most, placed by the same rules as in `main`.

**step** (each size × each fixture day, driven clock):
- **The press:** Next is pressed mid-flight on the first frame the Moon's caption shows, after the caption is fully drawn (opacity 1). This is before the beat's end: u 0.426 / 0.623 on the desktop, 0.472 / 0.664 on the phone.
- On beat 3's first frame no caption is shown, and none later.
- **No cut:** in 50 ms frames, no frame covers more than 25% of the move to Today. A cut would cover 100% in one frame. Largest: 4.3 to 7.2%.

**back** (each size × each fixture day, driven clock, 100 ms frames):
- ArrowUp at beat 3 steps back to beat 2.
- No caption shows on the frames before the camera is back at Earth (6 frames each).
- The camera reaches the Earth stop.
- The replay shows Earth, the Moon's orbit, then the closest NEO, and ends at Today.

**drag** (desktop × each fixture day, driven clock):
- **The drag:** a 300 px mouse drag across the Scene at 3 s.
- At the end the closest NEO's caption is shown with `data-placement="bottom-edge"`, above Skip and Next, clear of the disc.
- The Moon's caption on every frame after the drag is `beside` and within 40 px of the ring (farthest 14.8 / 14 px).

**reduced** (each size, far day):
- The step cuts to Today's stop, and the three still lines are shown, with no frame below full opacity.
- **The distance line:** on the desktop it is the same in every frame ("143 million km · 372 lunar distances"). On the phone there is none, because the picture is compressed there.
- The still lines are read once, together, and sit above Skip and Next.

**page:** no page errors.

## What I saw in the shots (each PNG read)

- `gt02-desktop-close-end`: "Closest today: (fixture close 1), 0.3 lunar distances `NASA`" up and left of its marker, above its CLOSEST pill. (fixture close 2) has its own name pill to its right, not folded into "+1 nearby" as in the review.
- `gt02-desktop-close-moon-caption`: fully drawn, just inside the Moon's ring on the right, at Earth's height.
- `gt02-desktop-far-after-drag-end`: the Scene turned; the closest NEO's caption on the bottom edge above Skip and Next.
- `gt02-phone-far-t1`: the Earth caption above one row, "Distance from Earth to your view 47,051 km · 0.12 lunar distances", above Skip and Next.
- `gt02-phone-far-t8`: the Moon's caption only; no distance line (the "Distances compressed" label at the top says it).

## What was not seen

- **No real screen reader.** The live region was read from the DOM: its text and the order of its changes, not heard.
- **No real phone or GPU.** SwiftShader in headless Chromium.
  - On the real clock, desktop frames came 0.4 to 0.8 s apart near the end, so the fade and the smoothness were not seen as a visitor would.
  - The driven clock shows each moment's picture, not the motion between moments.
- **No shot after the mid-flight step on the desktop.** In beat 3 on the driven clock the desktop screenshot hung (8 s limit), and `output.txt` says so. The phone's `-after-step` shots were taken.
- **Not seen in a browser:** a resize during the beat, and window sizes between phone and 1280×800. The caption placement at eleven sizes from 640×360 to 1920×1080 is unit-tested (`tourCaptions.test.ts`).
- **No touch drag on a phone.** The phone's captions are on the bottom edge already.
- **No live NASA days:** fixture days only.
