# 15: Ticket 03's missing test net for the line's fit wiring, its standards notes, and More opening by itself after Skip on an iPad

Parent spec: [../spec.md](../spec.md) ("Free exploration"; `docs/VISION.md` principle 3). Filed from the last re-reviews of ticket 03 (`ad349c7`, fix round 5), read in the pc-coord6 report [../../../agents/handoffs/briefs-2026-12-09/pc-coord6-report.md](../../../agents/handoffs/briefs-2026-12-09/pc-coord6-report.md), section "guided-tour 03: what blocks it". Ticket 03 landed on `master` as `c941f2a` over the standards review's one blocking finding, on the user's decision (2026-12-09, about 11:25 EST): "Land 03 as is. File one ticket for the missing tests and the iPad Skip glitch. The behavior is checked in the browser; only the test safety net is missing." Detail beyond the report is in the two reviewers' sessions (`gt03-std5`, `gt03-spec5`); this ticket restates what a builder needs.

## What to build

The audience is the next agent who edits `DimLine.tsx`, and an iPad visitor.

1. **Guard the item 1 wiring with tests that run in `./wf check`, with no new dependency.** Item 1 is "the focus and fold are kept when the layout changes" (ticket 03 fix rounds 4 and 5). Its wiring is `commitLineFit` in `src/components/Scene/DimLine.tsx` and the effect that calls it. Seven mutations pass all 646 tests today; each must fail a test after this ticket:
   1. never setting `env.live.measured = true` (the test harness hides it with `live.measured ?? true`);
   2. `flush` as `(fn) => fn()` instead of `flushSync`;
   3. `place` always "other";
   4. `live.current.fold` never synced;
   5. `live: {...live.current}` (a copy instead of the live object);
   6. `fullLineWidth(row, false)` (the second argument flipped);
   7. removing `data-numbers-part="readout"` (read by `focusPlace`).

   The reviewer's way: a test where the second call after `measured: false` crosses the fold point; move the effect's body into a function that a test calls with fakes (the pattern `attachLineFit` and `commitLineFit` already use). Show each mutation failing by making it, running `./wf check`, and naming the test that failed, in Comments.
2. **Not-blocking standards notes of the same review.**
   - The test "measuring runs again whenever what the line holds changes" (`DimLine.effects.test.tsx`) only tells a mouse from a phone: with the effect's dependencies cut to `[touch]` (dropping `key`) it still passes. Make it fail on that.
   - Removing `scenePicks.noteDown(event.pointerType)` from `SceneLabels.tsx` `onDown` passes every test; only the runtime check's `phone-no-pointer-type` step guards it. Add a unit test.
   - Nit: the round 5 paragraph in the runtime check's README (`docs/plans/guided-tour/runtime-checks/2026-12-08-ticket-03/README.md`) repeats the "waits up to 5 s for the fold" sentence, and one copy is cut off ("all in :"). Cut the duplicate and finish or delete the stub.
3. **More opens by itself after Skip on a coarse pointer at 1024 px** (spec review non-blocking finding; an iPad in landscape). On the far day and the close day, after Skip the line goes full to compact while focus is on "Start the tour again", and that change is read as a change under the visitor, so More opens around the focused button. Nothing the visitor did caused it. The runtime check only tests Skip at 390 and 800 px. The spec reviewer's suggested fix: count a crossing of the fold point as the visitor's only when the width or a key press caused it, not a content change (the line's content changes when the tour ends). Screenshot: `/tmp/claude-1000/s/117544083258/scratchpad/chk/pshots/skip-1024-far-coarse-more-open-itself.png` (a reviewer's scratch folder, which may be gone; the finding stands without it). Add to the runtime check: Skip on a coarse pointer at 1024 px, both days, More stays closed and focus stays on "Start the tour again" or on More as ticket 03 words it.

**Blocked by:** None (ticket 03 is on `master`).

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Item 3 needs a browser, a coarse pointer (touch emulation) and the runtime check.

**Removes:** Nothing.

**Size:** S to M.

**Status:** ready-for-agent (built 2026-12-11 on branch `guided-tour-15`, not merged; reviews pending)

Builder: the Assignment's `claude` `opus` builder row (the same row built 03 and knows the file).

Files you own: `src/components/Scene/DimLine.tsx`, `DimLine.test.tsx`, `DimLine.effects.test.tsx`, `SceneLabels.tsx` and its pick test (`SceneLabels.pick.test.ts`), and `docs/plans/guided-tour/runtime-checks/2026-12-08-ticket-03/` (the README and `check.mjs`). Do not change the behavior ticket 03 landed except item 3's fix. No new dependency.

- [x] Tests first for each of the seven mutations, seen failing against the mutation (named in Comments) and passing on the real code.
- [x] The three item 2 notes closed, the two tests seen failing against their mutation.
- [x] Item 3: a failing runtime step first (Skip at 1024 px, coarse pointer, both days), then the fix; More stays closed; the full runtime run is all passed.
- [ ] `./wf check` passes.

## Comments

- 2026-12-09 (filed by the coordinator for the chief of staff, twenty-ninth session): the user's decision above is the reason this exists. Sources: the pc-coord6 report named at the top, itself written from the full reports of `gt03-std5` (standards re-review, done line 04:37: "3 findings (1 blocking: the item 1 wiring is unguarded ...) and 1 nit") and `gt03-spec5` (spec re-review, 05:25: "1 finding (non-blocking: More opens by itself after Skip on a coarse pointer at 1024 px)"). Not rerun by this session. Status is `ready-for-agent`: the three parts are each stated with their check; the user chose to have them filed together.
- 2026-12-09 (the chief of staff, thirtieth session, after landing ticket 02): one more small item for this ticket's runtime-check folder. 03's `check.mjs` has no label or output-path option, so a run against another branch (02's builder ran it on the rebased 02) writes over 03's committed `output.txt` and `shots/`; the builder restored them with `git checkout`. Give it a `--label` as 02's `check.mjs` has (pc-coord7 report, "03's runtime check on the rebased 02").
- 2026-12-11 (builder gt15, on the Mac mini, branch `guided-tour-15`): built. Notes:
  - **Item 1, how it is tested.** `DimLine.effects.test.tsx` now drives the component's own wiring with no DOM library. React's layout effects are recorded with their functions and committed as React would (the one with no dependencies after every render, the measuring when a dependency changed). Refs live across a mount and its re-renders. A test can set the value DimLine's fold and fit states show, and every set is recorded, with whether it came inside `flushSync` (`react-dom` is mocked). The measuring then runs against a small fake DOM (`El`, attribute selectors only) with a fake `ResizeObserver`. `focusPlace` is tested in `DimLine.test.tsx` against a tree built from `DimLineBar`'s own elements, so the `data-numbers-part` the bar draws is the one `focusPlace` reads. The effect's body stayed in the component: the tests run it, not a copy.
  - **Item 1 mutations.** Each was made, the unit suite run (`npx vitest run`, the test step of `./wf check`), and the file restored (832 tests; script outside the repo). Each failed:
    1. `live.measured` never set: 5 tests, among them `DimLine.test.tsx` "the line's measurements in a row, on one live object: ..." (the second call after `measured: false` crosses) and the effects test "wired: the slider held in Distance from Earth, ...".
    2. `flush` as `(fn) => fn()`: 4 effects tests, among them "wired: the slider held ..., in flushSync's commit".
    3. `place` always "other": "wired: the slider held in Distance from Earth ...".
    4. `live.current.fold` never synced: "wired: the fold read at the commit is the one last drawn (the light strip, ...)".
    5. `live: {...live.current}`: 3 effects tests, among them "wired: the slider held ...".
    6. `fullLineWidth(row, false)`: "wired: under a coarse pointer the full line's width is measured with its 44 px tap areas; ...".
    7. `data-numbers-part="readout"` removed: `DimLine.test.tsx` "where focus is, read from the line's own tree: ...".
  - **Item 2.**
    - The dependencies test now changes what the line holds with the same pointer (the day's stops). With the dependencies cut to `[touch]` it fails ("the measuring runs again whenever what the line holds changes", and the new settling test).
    - `attachRevealPointer` is exported. `SceneLabels.pick.test.ts` "the label layer hears every press's pointer type, ..." drives its `pointerdown` listener. With `noteDown` removed it fails.
    - The README's duplicate sentence and its cut-off stub ("all in :") are deleted.
  - **Item 3: the cause, seen in the browser.** After Skip at 1024 px on the close day (coarse pointer), the line is drawn and measured full while the tour's end is still settling the layout. About 0.9 s later the settling ends and the distance control mounts. The line no longer fits, and that measurement was read as a crossing under the visitor, with focus on "Start the tour again": More opened. The far day's line still fits at 1024 px with the control, so only the close day showed it on this machine.
  - **Item 3: the fix.** While the tour's end settles, and at the first measurement after it, the line is still finding its layout (`commitLineFit`: `measured` is set only when not settling). The measuring effect also depends on `settling`, so it measures once settled even when what the line holds is unchanged. Focus then goes to More through the existing "focus never sits on nothing" effect, as ticket 03 words it for Skip on the compact line. Mutations of the fix, each failing: `measured` set while settling (the effects settling test and `DimLine.test.tsx` "while the tour's end settles the layout, ..."), `settling` never synced, and `settling` dropped from the dependencies (each fails the effects settling test). That `DimLine.test.tsx` test was red before the fix.
  - **Item 3, runtime.** `check.mjs` has a new section, `skip-1024-coarse-{far,close}`: a touch context at 1024 by 768, Skip tapped, and every change of More, the layout and focus logged until rest. Before the fix it failed on the close day: `output-gt15-before.txt` shows More opening at 1151 ms, right after the settling ended. After the fix it passes both days. Full runs on the fixed code, with `--label`:
    - Run 1: 557 passed, 1 failed (its output not kept after the standards review). The failure was `phone close` "after Skip, focus is on something drawn in the line (More)". The check read focus in the frame it first entered the line, before the line moved it from "Start the tour again" (folded) to More. Rerun alone, both phone sections passed.
    - A change to the check, to be reviewed as one: it now waits up to 3 s for focus to be drawn as well (`inLine && drawn`), as the width sections already did. What it asserts is unchanged.
    - Run 2, every section: **558 passed, 0 failed** (`output-gt15.txt`).
    - Final run, after the reviews' trim and the rebase onto `origin/master`: **558 passed, 0 failed** (`output-gt15-final.txt`).
  - **`--label`.** `check.mjs --label=<x>` writes `output-<x>.txt` and `shots-<x>/`, so a run on another branch leaves the committed `output.txt` and `shots/` alone. This ticket's runs use it.
  - Decided without the user: the reviewer's suggested rule was "a crossing counts as the visitor's only when the width or a key press caused it". The build is narrower: it ignores only the content changes made by the tour's end settling. That was the one cause seen in the browser. A key press also changes what the line holds (PageDown to the Earth stop brings the note), and `cross-fold-*` needs that crossing to count. A rule built on "a key press since the last measurement" would hang on timing.
  - The Mac mini's worktree has `node_modules` as a symlink to the clone's. Turbopack refuses it ("Could not find the Next.js package"), so the dev server ran with `npx next dev --webpack -p 3044`.
