# Standards review: guided tour 01

Branch `guided-tour-01` at `9a3c93d` against `master` (code at `f9f4454`). Read through git, plus the branch's committed screenshots. No build, server or test run. The builder reports `./wf check` green (49 test files, 531 tests) at `1a68833`: quoted, not rerun.

**Result: does not pass.** 5 blocking, 9 non-blocking.

`standards.md` says VISION "Principles" holds no rule yet. That line is stale: `docs/VISION.md` has seven principles, and they are cited below as written rules.

## Blocking

### B1. The compressed view is shown with nothing saying so (written rule: VISION principle 2)

"Distances are drawn in true proportion, and compressed only where the page says so." The spec says the same of beat 3 (line 111) and of the phone's overview (lines 106, 281).

- `TourHud.tsx:260` and `:282` set `distanceMode` to 1.
- Every thing that says "compressed" (readout line, legend, distance control) is inside `SceneHud`, which returns `null` during the tour (`SceneHud.tsx:171`).
- `layoutLabeled` (`tourPlan.ts:164`) is read only by its own test. Nothing renders a label.
- Seen in `gt01-desktop-far-beat3-next.png`: NEOs at 105 lunar distances drawn just outside the Moon's orbit, with no word on screen.

Affects beat 3 on a far day (desktop) and beats 2 and 3 on a phone.

### B2. Beat 1's list cannot be scrolled, and on a phone most of it is hidden (written rule: VISION principle 4, "explained where it appears")

- `TourHud.tsx:420`: the window-level wheel handler calls `preventDefault` on every wheel event while the tour runs, including one over beat 1's `overflow-y-auto` block (`:605-606`). The wheel steps the tour instead of scrolling the list. Arrows, Space and Page Down are taken the same way.
- Desktop: `gt01-stored-day-beat1.png` shows 6 NEOs filling the block's height. A longer day pushes names, the Potentially hazardous explanation and "More about NEOs" out of reach of the wheel. No runtime fixture had more than 6.
- Phone: `max-h-[12rem]`. `gt01-phone-far-beat1.png` shows 2 of 4 NEOs, one with the gold dot, and **no explanation of it** and no NASA link. "and N more" can never be seen without scrolling. Whether a touch scroll inside the block works or steps the tour was not shown (the check dispatches swipes on `window`).

### B3. The Potentially hazardous sentence alarms (written rule: VISION principle 4, "Inform, don't alarm")

`copy.tour.ts:49`: "It describes the orbit, not **an immediate concern** on the day shown." A kid or a layman reads: a concern, just not yet. The ticket asked for the glossary's words ("not a danger on the day shown") and also banned "danger"; the builder resolved the clash alone with new wording. The app now says two different things: `terms.ts:32` (NEO panel) says "is not a danger on the day shown". Fix: use that sentence and strip the approved phrase before the banned-word check, as `NeoPanel.test.tsx:198` already does. It also drops the glossary's "and which is above a size threshold" (the ticket's example drops it too).

### B4. While a panel is open, the wheel reaches `master`'s zoom

`TourHud.tsx:417`: `if (phase === "held") return;` comes before `preventDefault`/`stopPropagation`, so the event goes on to `TrackLayer` (`scrollBy`) and moves the camera behind the panel; at beat 4 it also reaches `NeoViewLayer` and leaves the NEO view. Ticket item 5: "While the tour runs, `master`'s scroll [...] meanings are not reached." `tourInputOwner("held", "wheel")` already says `none`; the handler does not act on it. A fix must still let the open list scroll. No test covers the handler. Found by reading code, not run.

### B5. The runtime-check box is ticked for checks that were not made (written rule: `merge-danger.md`, "Say plainly what wasn't shown at runtime instead of leaving it out")

The ticked box asks for "a scroll, a swipe, Next, each arrow, Space, Page Down, Page Up, Esc and Skip" at each beat. `check.mjs`:

- never presses Space;
- never clicks Skip on desktop; the phone Skip click has no assertion;
- never tries "Start the tour again", beat 5 ending by itself, a drag or a pinch;
- tries each key at one or two beats only;
- never shows "ten names and N more".

README "What was not seen" lists none of these. Run them, or list them there and untick.

Checks in `check.mjs` that check less than their names say:

- Line 379, zero-NEO day: `afterBeat3.beat !== "rock"` also passes if Next does nothing. Assert `handover` or `ended`.
- Lines 88 and 272, "clears Earth disc": fixed numbers (300 px, 575 px), not a measurement of the disc as the ticket asks.
- Lines 117, 285, 296: wheel and swipe are dispatched on `window`, so they never exercise the path over the canvas or over beat 1's block, where B2 and B4 are.

It writes only inside its own `shots/` folder. Line 14 requires Playwright from an absolute path in the user's npx cache, in a public repo; it runs on one machine only.

## Non-blocking

1. **Tests that do not hold their code** (judgement).
   - "Next steps and Skip ends" calls `createTourButtonHandlers` (`TourHud.tsx:62`, exported only for the test). Delete both `onClick`s and it still passes.
   - No test covers the input listeners, the swipe rule (`SWIPE_THRESHOLD_PX` 24, `SWIPE_VERTICAL_RATIO` 1.2), or the effect that applies each beat to the controllers. `LIGHT_BEAT_DURATION_SEC` and `LIGHT_MOON_ONLY_DURATION_SEC` have no test.
   - The ticket's "the Scene state after [skip] equals where free exploration starts" has no test, though the box is ticked.
   - "reads nothing stored" compares two identical calls; it would pass if the plan read storage.
   - `showEarthLabel` (`tourVisibility.ts:58`) is tested but nothing reads it: `EarthPip` still shows "Earth (smaller than a pixel from here)" during the tour (`gt01-reduced-motion-desktop.png`).
2. **Changed tests.** None found loosened for live behavior. The two "6 seconds on load" tests in `trackController.test.ts` were replaced by 12-second ones, and opening assertions flipped, as the ticket's behavior requires. The ticket box says "changed and named"; Comments do not name them. New tests of the plan, controller, input, visibility and copy would fail without their modules.
3. **Dead code** (judgement, Speculative Generality; likely resume leftovers).
   - `SceneHud.tsx:117, 127, 132`: after `if (tourPhase !== "ended") return`, these three `tourInputOwner` checks can never return.
   - `opening.ts:40-49`: `_input` / `void _input`, `playPullback` always `false`, so the branch at `trackController.ts:259` is unreachable.
4. **Duplicated Code** (judgement). `TourHud.tsx:47-125` copies `usePhoneLayout`, `useTitleCardBottom`, `isEditable`, `OWN_SPACE_SELECTOR` and their constants from `SceneHud.tsx`. `useDevFixtureDay` (`SceneLoader.tsx:121`) is a third `?fixture=` loader, and sits outside what the ticket gave `SceneLoader.tsx` for.
5. **Visibility decided in two places** (judgement). `SceneLoader.tsx:327` hides ruler ring labels with its own beat test and a CSS attribute selector, not through `tourVisibility`.
6. **Screen reader** (spec lines 254, 292: "each read once").
   - The live region (`TourHud.tsx:541`) has its text when it mounts, which screen readers commonly do not announce, and the same text is in the visible section.
   - Beats 2, 3 and 5 announce nothing; beat 4's caption is inserted together with its live region.
   - Skip, and "Start the tour again", remove the focused button, dropping focus to the page.
   - Not heard with a screen reader by anyone.
7. **Words a visitor reads** (written rule: VISION principle 6, "Terms are explained where they appear"). "lunar distances" is in every beat 1 row and nothing on screen says what one is. Ticket tension 3 limits beat 1's lesson text, so this may be the user's call. The other new strings read plainly and use American spelling. The Next button reads aloud as "Next Scroll or press Next".
8. **Smaller behavior, read from code, not run.**
   - Beat layout changes set `distanceMode` at once, so NEOs jump rather than ease between true and compressed.
   - "View from here" in a panel opened during beats 1 to 3 closes the panel into a NEO view with no card and no Back to Earth until the next step.
9. **Re-renders** (judgement). `tick` emits on every frame, and `SceneView` subscribes (`SceneLoader.tsx:169`), so the whole page re-renders each frame through beat 1's 5 s wait and every timed beat.

## Keyboard, reduced motion, no WebGL

- Keyboard: Skip and Next are first after the title card; Tab does not step; Space on a focused button stays the button's. Problems: B2 and item 6.
- Reduced motion: no timed advance, no first step by itself, moves are cuts (code and controller tests). No issue found beyond B1 on the phone.
- No WebGL: heading, description and link head the list, no tour (code, one screenshot). No component test.

## Files owned

All 22 source files are in the ticket's "Files you own". None of `track.ts`, `TrackLayer.tsx`, `RulerLayer.tsx`, `NeoViewLayer.tsx`, `SceneCanvas.tsx`, `rulerController.ts`, `space.ts`, `copy.ts`, `neoView.test.ts` or the rock files changed.

## Merge danger

- **One-way door: none.** Agreed: no `NEXT_PUBLIC_` variable, no key, nothing newly stored, no deploy config; `git revert` undoes it.
- **Blast radius: every visitor.** The app has one screen, and this changes its first load, all wheel, touch and key input until the tour ends, which HUD parts show, and the shared track controller used afterwards.
- I saw only the brief's quote of the builder's report ("no one-way door"). I found no blast radius named in the ticket's Comments or the runtime README.
- Not shown, per the builder: `npm run build` (Turbopack) in that worktree; `next build --webpack` passed.
