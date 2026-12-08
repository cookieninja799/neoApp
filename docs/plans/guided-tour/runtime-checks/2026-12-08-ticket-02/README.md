# Runtime check: guided-tour 02 (beat 2's pull-back and captions), 2026-12-08, after fix round 2

Builder gt02 (Opus), branch `guided-tour-02`, on desktop-2o35kmv (WSL). `npx next dev --webpack -p 3048`, Playwright 1.64's Chromium (headless, SwiftShader: no GPU), fixture days `?fixture=far` and `?fixture=close`. Sizes: 1280×800 ("desktop"), 390×844 ("phone"), and 1024×768 and 800×600 for the `size` section.

Run: `node check.mjs --base=http://localhost:3048`. Result: `output.txt`, **153 passed, 0 failed**, on the final code. Shots: `shots/`.

## Two clocks

- **`main` runs on the real clock**, and an in-page sampler records every animation frame. Desktop frames are slow here (software rendering): 22 or 23 frames over the 12 s beat. Phone frames are quick: 416 to 422.
- **`moments`, `step`, `back`, `drag`, `drag-before`, `replay` and `size` run on Playwright's clock**, paused and driven forward. Each `fastForward` fires one animation frame at that time, so the camera's place and the captions are exactly those of that moment of the beat, whatever the renderer's speed. Before a caption's opacity is read or a shot is taken there is a real-time wait, because the fade is real-time CSS.
- **The end shots of `drag`, `drag-before` and `size` are taken on the real clock.** Each comes from a page of its own, set up by the same steps: on the driven clock those screenshots hung (30 s each), at the beat's end and 2 s after it.

## What a caption's place is checked against

**Measured in the page** with the Scene's camera:
- **Earth's caption:** to the disc's edge.
- **The Moon's caption:** to the nearest point of the Moon's ring.
- **The closest NEO's caption:** to its marker *where it is drawn*, that is, the NEO's object in the scene projected through the camera as it is (turned or not). It is also measured to every other NEO's drawn marker.

**Each frame is checked against one of two rules:**
- **"Beside" (strict):** `data-placement="beside"` and within 40 px of the thing. The closest NEO's caption must also be nearer its own marker than any other NEO's.
- **The rule:** beside as above, or `data-placement="bottom-edge"` and above Skip. Never over Earth's disc, never off screen.

## What `check.mjs` asserts

**main** (desktop and phone × each fixture day, real clock):

- **Beat 1 and the step:**
  - Beat 1 is at the Earth stop.
  - Next starts beat 2.
  - The beat ends still at Today's stop, waiting.
- **The pull-back, measured** from the step to the first frame with the camera at Today:
  - It takes at least 11.85 s, and at most 12.15 s plus the gap before that frame.
  - Measured: 13.57 s (gap 1.65 s) and 12.35 s (gap 0.45 s) on the desktop; 11.96 s and 11.93 s on the phone (gaps 0.02 to 0.03 s).
- **The captions:**
  - No frame has two captions above 5% opacity.
  - They show in order Earth, the Moon's orbit, the closest NEO, each once.
  - The Earth caption is the first, within the beat's first three frames.
  - The last frame's shown caption text is exactly "Closest today: (fixture far 1), 105 lunar distances" (or "(fixture close 1), 0.3 lunar distances"), followed by its NASA tag.
- **In every frame each visible caption:**
  - On the desktop: "beside" (strict). Farthest: 14.6 px on the far day, 37.4 px on the close day.
  - On the phone: `data-placement="bottom-edge"`, above Skip.
  - On screen, and never over Earth's disc.
- **The distance line on the desktop:**
  - In every frame it shows in km and lunar distances.
  - It never falls from one frame to the next, and has at least 5 distinct values.
  - In every frame it sits on the bottom edge, ending left of Skip, on Skip's row (centers within 6 px).
- **The distance line on the phone:**
  - It never says "compressed".
  - While it shows, it counts in km and is one row (20 px tall at most) above Skip and Next.
  - **It is not drawn in any frame where the picture is drawn compressed.** Compression is measured from the picture itself: a NEO drawn more than 2% from its true place.
    - Far day: 366 compressed frames, none with the line. Close day: 370 compressed frames, none with the line.
    - In frames with the line, a NEO was at most 0.98% from its true place.
- **The live region:** after the step, the polite live region gets exactly three non-empty texts, none repeated: Earth's, the Moon's orbit's and the closest NEO's.

**moments** (desktop and phone × each fixture day, driven clock):
- **Shots:**
  - at 1, 4, 8 and 12 s;
  - on the first 250 ms frame on which the Moon's caption shows (5.5 s on the far day, 6.75 s on the close day);
  - at 14 s.
- At 1 s the Earth caption is shown and fully drawn. At 12 s the closest NEO's is.
- At 14 s the camera is still at Today's stop, waiting.
- In each shot one caption at most, placed as `main`'s rule for its size says.

**step** (desktop and phone × each fixture day, driven clock):
- **The press:** Next is pressed mid-flight, on the first frame the Moon's caption shows, once it is fully drawn.
- On beat 3's first frame no caption is shown, and none later.
- **No cut:** in 50 ms frames, no frame covers more than 25% of the move to Today.

**back** (desktop and phone × each fixture day, driven clock, 100 ms frames):
- ArrowUp at beat 3 steps back to beat 2.
- No caption shows on the frames before the camera is back at Earth.
- The camera reaches the Earth stop.
- The replay shows Earth, the Moon's orbit, then the closest NEO, and ends at Today.

**drag, drag-before, replay** (desktop × each fixture day, driven clock):
- **The drag:** a 300 px mouse drag across the Scene, right of Earth, clear of every panel.
  - `drag`: at 3 s into beat 2.
  - `drag-before`: in beat 1, once it is waiting, then Next. The check first asserts that this drag turned the camera, with azimuth -1.9 rad.
  - `replay`: at 3 s into beat 2; then on to beat 3, and ArrowUp replays beat 2.
- **In every frame of the beat (or of the replay)**, each shown caption meets the rule. Results:
  - Far day: the closest NEO's caption is beside far 1's drawn marker in every frame (farthest 14 to 17 px), never nearer another NEO.
  - Close day: it is on the bottom edge, because no place beside close 1's turned marker is clear of the other NEOs' name rows.
- At the end the camera is still turned (azimuth -2.3 rad) and the closest NEO's caption is shown.
- `drag`: the Moon's caption after the drag keeps one kind of place (beside).

**size** (1024×768 and 800×600 × each fixture day, driven clock, unturned, 250 ms frames):
- In every frame each shown caption meets the rule. The closest NEO's caption, beside: farthest 26 px on the far day, 37.6 px on the close day.
- **The Moon's caption keeps one kind of place while it shows:** the bottom edge, at both sizes on both days.
- The closest NEO's caption keeps one kind of place while it shows (beside).

**reduced** (desktop and phone, far day):
- The step cuts to Today's stop, and the three still lines are shown, with no frame below full opacity.
- **The distance line:**
  - On the desktop it is the same in every frame.
  - On the phone there is none, because the picture is compressed there.
- The still lines are read once, together, and sit above Skip and Next.

**page:** no page errors.

## Unit tests that hold what the browser cannot sweep

`src/lib/scene/tourCaptions.test.ts`, 68 tests:
- **Eleven window sizes, from 640×360 to 1920×1080, both days:**
  - No caption covers Earth's disc.
  - Every caption is above Skip and Next.
  - The Moon's and the closest NEO's captions keep one kind of place while they show.
  - Earth's caption only ever moves toward beside its disc.
- **The closest NEO's caption with the camera turned (before the beat, during it, and a replay after a turn):** within 40 px of the marker as drawn, or on the bottom edge.
- **With no camera view,** on the bottom edge, centered.

## What I saw in the shots (each PNG read)

- `gt02-desktop-far-drag-before-end`:
  - The Scene is turned.
  - "Closest today: (fixture far 1), 105 lunar distances" sits just right of and below (fixture far 1)'s marker, beside its CLOSEST pill.
  - (fixture far 2) is across the Moon's ring, with its own pill.
- `gt02-desktop-close-drag-before-end`:
  - The Scene is turned.
  - The closest NEO's caption is on the bottom edge, above Skip and Next.
  - (fixture close 2) has its own name pill.
- `gt02-1024x768-close-end`:
  - The closest NEO's caption sits up and left of (fixture close 1)'s marker.
  - **(fixture close 2) is folded into close 1's pill as "+1 nearby".** The caption is not on close 1's row, so I take this for the label layer's own grouping of two markers this close at this size. The check did not test that.

## What was not seen

- **No real screen reader.** The live region was read from the DOM: its texts and their order, not heard.
- **No real phone or GPU.** SwiftShader in headless Chromium.
  - On the real clock, desktop frames came up to 1.65 s apart near the end, so the fade and the smoothness were not seen as a visitor would.
  - The driven clock shows each moment's picture, not the motion between moments.
- **Missing shots:**
  - No shot after the mid-flight step on the desktop: in beat 3 the screenshot hung on the driven clock (8 s limit), as `output.txt` says.
  - No shot of the replay after a drag.
- **Not seen in a browser:**
  - a resize during the beat;
  - a turn by touch, the wheel or the keyboard;
  - a drag in the NEO view.
- **No live NASA days:** fixture days only.
