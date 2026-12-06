# Runs: connected-system

One dated `## ` entry per run that builds or waits, newest last, each with a `Models:` line ([models.md](../../agents/models.md)).

Wave 1 (tickets 01, 02, 03) was built in three Herdr panes on the main PC (`desktop-2o35kmv`), checked and reviewed by the previous session's coordinator, and landed one at a time by this Coordinator (a Claude Sonnet subagent of the chief of staff) with `./wf land`, which rebased, ran `./wf check` and pushed. The three touch disjoint files, so no conflict. The review output of that earlier coordinator was not kept: where a verdict below rests on its report (relayed by the chief of staff) and its briefs in `briefs-2026-12-06/cs-first-round/`, the entry says so. Baseline rule (`./wf baseline`, a throwaway worktree of `master`): `space.test.ts`, `track.test.ts` and `copy.test.ts` are new files, so with the branch's test file copied onto `master` the module is missing and the run fails (red); `terms.test.ts` is extended, so the branch's version copied onto `master` failed 3 assertions (`yardstick`, the term count, `lightTravelTime`). All pass on the branches.

## 2026-12-06: ticket 01, space module, landed

Landed on `master` at `6feab3d` (builder `e73fabb`) and pushed. Status stays `needs-info`: its one `Open question (user):` (the 4 px pixel floor) is open, and the plan check refuses `done` beside one; it was built on the stated default, a named constant (`MARKER_FLOOR_PX`, `MARKER_CAP_PX`).

Models: coordinator claude sonnet, builder claude sonnet (Herdr pane `cs01`), standards review agy gemini-4-hydrogen-medium, spec review agy gemini-4-hydrogen-medium (both started by this Coordinator in the builder's worktree, Herdr panes, `./wf dispatch --model`).

**Summary.** Pure `src/lib/scene/space.ts`: true layout, helpers (apparent size, light travel time), pixel floor 4 to 10 px, blend, two fixture days; the compressed layout moved out of `values.ts` with its exports kept. Nothing is wired into a component.

**Evidence.** `space.test.ts` (36 tests) fails on `master` (module missing) and passes on the branch; 44 tests in `src/lib/scene`; `./wf check` green in the builder and in `./wf land`. Both reviews read the diff and found nothing. Not shown: nothing renders, so no browser check.

**Merge danger.** Not a one-way door: pure module, `git revert` undoes it. Blast radius: nothing on screen yet.

## 2026-12-06: ticket 02, track module, landed

Landed on `master` at `d835442` (builder `a34c987` and fix `9a688bc`) and pushed. Status `done`: the user answered both its `Open question (user):` lines on 2026-12-06 with the recommended options (spec questions 2 and 3).

Models: coordinator claude sonnet, builder agy gemini-4-neon-medium (Herdr pane `cs02`), standards review claude sonnet, spec review claude sonnet (earlier coordinator, in Herdr panes; per its report, a spec re-review of `9a688bc` also on claude sonnet, no second standards review of the fix).

**Summary.** Pure `src/lib/scene/track.ts`: log track from Earth out, stops, NEO views, reduced-motion path, playback rate and easing, first-visit landing.

**Evidence.** `track.test.ts` (18 tests) fails on `master` (module missing) and passes on the branch; 102 tests in the builder's tree; `./wf check` green in the builder and in `./wf land`. One blocking review finding (a NEO view's near plane was nearer than the NEO, so it was clipped), fixed in `9a688bc` with a test that asserts near is below the stand-off and a `requiresLogDepth` flag; recorded under the ticket's Comments with two items left for ticket 05 (the NEO sits about 53 degrees off axis at a NEO view; two weak tests). Not shown: nothing renders.

**Merge danger.** Not a one-way door: pure module, `git revert` undoes it. Blast radius: nothing on screen yet.

## 2026-12-06: ticket 03, words, landed

Landed on `master` at `de5c7cd` (builder `164810a` and docs fix `be8cab9`) and pushed. Status stays `needs-info`: two `Open question (user):` lines (the distance control, the "worked from NASA's Miss distance" note) are open and were built on their stated defaults, each one named constant; the Earth-under-a-pixel line is answered.

Models: coordinator claude sonnet, builder claude sonnet (Herdr pane `cs03`), standards review agy gemini-4-hydrogen-medium, spec review agy gemini-4-hydrogen-medium (earlier coordinator's report; the one-word spelling fix was docs only and not re-reviewed).

**Summary.** `GLOSSARY.md` (six new entries; the Scene entry no longer says compressed distances are invented), the `lightTravelTime` term and a rewritten lunar-distance explanation in `src/lib/terms.ts`, and `src/lib/scene/copy.ts` with the legend, control, caption and number-line strings. The `lightTravelTime` link is NASA Space Place, "What Is a Light-Year?" (`https://spaceplace.nasa.gov/light-year/en/`, a light-year page: the closest confirmed NASA page; logged as a `Decided without the user:` line).

**Evidence.** `copy.test.ts` and the extended `terms.test.ts` fail on `master` and pass on the branch (103 tests in the builder's tree); `./wf check` green in the builder and in `./wf land`. The one review finding (British "travelled" in the Track entry) was fixed. Not shown: nothing renders.

**Merge danger.** Not a one-way door: words and copy constants, `git revert` undoes it. Blast radius: nothing on screen yet.
