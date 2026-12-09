You are the Builder: read your card at docs/agents/roles/builder.md, then the skills it names: `implement-ticket`, `tdd`, `code-review` and, because this ticket changes what a visitor sees, `.agents/skills/awwwards/NEOAPP.md` first and the pages it points to.
Ticket: docs/plans/guided-tour/issues/01-tour-frame-and-beat-1.md, on branch `replay-gt01-fable` (this worktree, `~/projects/neoApp-replay-gt01-fable`, head `e47b390`).
Reviews: on the Assignment's local standards-review and spec-review rows that differ from your model (Claude Fable).
Local flow: do not set the ticket's Status or tick its other boxes; you own only the Runtime check box and your Comments, under the rules below.
This is a trial replay of a landed ticket: it never lands and never pushes to `master`. Its done line still follows the builder card.

# Takeover of guided-tour 01 (build name: `gt01-fable`)

An earlier builder (agy, Gemini Neon) built this ticket and failed three review rounds. Both third reviews say to move it, because for the third time the Runtime check box was ticked for checks that were not made. You continue the branch; you do not start over unless you judge a part unsalvageable, and then you say which part and why. **Your first job is to read the branch's code and the third findings, not the earlier builder's README, `output.txt` or ticks. Trust none of them.**

All of these are on master in `docs/agents/handoffs/briefs-2026-12-08/` (`git fetch origin master`, then `git --no-pager show origin/master:<path>`):

- Third reviews, the work: `review-gt01-spec-3-findings.md` (4 blocking, 10 others) and `review-gt01-standards-3-findings.md` (5 blocking, 9 others). Their "Earlier findings" tables say which older findings are still open; read the round 1 and 2 files (`review-gt01-spec-findings.md`, `review-gt01-standards-findings.md`, `review-gt01-spec-2-findings.md`, `review-gt01-standards-2-findings.md`) only for those.
- Fix briefs given so far: `fix-gt01-1.md`, `fix-gt01-2.md`. Their form, limits and "Answers you would otherwise ask for" stay in force (rebase done, hazardous sentence stands, files you do not own, and so on), except where this brief says otherwise. Their "Evidence rules" are restated below and are the thing that failed.
- Runtime check files: `docs/plans/guided-tour/runtime-checks/2026-12-07-ticket-01/` (`check.mjs`, `README.md`, `output.txt`, `shots/`).

Branch note: `fix-gt01-2.md` applies a fix brief never narrows an acceptance criterion.

## Blocking, in order (one order each; file and section given)

1. **Evidence is false again (spec B1+B2, standards B4).** See "Evidence" below. This is why the ticket moved; do it from nothing.
2. **Desktop beat 1 cuts off every NEO's size (spec B3, standards B1).** `TourHud.tsx` ~917 and ~927: `truncate` on the name line and the distance-and-size line inside the 16.5 rem card. Every desktop beat 1 row ends "(…" and loses "(estimated)" and the `NASA` tag; stored day: "284–634 meter…". Let the lines wrap, as at `0544b2e`, so the size is whole as the NEO panel words it, tagged `NASA`. Check the phone rows too (a longer size or narrower phone must not cut the tag). Keep Earth's disc clear and the first frame still showing the rows ticket item 4 asks for; if wrapping pushes rows out, shorten the description before cutting a size. Add a test that fails when a line is truncated by class or style (not only "text is in the markup"), and shoot the four desktop beat 1 shots again.
3. **"View from here" and double tap during beats 1 to 3 cancel the view the visitor asked for (spec B4, standards B2).** `NeoPanel.tsx` calls `neoViewControl.enter`; `TourHud.tsx` ~429-445 sees the new `neoViewTarget` and calls `controller.skip()`; the apply effect's `ended` branch then clears the target (`wasInNeoView`) and eases to Today (~171-175). Required: the tour ends and the view the visitor asked for stays, with its camera, and nothing eases to Today. Do it by ending the tour without the leave-the-NEO-view step when the target was just set by the visitor. Fix the misleading comment at ~430. Tests that fail without the fix: the controller or `applyTourTransition` for this case, and a component test pressing the real button path as far as the files you own allow. Runtime: press "View from here" at beats 1, 2 and 3 on a far day and read the camera distance and the view target; shoot one.
4. **Skip still cuts the layout (standards B3, spec 2 B4).** `SceneHud.tsx` ~205/225 hides `DistanceModeControl` while `distanceModeReady` is false; it is still true on the first `ended` render because `TourHud` reports the tween only from an effect, so the control mounts in the same commit and its mount effect calls `setDistanceMode(initial)` at once: a one-frame jump, and the 1.1 s phone delay is defeated. Make the "layout is still tweening" fact true before the first `ended` render (derive it from the controller state or set it in the same step as `skip`), not from a later effect. The `applyTourTransition` tests passing "does NOT snap" is not enough: add a test on the real tree (or the store plus the control's mount) that reads `distanceMode` through a Skip, and a runtime check that samples `distanceMode` or the camera distance every ~100 ms through a Skip from beat 3 on a far desktop day and from beat 1 on a phone and asserts no single-frame jump. Also find the real cause of the phone blank screen the ticket's Comments claim to have cured; the Comment states a fix the reviews cannot show works. State what you found.
5. **A removed assertion (standards B5).** Put back `expect(endedHtml).toContain("Start the tour again")` in `TourHud.test.tsx`, "places Skip and Next buttons first ...".

## Fix in the same round (non-blocking, cheap, your files)

- **"LD" pills with no gloss on screen on phones** (spec other 3, standards 4; fix order spec 8 was "LD only with that gloss visible"): write "lunar distances" where it fits, or keep the gloss visible with them; log one `Decided without the user:` line.
- **Enter on a marker at every beat where a marker is on screen** (spec other 4, standards 2): beats 1 and 4 as well as 2 and 3; and the buttons made `sr-only` at beat 3 (`SceneLabels.tsx` ~432-437) must show visibly when focused, not leave focus on nothing.
- **Wheel dead over the top of beat 1's card** (standards 3): wheel over the heading or description must step or scroll the list, not pass and do nothing.
- **The whole page re-renders every frame** (standards 1): `SceneLoader.tsx` ~185 `useSceneState()` for `distanceMode`; select only what it needs.
- **`opening.ts` `playPullback: Boolean(input && false)`** (spec 8, standards 6): remove the dead branch and its unreachable consumer; do not disguise it.
- **Duplicate `useTourState` in `SceneHud.tsx`** (standards 7): move the hook beside the controller so the import cycle and the copy both go.
- **The ordered tests that are missing** (spec 5, standards 8): one flick through the real listener; the listener wiring; the distance tween loop; keyboard scroll of beat 1; focus restore; phone Skip from beat 1 without reduced motion. The Next/Skip component test must fail if `TourHud`'s own `onNext` or `onSkip` is a no-op (render `TourHud`, click the real buttons, assert beat and phase), not call `TourControls` with its own handlers.
- **Phone compress paths** (spec 9): step back from beat 4 to 3, and Skip during beat 5, still compress while a rock is on screen; apply the 1.1 s delay or equivalent, with a test, and shoot both on a phone.
- **Compressed label leaves early on a step back to beat 1** (standards 5, `tourVisibility.ts` ~65): fix with a test.
- **Take the `master` shot** of a phone leaving a NEO view (fix-gt01-2 order 1; spec 10) and put it beside the phone Skip.
- **Tick-honesty items from spec "other 1"**: every README line listed there corrected or deleted ("busy 2..12", "all 27 PNGs" is 33, the 40 px vs ~21 px Earth gap (measure the drawn disc's outline, or say it is `r/d`), the pinch claim, the five break-it results).
- **Checks weaker than their names** (spec 6; standards B4 list): assert `centerX` against Earth's x (L17, L19, the phone reduced-motion "Earth labeled" that skips on `label === "phone"`); L14 must fail if a flight is cut short by a flick.

## Leave (say so in the report, one line each)

Potentially hazardous sentence (stands per `fix-gt01-2.md`; just correct the Comment: it is three sentences as built); `tourVisibility.test.ts` beat 3 `showArrivalLabels` nit and the aria-label/role nit (standards 9); beats 2, 3, 5 silent in the live region; "1/29th as wide as the full Moon", "Distances compressed DRAWN" (master's words); the close fixture compressed at 1280 by 800 (follows the rule); the thin Moon's-orbit line and "Moon · 1 LD" cut at the right edge on far phone shots (report them, do not fix); Next during beat 4's flight (needs `NeoViewLayer.tsx`).

## Open design questions

Apply the product-question test (workflow.md, "Product question for the user"). The chief of staff found none that passes. These are settled, and each gets one `Decided without the user:` line under the ticket's `## Comments`:

- Size lines wrap on desktop and phone (ticket item 4 settles it).
- "View from here" ends the tour at its beat and the visitor keeps the view (spec "summoned numbers", fix-gt01-1/2 order spec 6).
- How Skip's layout tween is flagged, and the delay for the phone paths (existing pattern: the beat steps ease).
- "LD" wording on phone pills; focus ring on beat 3's marker buttons.
- Anything else you decide the same way.

If you meet one that a visitor would notice, nothing settles, and it is hard to walk back: do not answer it, leave that part, say so in your report, carry on.

## Evidence, redone from nothing (the rule that failed)

- Untick the Runtime check box now (and any other box the earlier builder ticked in your files' scope). The earlier README, ticks, `check.mjs` and `output.txt` are untrusted. Rerun or rewrite each check, retake every shot at your final commit (all of them, after your code is done; delete the old PNGs).
- A Runtime check item is ticked only with the PNG name and the `check.mjs` step that shows it beside the tick. An item you did not make stays unticked with the reason. No README line a shot or the saved `output.txt` does not show; read each PNG before you describe it. A comparison with `master` or the prototype cites both files and the numbers on both.
- A check that cannot fail when the behavior breaks is not a check. For each check you keep, break the behavior once (comment out the fix, press the wrong key), see it fail, and say how in the report and in the README with the failing output committed. Known-useless ones to replace: the phone touch-scroll that sets `scrollTop = 90` itself (use real touch events via CDP `Input.dispatchTouchEvent` or Playwright touch emulation with a swipe gesture on the list, and read `scrollTop` from outside); the desktop wheel check that does `scrollTop += 20` (use a real `page.mouse.wheel` and wait for the scroll); the keyboard-scroll check that read 300 ms early (wait for the scroll to settle; SwiftShader is slow).
- **The input matrix is the ticket's whole list, run for real:** at each of the five beats, each input pressed *at that beat*: wheel forward, wheel back, swipe up, swipe down, Next, ArrowDown, ArrowRight, ArrowUp, ArrowLeft, Space, Page Down, Page Up, Esc, Skip. Put each press in a state of "being at beat N", assert the landing beat, return to beat N by a step you do not count, and print one row per (beat, input, landed). The earlier script alternated back and forward so its beat 4 forward cells were pressed at beat 3. Cells you cannot reach go unticked with the reason.
- Also from the ticket's list, each shot after the camera distance has been stable for 1 s: both fixture days, 1280 by 800 and 390 by 844, beats 1 to 5 and the end; a trackpad-like flick into beat 4; reload mid-tour; reduced motion at each size; no-WebGL; zero-NEO and stored day; the first step by itself seen at about 5 s and not after a click at 2 s; a NEO clicked during beat 2.
- Removed tests and assertions the reviews name come back (the Start-the-tour-again assertion; fix-gt01-2 order 8 test).
- `README.md` "What was not seen" is honest; an empty list is a claim.

## Environment facts

- In this worktree `npm run build` (Turbopack) fails on the symlinked `node_modules`; say so in one line. `npx next build --webpack` and `npx next dev --webpack -p 3041` work.
- The headless browser is software-rendered (SwiftShader) and slow: timing checks need waits on observed state (scroll settled, camera stable), not fixed short timers. Playwright's Chromium is under `~/.cache/ms-playwright/`.
- Shots and scripts stay in `docs/plans/guided-tour/runtime-checks/2026-12-07-ticket-01/`.

## Limits

- Edit only the ticket's "Files you own". If a fix needs a file you do not own (`NeoViewLayer.tsx`, `EarthPip.tsx`, `RulerLayer.tsx`, `TrackLayer.tsx`, `SceneCanvas.tsx`, `track.ts`, `space.ts`, `copy.ts`, `rulerController.ts`, the rock files), stop with `NEEDS builder gt01-fable: <file and why>`; no workaround that changes what they do.
- `./wf check` passing with the test count; commit on `replay-gt01-fable` when it passes, before the runtime checks, and again after them. Commit messages start with the ticket's name as its plan writes it. No push to master, no merge, no landing.
- `git --no-pager`. One shell command per call. At the end stop your dev server and browser and confirm port 3041 is free.

## Done

End with `DONE builder gt01-fable: <commit, test counts, runtime checks made and not made>` or `NEEDS builder gt01-fable: <question>`, then the Evidence section (each Runtime check item with its PNG and step, or "unticked: <reason>", and which of your checks you saw fail when the behavior was broken) and the Merge danger section.
