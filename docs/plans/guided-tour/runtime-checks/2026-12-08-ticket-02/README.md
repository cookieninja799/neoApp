# Runtime check: guided-tour 02 (beat 2's pull-back and captions), 2026-12-08, after fix round 3

Builder gt02 (Opus), branch `guided-tour-02`, on desktop-2o35kmv (WSL). `npx next dev --webpack -p 3048`, Playwright 1.64's Chromium (headless, SwiftShader: no GPU), fixture days `?fixture=far` and `?fixture=close`. Sizes: 1280×800 ("desktop"), 390×844 ("phone"); 1024×768 and 800×600 (`size`); 700×500, and 820×1180, 1180×820 and 1024×768 with touch, plus 1280×800 as the control (`compressed`); 700×500, 667×375 and 640×360 (`earth`).

Run: `node check.mjs --base=http://localhost:3048`, twice back to back on the final code:
- **Run 1, no load:** **212 passed, 0 failed** (1,440 s), `output-run1.txt` (its shots were not kept).
- **Run 2, with four `yes > /dev/null` alongside** (load average about 10 on this machine): `output.txt`, **212 passed, 0 failed** (1,627 s). Shots: `shots/`.

An earlier run under the CPU hog failed one check (two captions on screen at once, below); that was fixed and both runs were done again.

**Beat 1 waits for the script.** Beat 1 steps on by itself 5 s after it starts waiting unless the visitor does something. As soon as `window.__tour` is there, each page gets a pointerdown, as from a visitor, which disarms that. If the page is already past beat 1 by then, the section fails with "the page opened past beat 1".

## Two clocks

- **`main` runs on the real clock**, and an in-page sampler records every animation frame. Desktop frames are slow here (software rendering): 23 to 25 frames over the 12 s beat in run 2. Phone frames are quick: 461 to 465.
- **`moments`, `step`, `back`, `drag`, `drag-before`, `replay`, `size`, `compressed`, `long-frame` and `earth` run on Playwright's clock**, paused and driven forward. Each `fastForward` fires one animation frame at that time, so the camera's place and the captions are exactly those of that moment of the beat, whatever the renderer's speed. Before a caption's opacity is read or a shot is taken there is a real-time wait, because the fade is real-time CSS.
- **The end shots of `drag`, `drag-before`, `size` and `compressed` are taken on the real clock.** Each comes from a page of its own, set up by the same steps: on the driven clock those screenshots hung (30 s each), at the beat's end and 2 s after it.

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
  - Measured in run 2: 11.99 s (gap 0.41 s) and 12.97 s (gap 1.04 s) on the desktop; 11.94 s and 11.93 s on the phone (gaps 0.02 to 0.03 s).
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
- **The live region:** after the step, the polite live region gets exactly three non-empty texts, none repeated. In order they begin "Earth, 12,742 km across", "The Moon's orbit: 384,400 km, 1 lunar distance" and the closest NEO's line above. Their source tags are not compared.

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
- **The Moon's caption is beside the ring for its whole showing** (the check asserts "beside", one kind), at both sizes on both days. In no frame does it overlap a NEO's name pill on screen.
- The closest NEO's caption keeps one kind of place while it shows (beside).

**compressed** (700×500; 820×1180, 1180×820 and 1024×768 with touch; 1280×800 without, as the control × each fixture day, driven clock, 250 ms frames):
- Without the Distances setting touched, the Scene draws compressed below 768 px wide and on touch. The check reports the setting and how many frames are drawn compressed: at the four compressed sizes the setting is 0.28 and 42 of 48 frames are compressed; in the control the setting is 0 and none are.
- In every frame each shown caption meets the rule, measured against the thing **as drawn**. The closest NEO's caption is measured to its NEO's drawn marker, so `data-placement="beside"` must be true on screen.
- The Moon's and the closest NEO's captions keep one kind of place while they show.
- Found: wherever the picture is compressed, both are on the bottom edge (the closest NEO's caption 158 to 518 px from its drawn marker, saying `bottom-edge`). In the control, both are beside.

**long-frame** (1024×768 and 800×600, far day, driven clock):
- Once the closest NEO's caption shows, one 2.5 s frame, then two 250 ms frames, with no input.
- After that the caption is placed as the rule says, and not over its own marker (beside, 25.6 px from its marker at 1024×768 and 25.1 px at 800×600).
- (fixture far 1)'s name pill is on screen.

**earth** (700×500, 667×375 and 640×360 × each fixture day, driven clock, 50 ms frames until the Moon's caption shows):
- Once the Earth caption is first shown, it moves at most once and is never hidden again.
- In every frame it is beside the disc (within 40 px) or on the bottom edge, never over the disc.
- Found: at all three sizes on both days, hidden, then the bottom edge, and it stays there (the picture is compressed there).

**reduced** (desktop and phone, far day):
- The step cuts to Today's stop, and the three still lines are shown, with no frame below full opacity.
- **The distance line:**
  - On the desktop it is the same in every frame.
  - On the phone there is none, because the picture is compressed there.
- The still lines are read once, together, and sit above Skip and Next.

**page:**
- No page errors.
- No console warning or error naming `getServerSnapshot` on any page load. This is on the dev server, where React prints that warning.

## Where "within 40 px" holds

"Beside" means within 40 px of the thing as drawn. The browser checks it in every frame at 1280×800, 1024×768 and 800×600, and in the drag and replay sections. The unit tests check it at the eleven sizes below.

Below 768 px wide and on touch, where the picture is drawn compressed, no caption claims "beside". The Moon's and the closest NEO's captions are on the bottom edge there. The Earth caption is too, from the moment the picture compresses. The CLOSEST pill still marks the NEO.

## Unit tests that hold what the browser cannot sweep

`src/lib/scene/tourCaptions.test.ts`, 75 tests:
- **Eleven window sizes, from 640×360 to 1920×1080, both days,** with the Distances setting as the Scene sets it by default (compressed below 768 px wide):
  - No caption covers Earth's disc.
  - Every caption is above Skip and Next.
  - The Moon's and the closest NEO's captions keep one kind of place while they show.
  - Where the Moon's is beside, it is within 40 px of the ring and out of every NEO's name row. At 1024×768 and 800×600 it is beside, on both days.
  - The Earth caption, after an optional hidden start, has at most two places and is never hidden again. On windows below 800×600 it first shows within 4 s (it waits until it can stay shown).
- **Compressed** (700×500; 820×1180, 1180×820 and 1024×768 as touch), both days: no caption is beside where the picture is compressed. The closest NEO's caption is only on the bottom edge, and the Moon's keeps one kind.
- **The closest NEO's caption with the camera turned** (before the beat, during it, and a replay after a turn):
  - On the far day it is beside, within 40 px of the marker as drawn, with no other outcome allowed.
  - The replay's places differ from a first play's by more than 40 px.
  - The projection is pinned against three.js's own.
- **With no camera view,** it is on the bottom edge, centered.

`src/components/Scene/sceneCameraView.test.ts` (4) and `pullbackCaptionLayout.test.ts` (7):
- the reader's azimuth from known camera places;
- the layout places from the view it read, and reads it on the frame after the track's move is published;
- it re-reads after a resize;
- nothing on the first page imports three.js or react-three-fiber.

Five mutations each fail at least one test: reader always null, x and z swapped, view ignored, azimuth sign flipped, every turned view to the bottom edge.

`src/components/Scene/TourCaptions.test.tsx`: a hidden caption gets `transition-none` while another shows.

## Two captions at once, under load (found and fixed in this round)

The first run under the CPU hog failed "never two captions on screen at once". At u 0.949 on the desktop's far day, the Moon's caption was fading out (opacity 0.67) while the closest NEO's came in (0.19).

The cause: a fade already running toward 0 keeps running when its transition class is dropped. `transition-property` falls back to `all` and the fade's end value has not changed, so the browser leaves it running. A Chromium probe read 0.66 with the class dropped, and 0 with `transition-property: none`.

A caption that is hidden while another shows now gets `transition-none`.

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
  - The closest NEO's caption sits just above and left of (fixture close 1)'s pill, which carries CLOSEST.
  - (fixture close 2) has its own pill this time (round 2's shot folded it into close 1's as "+1 nearby"; the label layer groups by what is drawn, so I take it as that layer's call).
- `gt02-compressed-700x500-far-end`:
  - "Distances compressed DRAWN" is under the title card.
  - "Closest today: (fixture far 1), 105 lunar distances" is on the bottom edge, just above Skip and Next.
  - (fixture far 1)'s pill, with CLOSEST, is at the right edge on the ring.
- `gt02-compressed-1024x768-touch-close-end`:
  - Compressed as above.
  - The closest NEO's caption is on the bottom edge above Skip and Next.
  - (fixture close 1)'s pill, with CLOSEST, is right of Earth, with (fixture close 2)'s just above it.

The Moon's caption at 1024×768 and 800×600 was measured in every frame but not shot: the end shots are at Today's stop.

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
