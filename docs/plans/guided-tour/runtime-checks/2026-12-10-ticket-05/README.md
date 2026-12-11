# Runtime check: guided-tour 05 (the NEO view's pose and caption), 2026-12-10

Branch `guided-tour-05`, commit 594117d. Dev server `npx next dev --webpack -p 3055` in this worktree. Playwright Chromium, headless, SwiftShader (no GPU), real clock, fixture days `?fixture=far` and `?fixture=close`. Sizes: 1280x800 (desktop), 390x844 (phone, touch, mobile), 1877x1057 (the user's screen).

## Run it

```
npx next dev --webpack -p 3055            # in the worktree; stop it when done
node check.mjs --label=run1               # every section; output-run1.txt and shots/run1/
node check.mjs --label=try --only=big     # some sections: beat4, free, cont, drag, wheel, reduced, aria, big, overlay, scroll
```

`--label` names the output (`output-<label>.txt`, `shots/<label>/`), so a later run never overwrites a committed one. `--base=` changes the server.

## Result of run1

413 passed, 0 failed (`output-run1.txt`, shots in `shots/run1/`). Not asserted but seen in the output (read the numbers there): on the far day the Earth and Moon labels overlap each other by about 20 px on one row (desktop Earth box 164-194, Moon box 174-208 at y 202-218; same on the phone and at 1877x1057); a drag or a wheel turn in a free-exploration NEO view leaves the view (view target null, camera back at the overview, no edge marker, no card).

An earlier first pass of this script (settle check broken, loose rock box, close day's PHA NEO taken as fx-close-2 instead of fx-close-3) was replaced by this one; `shots/try*` and `output-try*.txt` are scratch from developing it.

## Result of run2

Run on the uncommitted fix in `src/components/Scene/NeoViewLayer.tsx` (the Moon's label moves above the Moon when it would collide with the Earth's label), with the commit-594117d tree otherwise. `node check.mjs --label=run2`: 448 passed, 0 failed (`output-run2.txt`, shots in `shots/run2/`). The new assertion, "Earth and Moon labels do not overlap when both are visible" (bounding boxes, in every measurement), passes everywhere (35 times; on the close day's beat 4 the Moon is not in frame, so it passes with "not both visible"). Every run1 assertion is kept.

Far day, desktop 1280x800, beat 4: Earth label box 164.2,202 to 194.2,218; Moon label box 173.5,166.2 to 207.5,182.2 (the Moon label now sits 20 px above the Earth label; in run1 it overlapped at 174-208 x 202-218). Phone, far day: Earth 102,204.1 to 132,220.1; Moon 109.8,168 to 143.8,184. 1877x1057: Earth 247.8,263.7 to 277.8,279.7; Moon 261.2,228.4 to 295.2,244.4.

## Result of red1 (before the fix)

Run on a1db13c, before any fix for the two review findings: `node check.mjs --label=red1 --only=overlay,scroll` gives 21 passed, 10 failed (`output-red1.txt`, shots in `shots/red1/`). The failures are the evidence.

- **overlay** (1280x800 far and close in beat 4; 390x844 far in beat 4 and in free exploration): opens the list with the header button "Today's NEOs list", takes a 7x7 grid inside the overlap of the list's box and the caption card's box (clipped to the viewport), and asserts `elementFromPoint` lands inside the list. Then clicks "Open panel" on the first NEO in the list (`list-open-panel-*`), which closes the list and opens `neo-panel`, and does the same for the panel. List: 0 of 49 hit the list in all 4 cases (the caption card is hit). Panel: 49 of 49 in all 4 cases (passes already).
- **scroll** (390x844 far; 390x664 far and close, beat 4): if the card overflows, `neo-view-caption-more` must be visible; after `scrollTop = scrollHeight` the NASA link must be inside the card's visible box and the viewport, and the cue must be hidden. All three cases overflow (348 against 247 at 844, 348 against 178 at 664); no cue exists, so the cue-visible and cue-hidden assertions fail (6 failures); the link assertions pass (4 passes) because the card does scroll. At 390x844 the link starts at y 761-775 against a card bottom of 772, partly cut off before scrolling.

## Result of run3 (after the fix round)

Run on the code after a1db13c: the caption at z-10 under the Today's NEOs list and the NEO panel, and a "More below" cue (`neo-view-caption-more`) at the foot of the caption while it overflows. `node check.mjs --label=run3`, every section: 478 passed, 0 failed (`output-run3.txt`, shots in `shots/run3/`). No page errors. Every run1 and run2 assertion is kept.

- **overlay** (1280x800 far and close, beat 4; 390x844 far, beat 4 and free exploration): the list paints over the caption card in all 4 cases, 49 of 49 grid points hit the list (red1: 0 of 49); the panel 49 of 49 in all 4 (as in red1). `elementFromPoint` over the overlap lands inside the list or the panel, never the caption.
- **scroll**: all three cases overflow and show the cue before scrolling.
  - 390x844 far: scrollHeight 383, clientHeight 247, card box 12,523.3 to 378,772. Link starts at y 761-775 (cut off at the card's bottom edge). After `scrollTop = scrollHeight` (scrollTop 101) the link is at y 660-674, inside the card and the viewport; the cue is hidden.
  - 390x664 far and close: scrollHeight 383, clientHeight 178, card box 12,411.7 to 378,592. Link starts at y 649.4-663.4. After scrolling (scrollTop 170) the link is at 479.4-493.4, inside the card and the viewport; the cue is hidden.
- **Cue in the shots** (`far-phone-scroll-top.png`, `far-phone664-scroll-top.png` and the `-bottom` pair): "More below" with a down arrow is readable, centred at the card's foot over the clipped text, in both sizes. After scrolling it is gone and does not cover the NASA link, which sits fully in view with the miss-distance rows below it. At the top, the cue overlaps the last, partly clipped text line.

## Result of run4 (after the rebase onto origin/master)

Run on HEAD 4b1d73c, rebased onto origin/master (which added guided-tour 04's beat 3 before beat 4). `node check.mjs --label=run4`, every section: 478 passed, 0 failed (`output-run4.txt`, shots in `shots/run4/`). Same count as run3; no failures, so no numbers to report. Navigation to beat 4 (ArrowDown until beat id `rock`) still works unchanged, and `check.mjs` was not changed. Beat 4 far day, desktop: rock box 359.6,194.5 to 762.5,619.6, caption card 880,217.3 to 1264,606.8, Earth label 164.2,202 to 194.2,218, Moon label 173.4,166.2 to 207.4,182.2 (as in run2 and run3). The dev server on port 3055 was stopped afterwards and the port is free.

## What each section does

- **beat4** (desktop and phone, both days): ArrowDown until `__tour.getTour().beat?.id === "rock"`, wait until the camera has not moved for 1.2 s over at least 3 frames, then measure and shoot.
- **big**: the same on the far day at 1877x1057.
- **free** (both sizes, both days, real clock): Skip the tour, open `fx-far-2` / `fx-close-3` through `[data-testid="neo-picker"]` (Potentially hazardous: badge expected), measure; Next NEO then Previous NEO, sampled every 50 ms in the page (information only, because SwiftShader frames are 0.5 to 1.5 s apart); measure after each; Back to Earth, then the farthest NEO (the picker's last option).
- **cont** (both sizes, both days, Playwright's driven clock): the same picker entry, then Next NEO and Previous NEO with one frame per 50 ms; the largest jump between consecutive frames as a share of the whole move must be 25% or less. Measures after each.
- **drag** (desktop, both days): mouse down at the rock's center, 200 px right in 10 steps, release; reports the view, camera, Earth, edge marker.
- **wheel** (desktop, both days): deltaY 300 over the rock's center; same report.
- **reduced** (desktop and phone, far day): `reducedMotion: reduce` before load. Frames from the beat's start until the camera is within 1% of its final pose; the rock's quaternion read twice 1 s apart; caption and two discs present.
- **aria** (desktop, far day, beat 4): `ariaSnapshot()` of the body; counts of the caption, pass line and classification text; the two-disc image's text equivalent; an excerpt of the snapshot is written to the output.

Each measurement: the rock's screen box (its geometry's bounding box, 8 corners per mesh, through `matrixWorld` and the camera), Earth and the Moon projected, the caption card and frame boxes and `data-caption-side`, the Earth and Moon labels, the edge marker, visible elements whose own text is exactly "Earth" or "Moon", visible controls, the texts, and the PASS/FAIL booleans (no overlap of rock and card; Earth point in frame, outside the card, outside every visible control, outside the rock box; labels; the four step controls not visible in the tour's beat 4).

## What it does not check

- No real GPU, no real phone, no real screen reader (the accessibility tree is Playwright's snapshot).
- The rock "box" is the axis-aligned box of every projected vertex (the loose box from the geometry's bounding box corners is also printed). The drag and wheel sections use `fx-<day>-2`, which on the close day is not the PHA rock.
- Drag and wheel are run on the desktop only; touch gestures are not tried.
- Frames are slow here, so a camera move may be sampled in only a few frames; the continuity line says how many distinct frames the move had.
- Fixture days only, no live NASA data.
