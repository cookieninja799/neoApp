# Runtime check: guided tour 01 (takeover, 2026-12-08)

Redone from nothing by builder `gt01-opus`. The earlier builder's README, `output.txt`, shots and
script were not trusted and are gone; nothing here comes from them.

- **Code under check:** `96e356c` on `guided-tour-01` (the evidence commit adds only this folder
  and the ticket).
- **Server:** `npx next dev --webpack -p 3041` in this worktree. `npm run build` (Turbopack)
  fails here only because `node_modules` is a symlink outside the worktree;
  `npx next build --webpack` passes.
- **Browser:** Playwright Chromium, headless, SwiftShader WebGL. Frames here are slow: often
  0.3 to 0.9 s on desktop and 17 to 100 ms on the phone size.
- **Script:** `check.mjs`. `node check.mjs` runs every section; `--only=<sections>`, `--label=`,
  `--break=` and `--quiet` are explained at its top.
- **Result:** `output.txt`: **249 passed, 0 failed**, one NOT-APPLICABLE (below), no page errors.
  The run took 1,423 s.

## How the script reads the page

It reads state from outside the code it checks:

- `window.__tour` (a dev-only hook in `TourHud.tsx`) gives the tour state, the Scene store and a
  subscription.
- `window.__scene` (dev-only, `SceneCanvas.tsx`) gives the camera and the orbit target.
- DOM geometry comes from `getBoundingClientRect`.

Rules it keeps:

- **Shots wait for a still camera.** A shot is taken only after the camera, its target and the
  layout have been still for 1 s. A settle that times out prints a FAIL line.
- **Earth's disc is measured, not guessed.** It is the sphere's projected outline:
  tan(asin(1/d)) over tan(fov/2) of half the height.
- **Inputs are real ones:**
  - Wheel: `page.mouse.wheel`, over open canvas.
  - Swipe and pinch: CDP `Input.dispatchTouchEvent` (touchStart, touchMove, touchEnd).
  - Flick: 45 CDP `mouseWheel` events with decaying deltas, each stamped 16 ms after the last,
    as a trackpad's OS stamps them.
- **Scrolls are read after they settle.** A list scroll is read once it has started and then
  held still for 0.6 s.
- **A press is credited only with what came after it.** An init script records each input
  event's own `timeStamp` before the app's listeners run, and the tour's subscription logs every
  state change with its time. Each matrix row is the first beat change after the input was made.

## Runtime check items, each with its shot and its line in `output.txt`

### Beat 1, both fixture days and both sizes

- **Box against Earth's disc.**
  - Desktop: `[beat1 desktop far|close|busy|stored] card beside Earth's drawn disc`. The card ends
    at x 280 and the disc starts at x 300.8 (r 339.2), a 20.8 px gap.
  - Phone: `[beat1 phone …] intro above Earth's disc and list under it`. The intro ends at 219.6,
    the disc spans 264.1 to 579.9, and the list starts at 604.5. On the stored day the intro ends
    at 251.4, because the gloss moved to the list (`gloss in list`).
  - Shots: `gt01-desktop-far-beat1.png`, `gt01-desktop-close-beat1.png`,
    `gt01-phone-far-beat1.png`, `gt01-phone-close-beat1.png`.
  - Read: `gt01-desktop-far-beat1.png`, `gt01-phone-far-beat1.png` and
    `gt01-phone-close-beat1.png`. Each card sits beside Earth (desktop) or above and below it
    (phone), and every size line is whole. `gt01-desktop-close-beat1.png` was not read; its
    numbers above are the check's.
- **Ten names or fewer, and "and N more", on the phone.** `[beat1 phone busy] ten names and
  'and 2 more'` (12-NEO dev fixture `?fixture=busy`). Shot `gt01-phone-busy-beat1.png`.
- **Every row whole.**
  - Desktop: `every row's size line is whole, says (estimated) and shows its NASA tag`.
  - Phone: `first frame: at least three whole rows … none sliced` and `size lines whole`.

### Each later beat in its first form, and the end

From `[beats …]`: `beat 2/3/4 reached and finished`, `beat 3 compressed picture is labeled`,
`beat 4 is the closest NEO's view`, and `beat 5 ends the tour at all of Today's NEOs … no
one-frame jump`.

- **Shots:** `gt01-{desktop,phone}-{far,close}-beat{2,3,4}.png` and `…-beat5-end.png`.
- **Read:**
  - `gt01-desktop-far-beat3.png` and `gt01-phone-far-beat3.png`: the compressed ring with
    "Distances compressed DRAWN".
  - `gt01-phone-far-beat4.png`: the rock, with the Earth arrow and the beat 4 card.
  - `gt01-desktop-far-beat5-end.png`: free exploration at "All of today's NEOs", 372 lunar
    distances, True selected.

### Every input at every beat

`[matrix desktop]` has 60 rows (5 beats × 12 inputs) and `[matrix phone]` has 70 (5 × 14, adding
swipe up and swipe down). All 130 pass. Each row names the beat, its phase at the press, the
input and the beat it landed on:

- **Forward inputs** (wheel forward, swipe up, Next, ArrowDown, ArrowRight, Space, PageDown):
  each steps one beat.
- **Back inputs** (wheel back, swipe down, ArrowUp, ArrowLeft, PageUp): each steps back one beat.
  At beat 1 they stay at beat 1.
- **Esc and Skip** end the tour.

Each row returns to its beat by uncounted keys. No cell needed the NOT-PRESSED rule for beat 5
ending by itself.

### Other runtime checks

- **One trackpad flick is one step.** `[flick desktop far] one flick is one step`: the tour went
  only to beat 4.
  - The 45 events were made at most 16.1 ms apart but handled up to 2,081 ms apart.
  - `beat 4's flight runs its course`: 1,100 ms of movement in 5 frames.
  - Shot `gt01-desktop-far-flick-beat4.png`.
- **A reload mid-tour starts at beat 1.** `[reload desktop far]`: before `light`, after
  `intro/waiting` at the Earth stop.
- **A scroll after the end zooms along the Track.** `[after-end desktop far]`: u 1 → 0.6.
- **The first step by itself.**
  - `[autostep desktop far]`: stepped at 4,867 ms after the Scene was ready.
  - A click at 2 s: still beat 1 at 11 s.
  - Shot `gt01-desktop-far-autostep.png`.
- **A NEO clicked during beat 2.** `[hold desktop far]`:
  - The pill was seen 8 s into the pull-back.
  - The panel opened and the camera held, distance unchanged over 1.5 s.
  - Esc resumed the pull-back, which finished at Today.
  - Shot `gt01-desktop-far-beat2-held.png`, read: the panel is open over the pull-back.
- **Reduced motion, at each size.** `[reduced desktop far]` and `[reduced phone far]`: no step by
  itself in 8 s, and a step cuts, with 1 camera distance over 1.5 s.
  - Shots `gt01-{desktop,phone}-reduced-beat{1,2}.png`.
  - Read `gt01-phone-reduced-beat1.png`: the same layout as the moving one.
- **No WebGL** (forced by stubbing `getContext("webgl*")`). `[no-webgl desktop]`: no tour, and the
  heading, description and link head the list. Shot `gt01-desktop-no-webgl.png`, read.
- **Zero-NEO day and stored day.** Both are dev fixtures (`?fixture=empty`, `?fixture=stored`),
  not a forced state.
  - `[empty desktop]`: the empty-day wording, and beats pullback > light > handover > ended.
    Shot `gt01-desktop-empty-beat1.png`, read.
  - `[beat1 … stored]`: the stored-day notice in the title card. Shot
    `gt01-phone-stored-beat1.png`, read.

## The takeover brief's own runtime checks

- **"View from here" at beats 1, 2 and 3, on the far day.** `[view-from-here desktop far beat N]`:
  - The tour ended with view `fx-far-1` and the orbit target at |6310.53| (the rock).
  - The camera was 6,310.53 from Earth.
  - 3 s later the track position, the distance and the view were unchanged.
  - Beats 1 and 2 opened the panel from Today's NEOs list. Their NEOs are off screen; the beat 2
    panel opened while the pull-back was playing.
  - Beat 3 opened it by Tab and Enter on a marker.
  - Shots `gt01-desktop-far-view-from-here-beat{1,2,3}.png`. Read beat 1's: the rock, with the
    NEO view card.
- **Skip's layout, sampled every frame.** `[skip-layout …]` checks two things:
  - The largest one-frame change of `distanceMode` stays within the 0.9 s tween's rate.
  - The Distances control first appears on a frame whose layout is already at its end value.

  | From | Layout change | Largest one-frame change | Frames sampled |
  |---|---|---|---|
  | Beat 3, desktop, far day | 1 → 0 | 0.352 over 317 ms | 10 |
  | Beat 1, phone | 0 → 1 | 0.093 over 83 ms | 170 |
  | Beat 4, phone | 0 → 1 | 0.074 over 67 ms; first compressed frame 1,517 ms after Skip | 161 |

  Shots: `gt01-desktop-far-skip-from-beat3.png`, `gt01-phone-far-skip-from-beat1.png`, and
  `gt01-phone-far-skip-from-beat4-{t300,t1000,t2000,end}.png`.
- **The phone's other compressing paths.**
  - Step back from beat 4 to beat 3: first compressed frame at 1,467 ms.
  - Skip 0.3 s into beat 5: first compressed frame at 1,433 ms after beat 5 began.
  - Neither shows a jump. Shots `gt01-phone-far-back-4to3-*.png` and
    `gt01-phone-far-skip-in-beat5-*.png`.
- **The compressed label on a step back from beat 2 to beat 1 (phone).**
  `[compressed-label phone far step back 2->1]`: the label shows on the first intro frame, no frame
  shows both, and the block shows once the picture is true. Shot `gt01-phone-far-back-2to1-t400.png`.
- **The phone blank screen, and its cause.**
  - With the wait broken (`output-break-leave-delay.txt`), `shots-break-leave-delay/gt01-phone-far-skip-from-beat4-t1000.png`
    shows only stars, under a "Distances compressed" readout.
  - With the wait in place, `shots/gt01-phone-far-skip-from-beat4-t1000.png` shows Earth's ring
    mid-move, in true proportion.
  - The cause: compressing the layout while `NeoViewLayer`'s leave move still has the camera out
    at the rock's true distance draws Earth, the Moon's orbit and the NEOs at compressed size, far
    from the camera, until the move ends.
  - `master` (`829c9f5`, run with `./wf baseline` on port 3042) does the same when a phone leaves
    a NEO view by Esc in free exploration: `shots-master/master-phone-leave-neo-view-t1000.png`
    shows only stars. The tour's paths now wait the move out; free exploration's leave on
    `master` is `NeoViewLayer.tsx`'s, outside this ticket.
- **Beat 1's list.**
  - `[list desktop busy]`: a real wheel over the list scrolls it (scrollTop 100), and so does a
    wheel over the heading (100). ArrowDown with the list focused scrolls it (80).
  - `[list phone busy]`: a real finger swipe scrolls it (0 → 75).
  - The tour does not step on any of these. Shots `gt01-desktop-busy-beat1-scrolled.png` and
    `gt01-phone-busy-beat1-touch-scrolled.png`.
- **Keyboard.**
  - `[keyboard desktop far]`: Tab order is "Today's NEOs list" (the title card row, as on
    `master`; the title card has no focusable element of its own), then Skip, then Next. Tab does
    not step.
  - The live region holds beat 1's heading and description once. The names are a real list.
    Skip and Next are 44 px tall.
  - `[marker desktop far beat 2|3|4]`: the focused marker shows its whole pill inside the
    viewport, and Enter opens its panel and holds the tour.
  - Shot `gt01-desktop-far-beat3-marker-focused.png`, read: the pill flips to the marker's left
    at the right edge.
  - NOT-APPLICABLE at beat 1: no NEO projects on screen at the Earth close-up, so no marker is in
    the tab order. A panel opens from Today's NEOs list (above).
- **Phone form.** `[taps phone far]`: Skip and Next are 44 px tall on the bottom edge. A real
  two-finger pinch changes neither the camera nor the beat. Swipes in both directions are in
  `[matrix phone]`.

## Each check, broken once and seen failing

Each break is a one-line change to the code (restored after the run, the dev server reloading
both ways), or the script's `--break=`. Its output is `output-break-<name>.txt`.

| Break | What it did | Checks that failed |
|---|---|---|
| `beat1-truncate` | `truncate` on the size line | every size-line check, both sizes (8) |
| `beat1-gloss` | gloss always in the intro | phone stored: intro over Earth (285.6 vs 264.1) |
| `card-and-taps` | card at `left-[360px]`, buttons `min-h-6` | card beside Earth (4); 44 px tap areas (desktop, phone) |
| `view-keep` | `keepsNeoView` ignored | View from here at beats 1, 2, 3 (view null, target 0, at Today) |
| `skip-mount` | Distances control mounted at once | Skip's no-jump check (3), and the wait on the phone |
| `leave-delay` | no wait for the leave move | phone Skip from 4; step back 4→3; Skip during 5 |
| `end-mode-skip`, `end-mode-beats` | end layout forced compressed | desktop Skip from 3 (jump 1); beats close day (0.685 in 283 ms) |
| `flick-spread` (script) | flick events made 600 ms apart | one flick is one step (went rock > handover > ended) |
| `flick-cut` | `NEO_VIEW_MOVE_SEC` 0.1 | beat 4's flight runs its course (0 ms) |
| `matrix-wrong-key` (script) | ArrowDown sends a dead key | the five ArrowDown rows (plus one PageUp row, a late handling the 1.2 s window now covers) |
| `list-no-touch-scroll` (script) | list `overflow-y: hidden` | finger swipe scrolls the list |
| `list-keys-wheel` | heading wheel a no-op, plus a dead key | wheel over the heading; ArrowDown on the list |
| `list-wrong-place` (script) | no wheel over the list | wheel over the list |
| `reload-none`, `after-end-none`, `nowebgl-none` (script) | no reload; no scroll; WebGL left on | each section's check |
| `autostep-early` | first step at 2 s | stepped at 1,554 ms; a click at 2 s did not stop it |
| `hold-none` | `panelOpened` a no-op | panel holds; resumes; finishes at Today |
| `reduced-eases` | beat 2 eases under reduced motion | the cut check, both sizes |
| `marker-hidden` | focused marker stays hidden | focused pill shown, beats 3 and 4 |
| `label-early` | beat 1's block does not wait | 36 frames with both label and block |
| `pinch-steps-2` | pinch guard off (down and move) | pinch does nothing (distance 6.53 → 2.75) |
| `pills-ld-and-focus` | phone pills say LD; no focus after Skip | LD pills (2); focus after Skip (4) |

**Breaks that did not fail, kept as a record:**

- `end-mode`: the beats section's end check read only the final layout, which the Distances
  control sets when it mounts. The check now also samples the layout every frame, and
  `end-mode-beats` fails it.
- `pinch-steps`: the guard on pointer-move alone. The guard on pointer-down already absorbs the
  pinch.

**Not broken on their own:**

- Tab order, the live region and the names list (keyboard).
- Beat 1 opening at the Earth stop.
- The beats' "reached and finished" lines and beat 4 being the closest NEO.
- The view-from-here "3 s later" line.
- The stored-day notice.
- The zero-NEO day.
- The drag-at-beat-4 line.

## What was not seen

- **No real device, GPU or trackpad.** The flick is CDP wheel events with OS-like timestamps.
- **Sparse frames on desktop.** Desktop frames were 0.3 to 0.9 s apart, so the no-jump test there
  can only see a snap larger than the tween's rate over one long frame. The far-day desktop end
  under `end-mode-beats` did not fail for that reason; the close day and the Skip sampler did.
- **Screen readers.** No screen reader was run. The live region's text and the list are read from
  the DOM.
- **Beat 1 markers.** At beat 1 no marker is on screen on the far day; the close day was not
  tried.
- **Double tap.** A double tap on the rock during beats 1 to 3 is covered by unit tests only. The
  runtime check presses "View from here".
- **Drag at beat 4.** `[drag desktop far beat 4]`: the tour stays at beat 4, but the drag leaves
  the NEO view (view null, target 0) while the tour still says beat 4. Shot
  `gt01-desktop-far-beat4-after-drag.png`. The tag "connected-system 20" in that INFO line is
  mine and was not verified; the fix would be in `NeoViewLayer.tsx`, outside this ticket.
- **Next during beat 4's flight** needs `NeoViewLayer.tsx` (not edited).
- **On far phone shots**, the Moon's-orbit ring touches the right edge (`gt01-phone-far-beat3.png`);
  reported, not fixed.
- **Shots not read one by one.** Of the 58 shots in `shots/`, those named above were read. The
  others are cited only for what the check lines measured.
