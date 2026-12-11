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

## Guided-tour 15 (2026-12-11): Skip on a coarse pointer at 1024 px

By builder gt15 on the Mac mini (ai-server), branch `guided-tour-15`, dev server `npx next dev --webpack -p 3044`. Turbopack refuses this worktree, whose `node_modules` is a symlink to the clone's. Each run uses the new `--label`, so this folder's `output.txt` and `shots/` (round 5's) are unchanged.

- New: `skip-1024-coarse-far`, `skip-1024-coarse-close`. A touch context at 1024 by 768 (`(pointer: coarse)`), Skip tapped, and every change of More, the layout and focus logged until rest. The checks: More never opened by itself, it is closed at rest, and focus is on "Start the tour again" (full) or on it or More (compact).
- `output-gt15-before.txt`: the close day on the code before the fix, **failing**. The line is drawn full; about 0.9 s later the tour's end settles, the distance control mounts, the line folds, and More opens with focus on "Start the tour again". The far day's line still fits at 1024 px here (passed in an earlier run of the same code).
- Run 1 (output not kept): every section on the fixed code, **557 passed, 1 failed**. The failure was `phone close` "after Skip, focus is on something drawn in the line (More)", read in the frame focus first entered the line, still on "Start the tour again" folded into More. Rerun alone, both phone sections passed (103 passed). The check now waits up to 3 s for focus to be drawn as well, as the width sections already did; what it asserts is unchanged.
- `output-gt15.txt`: every section again, after that change: **558 passed, 0 failed**. Of its shots, `shots-gt15/` keeps only the two new steps'; the rest repeat round 5's `shots/`.
- `output-gt15-final.txt`: every section after the reviews' trim and the rebase onto `origin/master`, Turbopack dev server on 3044: **558 passed, 0 failed** (shots not kept).
- Mutations: the ticket's Comments name each, and the unit test that fails against it.

## Fix round 5 (on `51bf361`'s re-reviews): two full runs on the final code

`output.txt` is the second run, under load. Both are on the final code:
- Run 1: **550 passed, 0 failed**.
- Run 2, under load (a node process running eight busy worker threads on this 12-core machine the whole run): **550 passed, 0 failed**.

A first full run on an earlier round 5 draft failed 47 checks: More opened by itself after Skip on every compact line. The cause was the line's first measurement. The line is drawn full until it has been measured, so the first measurement was read as a crossing of the fold point, with focus on "Start the tour again". The fix: the first measurement finds the layout and opens or clears nothing (`commitLineFit`, guarded by a unit test and by mutation 1 below). Those sections were then rerun and passed (140 passed, 0 failed) before these two runs. A full run after that failed 4 checks, all in the `cross-fold-*` sections: "PageDown to Earth folds the line" was read 350 ms after the last press. That was before the Earth stop's note was up, and the line folds only then. A change to the check: it now waits up to 5 s for the fold. It also now checks that the slider still holds focus once the line has folded and once it has unfolded. That makes it stricter, not weaker.

New in round 5:
- `cross-fold-1024-far`, `cross-fold-1150-close`: "Distance from Earth" opened by keys, its slider focused (tagged), PageDown to the Earth stop (the line folds), then PageUp back (it unfolds). At every press the same slider holds focus and is drawn. Folded, More is open; unfolded, "Distance from Earth" is open.
- `key-cleared-1150-close`: Key open, the Earth stop (compact, no Key fold), Today (full): Key stays closed.
- `resize-held-1024-far`, `resize-held-1150-close`: each of Light speed, the distance radios, the picker, "Start the tour again", "Distance from Earth" and Key is focused, then the page is resized to 800 px and back.
  - A control on the line is the same element, drawn, inside More, which is open.
  - A full-line-only toggle hands focus to More, which is open.
  - Back at full width, the same control holds focus.
- `coarse-1280-readout`: a touch context at 1280 px, "Distance from Earth" open. Every control in it (the slider, Closest today) has a 44 px tap area.
- `phone-no-pointer-type`: an init script makes a click's `pointerType` read empty (as in iOS Safari before 18.2). A tap on a NEO still shows its pill, and the pill is seen after the close.
- `measuring-copy`: a MutationObserver on the row catches each measuring copy as it is added, during two resizes. Each copy is `aria-hidden`, `inert`, and has no `id`, `name` or `data-testid` inside. None is left in the row.

Mutations, rerun on the final code, each against the unit suite that `./wf check` runs (`npx vitest run`). Each one failed. The file was restored after each by the script.
1. The first measurement treated as a crossing: `DimLine.test.tsx` "a measurement across the fold point opens the held control's container in the same commit, ...".
2. The measuring effect's dependencies set to `[]`: `DimLine.effects.test.tsx` "the measuring runs again whenever what the line holds changes".
3. `observer.observe()` removed: `DimLine.test.tsx` "the measuring's wiring: it observes the row and the wrapper, ...".
4. The `tappedAfterPick` call in `SceneLabels.tsx` removed: `SceneLabels.pick.test.ts`, 3 tests (the Scene's click, the drifted tap, no pointer type).
5. `data-neo-id` removed from the panel (and from its backdrop): `NeoPanel.test.tsx` "names its NEO on the panel and on its backdrop".
6. `scenePicks` never recorded (`NeoObject`'s click handler): `SceneLabels.pick.test.ts`, 3 tests.
7. `useCoarsePointer` always false: `DimLine.effects.test.tsx` "a coarse pointer at any width gives the full line 44 px tap areas".
8. The measuring copy never removed: `DimLine.test.tsx` "the measuring copy: hidden, inert, no ids, ..., removed even on a throw".
9. The copy not inert: the same test.
10. The copy keeping ids, names and test ids: the same test.
11. The copy not `aria-hidden`: the same test.
12. The press's pointer type not used as the fallback: `scenePicks.test.ts` and `SceneLabels.pick.test.ts`.
13. Item 1: the held fold not applied in the commit: `DimLine.test.tsx`, the commit test.
14. Item 1: a slider in "Distance from Earth" not mapped to More: the commit test and "crossing the fold point under the visitor ...".
15. Item 1: a fold the layout hides kept, not cleared: the same two tests.
16. Item 1: the readout drawn at a different tree place on the full line (it would mount again): "folding or unfolding never mounts a control again".
17. Item 4: no 44 px for the full line's folds under a coarse pointer: `DimLine.effects.test.tsx`, the coarse-pointer test.

How it is tested without a DOM library (no new dependency):
- `DimLine.effects.test.tsx` mocks `react`, recording the layout effects (name and dependencies) instead of running them, and reading external stores' client snapshot.
- The measuring copy runs against a small fake DOM in the test.
- The observer wiring (`attachLineFit`) and the commit (`commitLineFit`) take their collaborators as arguments.
- `neoClickHandler` (`NeoObject.tsx`) and `readReveal` (`SceneLabels.tsx`) are exported and driven directly.

## Fix round 4 (on `bea8b81`'s re-reviews): one full run, since replaced

That run, every section in one go, was **499 passed, 0 failed** (its `output.txt` is replaced by round 5's). It includes round 3's
`phone-tap-repeat` (20 / 20), so round 3's separate output file is gone (it was on older code).

New in round 4:
- `light-run-keys-w390`, `light-run-keys-w800`: keyboard only, on the folded line: More, Light
  speed (focus moves to Run), Enter runs the light run. For 6 s focus stays on the same Run button
  (a tag set on that element in the page is still there, so a control mounted again fails even if
  focus lands on its copy), and Earth's label never shows. The next Enter pauses, and the camera
  stays where it was (it does not fly to Earth).
- `slider-keys-w390`: More open, the slider focused, PageDown from Today to Earth (10 presses):
  focus on the same slider at every press.
- `phone-pick`: fx-far-1 tapped and closed (its pill up). Then a tap on fx-far-2 that drifts 11 px
  (CDP touch events), which opens fx-far-2's panel: fx-far-2's pill shows, only it, and stays seen
  once the panel closes. Then a keyboard selection (More, "Closest today", Enter): no pill while
  its panel is open, nor after Esc.
- `coarse-1024`, `coarse-1280`: a touch context at those widths reads `(pointer: coarse)`, and every
  control on the line has a 44 px tap area (compact at 1024, full at 1280).

Mutations, each run through the mounted component in this browser check (not kept: partial runs on
mutated code; the code was restored from a copy after each):
1. The measuring effect's dependencies set to `[]`: `width-1024-far` and `width-1150-close` fail "back
   at Today the line is full again" (compact).
2. Both `observer.observe(...)` calls removed: `resize` fails 4 (compact at 390 px, folds again,
   text off the edge, controls off screen).
3. The `tappedAfterPick` call in `SceneLabels.tsx` removed: `phone-pick` fails 3 (no pill after a tap,
   none after the drifted tap, none seen after its close).
4. `data-neo-id` removed from the panel: `phone-pick` fails 2 (the pill is gone once the panel closes;
   the check also reads the panel's NEO by that attribute).
A unit mutation too: wrapping the light strip in one more element on the compact line only fails
the one-tree test in `DimLine.test.tsx` (the strip's tree path differs).

## Fix round 3 (on `9cf910b`): the empty pill, its cause, and the runs on the final code

- `output.txt` then (replaced by round 4's run): every section in one run: **474 passed, 0 failed**.
- `output-phone-tap-repeat.txt` (since removed: on round 3's code): the step that failed, alone,
  20 times in a row (`--only=phone-tap-repeat`): **23 passed, 0 failed** (20 / 20).

**The cause.** The pill was not drawn empty: it was hidden. Its `sr-only` state (kept for
screen readers) measures 18 by 6 px. Two hit tests named different NEOs for one tap. The Scene's
own pick (raycast on each NEO's hit sprite, at least `NEO_MIN_PICK_PX`, front-most first) opened
`fx-far-4`'s panel. The label layer's `tapTarget` (nearest marker centre on screen) revealed
`fx-far-3`. Closing the panel is a tap in `fx-far-4`'s panel, which round 2's rule treats as
"another NEO's panel", so it hid `fx-far-3`'s pill and `fx-far-4`'s never showed. It came and
went across runs because whether the two picks disagree at a marker's centre depends on where
the camera settled.

**Made to fail on demand.** A Playwright loop (phone, far day, after Skip): tap `fx-far-3`'s
marker centre, wait 0, 150, 400 or 900 ms, close by the button, then watch the pill for 3 s. It
was red 16 of 16 on `9cf910b`. A log of each tap showed `tapTarget` giving `fx-far-3`, the panel
for `fx-far-4`, and the close resolving to null.

**The fix.** `tappedAfterSelection` (`tourVisibility.ts`, unit-tested): the NEO whose panel a
scene tap opened is the tapped one, so the pill follows the panel. A selection made outside free
exploration is dropped. With the fix the loop was green 20 / 20. With the one wiring line
disabled it was red 4 / 4. The check now asserts that the pill shown is the panel's NEO's, with
its name drawn, on top at its centre. It also records (INFO) when a tap at a marker's centre
opens another NEO's panel. That happens for `fx-far-3` on the far day: `fx-far-4`'s hit area is
in front there. That pick is the Scene's and is unchanged.

## Fix round 2 (on `0477e7b`'s re-reviews): one full run, since replaced

`output.txt` was that run, every section in one go: 451 passed, 1 failed. New in round 2:
`width-1150-*` and `resize` (390 → 1280 → 390 px); each width section returns to Today after
the Earth stop and checks the line's layout comes back; on the phone every NEO on screen is
tapped and its panel closed (by its close button or its backdrop, alternating) with the pill
checked as seen (the element on top at its center is the pill); 44 px checks on the light strip
and on every control in More (wide as well as tall); the Key pressed while the light strip is
held; focus after "View from a NEO…"; every stop step waits on the camera's track position.

The failure: `phone far` "fx-far-3: … its panel closed by its close button, the pill is seen,
not covered": seen false, the pill drawn 18 by 6 px (its padding and border only: its text had
no size) with the canvas on top at its center. The same step failed once in a shakedown run and
passed in a rerun of that section alone (52 passed, 0 failed; not kept, a partial run). Not
explained then; found in round 3, above. Every other NEO on both phone days passed it.

## Round 1's runs (their output files are replaced by the run above)

- `output.txt`: every section. 323 passed, 1 failed: `desktop far` "the compressed view's shot
  has NEO markers on screen" (0). The check pressed Compressed right after the light run, which
  starts at Earth and carries the camera out with the light (`rulerController.ts`); the camera
  was at u 0.411, between Earth and the Moon's orbit, where no NEO is in frame in any view. The
  check now returns to Today first (logged: camera position and every NEO's projection).
- (round 1) `output-desktop-far-desktop-close.txt`, since removed: both desktop sections again with that check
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
