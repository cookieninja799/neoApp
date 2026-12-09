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

**Status:** ready-for-agent

Builder: the Assignment's `claude` `opus` builder row (the same row built 03 and knows the file).

Files you own: `src/components/Scene/DimLine.tsx`, `DimLine.test.tsx`, `DimLine.effects.test.tsx`, `SceneLabels.tsx` and its pick test (`SceneLabels.pick.test.ts`), and `docs/plans/guided-tour/runtime-checks/2026-12-08-ticket-03/` (the README and `check.mjs`). Do not change the behavior ticket 03 landed except item 3's fix. No new dependency.

- [ ] Tests first for each of the seven mutations, seen failing against the mutation (named in Comments) and passing on the real code.
- [ ] The three item 2 notes closed, the two tests seen failing against their mutation.
- [ ] Item 3: a failing runtime step first (Skip at 1024 px, coarse pointer, both days), then the fix; More stays closed; the full runtime run is all passed.
- [ ] `./wf check` passes.

## Comments

- 2026-12-09 (filed by the coordinator for the chief of staff, twenty-ninth session): the user's decision above is the reason this exists. Sources: the pc-coord6 report named at the top, itself written from the full reports of `gt03-std5` (standards re-review, done line 04:37: "3 findings (1 blocking: the item 1 wiring is unguarded ...) and 1 nit") and `gt03-spec5` (spec re-review, 05:25: "1 finding (non-blocking: More opens by itself after Skip on a coarse pointer at 1024 px)"). Not rerun by this session. Status is `ready-for-agent`: the three parts are each stated with their check; the user chose to have them filed together.
- 2026-12-09 (the chief of staff, thirtieth session, after landing ticket 02): one more small item for this ticket's runtime-check folder. 03's `check.mjs` has no label or output-path option, so a run against another branch (02's builder ran it on the rebased 02) writes over 03's committed `output.txt` and `shots/`; the builder restored them with `git checkout`. Give it a `--label` as 02's `check.mjs` has (pc-coord7 report, "03's runtime check on the rebased 02").
