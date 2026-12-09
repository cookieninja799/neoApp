# Guided tour 01: runtime checks (2026-12-09, builder `gt01-fable`)

Everything here was made from nothing on 2026-12-09. The earlier builder's script, output, README and PNGs were deleted.

## How it was run

- App: `npx next dev --webpack -p 3041` on this branch. Browser: Playwright's headless Chromium, which draws with SwiftShader (software).
- `node check.mjs` runs every section and writes `output.txt` and `shots/`. `node check.mjs <section>` runs some of them and writes `output-partial.txt`.
- `output.txt` is one full run: 199 checks pass, none fail. It ran on the source of commit `f6abcf7`. Later commits change only this folder and the ticket.
- Inputs are real ones: mouse wheel, keys, clicks, and touch through the browser's own touch input. State is read from `window.__scene` (camera distance from Earth, orbit target, where each NEO is drawn).
- "layout" in `output.txt` is the drawn distance from Earth of the farthest NEO, in scene units. On the far day it is 7468.377 in true proportion and 6.308 (phone) or 9.236 (desktop beat 3) compressed.
- A shot marked `still 1 s: true` was taken after the camera had not moved for 1 second.

## Limits of this machine

- At 1280 by 800 the browser draws about 2 to 3 frames a second. A 1.4 s move shows as 2 to 4 distinct camera values. So on desktop the checks can tell "moved through values in between" from "one cut", and no more. `output.txt` line 184 says so for the flick.
- At 390 by 844 it draws about 10 frames a second. The checks that need a move seen in steps (Skip, step back, the flick's flight) are judged there.
- No real phone, no real trackpad, no screen reader was used.

## What each section shows

Line numbers are lines of `output.txt`.

### `beats`: the five beats, both fixture days, both sizes (lines 1 to 84)

- Beat 1's card against Earth's disc, measured. Desktop: Earth's disc centre (640, 400), radius 320 px; card right edge at 280; gap 40 px (lines 4, 45). Phone: disc centre (195, 422), radius 156 px; the intro card ends at y 220 and the list card starts at y 605; gaps 27 px and 46 px (lines 25, 65).
- No row cut: each row's text, height and whether its NASA tag is inside the row are printed (lines 5 to 10, 26 to 31, 46 to 51, 66 to 71). On the phone the fourth row is below the list's edge, whole, reached by scrolling (line 29: not in view, not sliced).
- Busy day on the phone: 10 rows and "and 2 more" (line 84).
- Beats 2, 3, 4 reach `waiting`; beat 5 plays and ends by itself; the end is at "All of today's NEOs" with the orbit target on Earth (lines 11 to 20 and the same for the other three).
- A scroll after the end moves the camera along the Track: 22443.182 to 2032.126 (line 21). Not compared with `master`.

Frames I looked at:

- `shots/desktop-far-beat1.png`: Earth fills the middle of the frame. The card is at the left, clear of the disc. Four rows, each with name, "105 lunar distances · 120–270 meters (estimated)" and a NASA tag, wrapped onto two lines, none cut. The Potentially hazardous note and "More about NEOs" are under them. Skip and Next are at the bottom centre. A thin horizontal line crosses the frame behind the card at about a third of the way down.
- `shots/phone-far-beat1.png`: the intro card is above Earth, the list card under it with three whole rows and "Scroll for more ↓", Skip and Next on the bottom edge. Each row's size and NASA tag are whole on one line.
- `shots/phone-busy-beat1.png`: the same layout with "12 NEOs" in the title card and three rows of the busy day. A thin line crosses the top left of Earth's disc.

The other beat shots were taken and their state lines are in `output.txt`. I did not look at each of them, so I do not describe them.

### `matrix`: every input at every beat (lines 85 to 177)

- Desktop, far day: 14 inputs at each of 5 beats, 70 rows. Each row is `beat | input | landed <beat>` with the beat expected.
- Phone, far day: swipe up, swipe down, Next and Skip at each of 5 beats, 20 rows.
- Forward inputs (wheel forward, swipe up, Next, ArrowDown, ArrowRight, Space, Page Down) land one beat on. Back inputs (wheel back, swipe down, ArrowUp, ArrowLeft, Page Up) land one beat back, and do nothing at beat 1. Esc and Skip land on `ended`.
- At beat 5 a forward input lands on `ended`. Beat 5 also ends by itself after 1.4 s, so those rows cannot tell the input from the wait. The back inputs at beat 5 (landed on beat 4) can.

### `flick` (lines 178 to 191)

- One trackpad-like flick from beat 3 (a burst of wheel events sent without waiting between them) is one step: it lands on beat 4 and stays there, the camera at the NEO (line 183).
- Whether the flick's tail cuts beat 4's flight short is judged on the 390 by 844 page with wheel events: by the flick the largest change between two samples is 39% of the range with 7 distinct values; by Next it is 39% with 8 (line 190). On desktop it could not be judged (line 184).
- A reload mid-tour starts at beat 1 (line 186). A pinch during beat 2 neither steps nor zooms (line 191).

### `auto` (lines 192 to 197)

- With no input the tour stepped to beat 2 at 6.1 s after beat 1 was on the page, once (lines 193, 195). The check accepts 3.5 to 8 s; the page's own clock starts later than the script's.
- After a click at 2 s, no step 8 s later (line 197).

### `reduced`: reduced motion, once per size (lines 198 to 220)

- No step by itself in 9 s. Each Next is a cut: the camera and layout are the same 0.4 s and 0.8 s after it. Beat 5 has nothing to play, so Next at beat 4 is the end at once. Skip is a cut to the end.
- Desktop beat 2's still frame names Earth: "Earth (smaller than a pixel from here)" (line 203).
- Phone beat 2's still frame does not name Earth. Earth is a disc of radius 31 px with no label (line 214). This is reported, not checked: whether the phone's frame should name Earth is a question for the user.

### `edges` (lines 221 to 230)

- No WebGL (forced: `getContext` returns null): the fallback shows with beat 1's words (line 222).
- Zero-NEO day (`?fixture=empty`): the beats are intro, pullback, light, handover, then ended. No beat 4 (line 225).
- Stored day (`?fixture=stored`): opens on beat 1 (line 229). The page says "Showing 2026-12-09: NASA's feed is not available right now." (line 230).

### `panel` (lines 231 to 234)

- A NEO clicked during beat 2 opens its panel and the beat is `held`; closing it resumes (lines 232, 234).

### `view`: "View from here" and a double tap during beats 1 to 3 (lines 235 to 259)

- Far day, desktop, beats 1, 2 and 3: the tour ends, the NEO view stays on screen, the camera is 0 from the NEO and does not move in the next 3 s, and the orbit target stays at the NEO, not Earth. In no sample after the press was the NEO view gone (lines 239, 244, 251).
- At beat 1 on the far day no marker is on screen, so the panel is opened from "Today's NEOs list" (lines 236 to 238). At beats 2, 3 and 4 two Tabs reach a marker, the focused marker shows its pill with an outline, and Enter opens the panel (lines 242, 243, 248, 250, 254, 257).
- Phone, beat 2, a double tap on a marker: the tour ends and the camera stays at a NEO (line 258). The tap was aimed at where `fx-far-3` is drawn and the view opened is `fx-far-4`'s. The two markers are close together there. The check passes on "a view was opened and kept", not on which NEO.

Frame I looked at:

- `shots/desktop-far-beat2-view-from-here-kept.png`: the rock in the upper middle, the NEO view's own panel under it ("From here Earth is 40 million km away (105 lunar distances) …", Previous NEO, Next NEO, Back to Earth), the distance readout "40.2 million km" and "Beside (fixture far 1)", the Distances control on True, and "Start the tour again" at bottom right. No Skip or Next.

### `skip`: no cut through a Skip (lines 260 to 295)

- Desktop, far day, Skip from beat 3: the layout goes 9.236 to 7468.377 through 4 distinct values; the largest change between two samples is 35% of the range (lines 264, 265). The Distances control first appears 2600 ms after Skip (line 266). At 2 to 3 frames a second this shows values in between, not a smooth ease.
- Phone, far day, Skip from beat 1: 26 distinct layout values, largest change in one 100 ms sample 11% of the range; the camera 10% (lines 270, 271). The control appears at 1206 ms (line 272).
- Phone, Skip from beat 4: largest change in one sample 15% for the layout and 15% for the camera; in no sample is the camera back near Earth with Earth off screen (lines 278 to 280).
- Phone, step back from beat 4 to 3: the layout first moves 1799 ms after the swipe (line 288). Phone, Skip during beat 5: 1609 ms after Next (line 295).

Frame I looked at:

- `shots/phone-far-skip-from-beat4-400ms.png` (0.4 s after Skip, in motion): the camera is still far out. The frame shows stars, the pill "(fixture far 1) 105 LD CLOSEST" and a small mark under it in the middle, and the ended controls. The bar at the bottom already reads "Distances compressed" while the layout is still in true proportion (the layout waits for the leave move).

### `list`: beat 1's list, tap sizes, keyboard, live region (lines 296 to 309)

- Phone, busy day: a finger dragged up the list scrolls it (0 to 99) and the tour stays on beat 1 (line 297).
- Phone: Skip is 60 by 44 px, Next 184 by 44 px, bottom edge at y 832 of 844 (line 299).
- Desktop, busy day: the wheel over the list scrolls it; the wheel over the top of the card scrolls the list; ArrowDown with the list focused scrolls it, and at the list's end steps the tour (lines 301 to 306).
- Tab order: "Today's NEOs list", Skip, Next, the list, "More about NEOs", then a marker. Nine Tabs never step the tour, and Tab cancels the step by itself (lines 307, 308).
- Beat 1's words are in one `role="status"` `aria-live="polite"` region and the names are one list of 4 items (line 309). This reads the markup. No screen reader was run.

## The phone's blank screen on Skip from beat 4: the cause

Seen by breaking the code (`broken/pass-C.txt`, line 19, and `broken/shots-pass-C/phone-far-skip-from-beat4-400ms.png`).

With the Distances control mounted as soon as the tour ends, the control sets the phone's compressed layout at once, and the camera is put at the compressed overview: 32.669 from Earth in the first sample, 115 ms after Skip. The NEO view's leave move is still easing the orbit target back from the rock: the target is 6310 from Earth in that sample and reaches 0 at about 1.5 s. So for 13 samples (115 to 1305 ms) the camera sits beside Earth and looks at a point thousands of units away. The frame shows stars and the controls and nothing else, which is what the PNG shows.

The fix in place: the control is not mounted until the exit has settled, and the layout waits for the leave move.

## The checks, run against broken code

Each pass breaks the source on purpose, runs the sections named, and is restored with `git checkout -- src`. The outputs are in `broken/`.

- `pass-A.txt` (76 fail). Broken: beat 1's size line truncated; the card moved over Earth; Skip and Next 32 px; arrow keys, Page Down, Esc and the swipe direction wrong; scroll debounce off; the wheel and keys not scrolling the list; a finger on the list treated as a swipe; `skip()` without `keepNeoView`; no wait for the leave move; the Distances control mounted at once; a focused marker not shown. Fails seen: card over Earth (gap -296 px), rows cut, 49 matrix rows, "View from here" at beats 1, 2, 3 and the double tap, the marker's pill at beats 3 and 4, the Skip jump and Distances control checks, 44 px, the list's wheel and key checks. The flick and the phone-list touch check did not get a clean failure in this pass: the flick section stopped on a timeout (line 180).
- `pass-B.txt` (10 fail). Broken: scroll debounce off; a panel does not hold the tour; reduced motion ignored in the plan; no wait for the leave move. Fails seen: the flick is not one step (line 6); the flick's flight check (line 13); reduced motion's "no step by itself" and each cut; the panel hold (line 26); the two leave-wait checks (lines 57, 64).
- `pass-C.txt` (10 fail). Broken: the Distances control mounted at once. Fails seen: the blank screen (line 19), the desktop Skip jumps, the control's 0.8 s checks.
- `pass-D.txt` (2 fail). Broken: the step by itself set to 500 s. Fails seen: both step-by-itself checks.
- `pass-E.txt` (1 fail). Broken: input does not cancel the step by itself. Fail seen: "a click at 2 s".

Not seen failing: the checks in `edges` (the fallback's words, the zero-NEO sequence, the stored day); "a reload mid-tour starts at beat 1"; "a pinch neither steps nor zooms"; "a scroll after the end zooms along the Track"; "a finger dragged up the list scrolls it"; "ten names or fewer and 'and N more'"; the Tab order and live-region checks; "closing the panel resumes the beat"; the wheel-forward, wheel-back, Next, Space, ArrowRight and Skip matrix rows, and Esc at beat 5; every "no page error".

## `master`, for comparison: a phone leaving a NEO view

`master-phone-leave.mjs` was run against `master` at `3611214`, served by `./wf baseline`. Its output is `master-phone-leave.txt` and its frames are `shots/master-phone-far-leave-neo-view-*.png`.

On `master`, "Back to Earth" from a NEO view on the phone cuts to the compressed overview in one sample (layout 7468.377 to 6.308 and camera 6310.532 to 32.669 between 300 and 415 ms: 100% of the range, `master-phone-leave.txt` lines 5 to 7), and about 2 s later eases to the Earth stop in true proportion (camera 6.531, layout 7468.377, line 8). On this branch the phone's Skip from beat 4 changes at most 15% of its range in one sample (`output.txt` line 279). The two are different actions ("Back to Earth" on `master`, Skip here), so this is a reference for how `master` leaves a view, not a like-for-like comparison. `master-phone-leave.txt` gives camera distances as plain numbers; `output.txt` judges camera jumps on log10 of the distance.

## What was not seen

- The prototype comparison (the ticket's "Seen beside the prototype" box). Not made.
- "A scroll after the end zooms along the Track as on `master`": the zoom was seen; `master` was not run for it.
- Keys on the phone size (a phone has none); wheel on the phone size except in the flick check.
- The matrix on the close day. It was run on the far day only.
- Whether a flick cuts the flight short at 1280 by 800 (too few frames).
- A smooth ease on desktop: only that values in between were drawn.
- A real phone, a real trackpad's event stream, a screen reader.
- Most of the PNGs in `shots/` were not looked at by me after the final run. The ones described above were. The rest are named in `output.txt` with the state they were taken in.
- Next pressed during beat 4's flight.

## Left in the folder, not committed

`output-partial.txt` and `broken/shots-pass-A`, `broken/shots-pass-B` are trial leftovers. I was not permitted to delete them. They are untracked.
