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

**Post-landing review (2026-12-06).** At the user's request, a fresh spec review and standards review of `d835442` (commits `9e59ca6` and `d835442`), because the first round's output was not kept and the fix had no second standards review. Models: coordinator claude sonnet, spec review claude sonnet, standards review claude sonnet (Herdr panes `rr02spec` and `rr02std`, `./wf dispatch --model sonnet`, review worktrees of `master`, removed after). Verdicts: spec review no blocking finding, 7 non-blocking; standards review 1 blocking, 10 non-blocking. The blocking finding, confirmed by the Coordinator against the code, is a test that cannot fail for the failure it names (`track.test.ts:501-520` bounds the NEO-view near plane by the stand-off, not by the rock's depth along the view axis of 1.4 radii); the module's behavior is right. Filed as a note on ticket 07 (it rewrites the NEO view pose and that test) and a line under ticket 02's Comments. Findings: `docs/agents/handoffs/briefs-2026-12-06/rereview-cs02-spec-findings.md`, `docs/agents/handoffs/briefs-2026-12-06/rereview-cs02-standards-findings.md`.

## 2026-12-06: ticket 03, words, landed

Landed on `master` at `de5c7cd` (builder `164810a` and docs fix `be8cab9`) and pushed. Status stays `needs-info`: two `Open question (user):` lines (the distance control, the "worked from NASA's Miss distance" note) are open and were built on their stated defaults, each one named constant; the Earth-under-a-pixel line is answered.

Models: coordinator claude sonnet, builder claude sonnet (Herdr pane `cs03`), standards review agy gemini-4-hydrogen-medium, spec review agy gemini-4-hydrogen-medium (earlier coordinator's report; the one-word spelling fix was docs only and not re-reviewed).

**Summary.** `GLOSSARY.md` (six new entries; the Scene entry no longer says compressed distances are invented), the `lightTravelTime` term and a rewritten lunar-distance explanation in `src/lib/terms.ts`, and `src/lib/scene/copy.ts` with the legend, control, caption and number-line strings. The `lightTravelTime` link is NASA Space Place, "What Is a Light-Year?" (`https://spaceplace.nasa.gov/light-year/en/`, a light-year page: the closest confirmed NASA page; logged as a `Decided without the user:` line).

**Evidence.** `copy.test.ts` and the extended `terms.test.ts` fail on `master` and pass on the branch (103 tests in the builder's tree); `./wf check` green in the builder and in `./wf land`. The one review finding (British "travelled" in the Track entry) was fixed. Not shown: nothing renders.

**Merge danger.** Not a one-way door: words and copy constants, `git revert` undoes it. Blast radius: nothing on screen yet.

**Post-landing review (2026-12-06).** At the user's request, a fresh spec review and standards review of `de5c7cd` (commits `b31b8c0` and `de5c7cd`), because the first round's output was not kept. Models: coordinator claude sonnet, spec review agy gemini-4-hydrogen-medium, standards review agy gemini-4-hydrogen-medium (Herdr panes `rr03spec` and `rr03std`, `./wf dispatch --model`; both first dispatches came back `unconfirmed` and took their brief on `--resume` with `--model`; review worktrees of `master`, removed after). Verdicts: spec review no blocking finding, 2 non-blocking; standards review no blocking finding, 3 non-blocking. Nothing filed as a ticket; the non-blocking items are listed under ticket 03's Comments. Findings: `docs/agents/handoffs/briefs-2026-12-06/rereview-cs03-spec-findings.md`, `docs/agents/handoffs/briefs-2026-12-06/rereview-cs03-standards-findings.md`.

## 2026-12-06: ticket 11, text equivalents, landed

Landed on `master` at `a52fe87` (builder `76bde15`, rebased by `./wf land`) and pushed. Status `done`. Built on the main PC in a Herdr pane in parallel with ticket 04 (another coordinator) and scene-rebuild 12; no shared file.

Models: coordinator claude-sonnet-5-5 (chief of staff's subagent), builder claude sonnet (Herdr pane `cs11`, lane A, `--model sonnet`), spec review agy gemini-4-hydrogen-medium, standards review agy gemini-4-hydrogen-medium (Herdr panes `rv-cs11-spec`, `rv-cs11-std`, `--model`, each in a throwaway worktree reading the branch with git).

**Summary.** New pure `src/lib/derived-lines.ts`: one formatter gives the light-travel-time line ("light takes 2 min 14 s to reach it") and Earth's apparent size line, both tagged `NASA` with "worked from NASA's Miss distance", plus the far-day lead. `AccessibleNeoList.tsx` and `NeoPanel.tsx` render them from it (the panel adds an in-place "What is light travel time?" note). The no-WebGL fallback sentence, "Distances are given in numbers here because the picture is unavailable.", is added inside `AccessibleNeoList.tsx`, so `SceneLoader.tsx` is untouched. The `lightTravelTime` term now links to the science.nasa.gov Webb explainer, with the JPL Horizons manual page as a small "More detail" link after it.

**Evidence.** Baseline (`./wf baseline` with the branch's four test files copied onto `master`, the wrapper trick above): `derived-lines.test.ts`, the list and panel tests fail on `master` (module missing) and the extended `terms.test.ts` fails 1 assertion (the link); all pass on the branch, 184 tests in 15 files; `./wf check` green in the builder and in `./wf land`. The builder says the formatter's own tests were not seen failing first; the baseline run shows they fail on `master`. Reviews: spec and standards, no findings (both on a Google row reading an Anthropic build; the standards review is not independent of the spec one: same model). Runtime check by the coordinator, headless Chromium (Playwright's cached build driven with `playwright-core`, script `docs/plans/connected-system/runtime-checks/2026-12-06-ticket-11/rc.mjs`), dev server on the branch, a live NASA day (4 NEOs, all beyond 100 lunar distances, so the far-day lead showed): desktop 1280x800 and phone 390x844 with WebGL (SwiftShader), and desktop with WebGL off. No console errors in any. Screenshots in `docs/plans/connected-system/runtime-checks/2026-12-06-ticket-11/`: `desktop-2-list.png`, `desktop-3-panel.png`, `desktop-4-panel-term.png`, `phone-2-list.png`, `phone-3-panel.png`, `phone-4-panel-term.png`, `nowebgl-2-list.png` (and `-1-page.png` of each). Looked at them: the list and panel show both lines with the `NASA` tag and the note; "104.59 lunar distances" gives "2 min 14 s" (40,223,012 km / 299,792 km/s = 134 s, correct) and 0.018 degrees, about 1/29th of the Moon; the fallback shows the added sentence and the far-day lead. Both new links return HTTP 200 (`curl -L`, 2026-12-06), and the term's two anchors in the rendered panel carry exactly those addresses. Not shown: a day with a nearer NEO in a browser (the far-day lead is the only lead shown; the near-day branch is a unit test), real touch events, a screen reader.

**Merge danger.** Not a one-way door: `git revert a52fe87` undoes it. Blast radius: the list, the panel and the no-WebGL fallback on `/`. No host is linked.

Left open: the panel on a phone still covers the Scene and its "Open panel" button is under 44 px (scene-rebuild 12's comment lists these; they wait for the wiring). Decided without the user (builder): the fallback sentence's wording and the far-day lead's wording, under the ticket's Comments.

Friction: an `agy` pane in a worktree the run did not make stops on a trust dialog that only the user may answer, so the two `agy` reviews ran in throwaway worktrees (`--worktree rv-...`, trust answered by dispatch) reading the builder's branch with git; reviewers started with dispatch open in the focused tab and were moved into the lane's tab afterwards. The findings files were written in each reviewer's own worktree and copied to the main checkout by hand.

## 2026-12-06: ticket 04, the Scene in true proportion, landed

Landed on `master` at `0c95dac` (builder `c77c4ce` and a spec-table row fix `4272660`, rebased by the builder and again by `./wf land`) and pushed, on the user's yes at about 19:20 EST. Status `done`. Built on the main PC in a Herdr pane in parallel with ticket 11.

Models: coordinator claude sonnet (Herdr pane `pc-coord`, `supervised`; earlier coordinators, also claude sonnet, ran the reviews and the first browser check), builder claude sonnet (pane `cs04`), standards review agy gemini-4-hydrogen-medium (pane `cs04-std`), spec review agy gemini-4-hydrogen-medium (pane `cs04-spec`), Google reading an Anthropic build.

**Summary.** The Scene draws distances in true proportion: logarithmic depth buffer (near 0.05, far 1e6), Earth, the Moon's orbit at 60.336 Earth radii, every NEO at Miss distance times 60.336 as a screen-space marker of 4 to 10 px with a 24 px pick target, a gold ring for Potentially hazardous, an Earth pip with its label under a pixel, a camera-attached starfield, five empty layer stubs, `SceneLegend.tsx` with the true-proportion line tagged DRAWN, and a pure `sceneFraming.ts` replacing `cameraFit.ts`.

**Evidence.** Baseline (`./wf baseline` with the branch's new test files copied onto `master`): `sceneFraming.test.ts` and `SceneLegend.test.tsx` fail (module missing) and `copy.test.ts` fails on the "a pip" wording; all pass on the branch, 203 tests in 18 files; `./wf check` green in the builder (twice) and in `./wf land`. Reviews: spec none, standards 0 blocking and 4 non-blocking, left as they are (under the ticket's Comments). Runtime check by the builder and again by the coordinator, headless Chromium with software GL: no console errors, log depth on, all 4 fixture NEOs visible on both days at both sizes, Earth a labeled pip, floating-origin test found no jitter. Screenshots in `docs/plans/connected-system/runtime-checks/2026-12-06-ticket-04/`; the coordinator looked at two of the four, the earlier coordinator at all. Not shown: a real phone or GPU (22.3 and 17.4 fps in software GL), reduced motion, a NEO mesh at the default framing.

**Merge danger.** Not a one-way door: no deploy, key, secret or history change; `git revert 0c95dac` undoes it. Blast radius: the Scene on `/`, and tickets 05 to 10, which edit the files this ticket created.

Friction: `./wf dispatch --resume cs04 builder` labeled the Claude pane with the default builder row's model (`gemini-4-neon-medium`); no Neon agent started, and the label was corrected by hand.

## 2026-12-06: ticket 05, one camera track in the Scene, landed

Landed on `master` at `7d87250` (builder `83caee8`, a coordinator note `99ea803`, rebased by the builder and again by `./wf land`) and pushed, on the user's yes at 20:10 EST. Status `done`. Built on the main PC in a Herdr pane in parallel with tickets 08 and 09 (different files).

Models: coordinator claude sonnet (pane `pc-coord`, `supervised`), builder claude sonnet (pane `cs05`, lane A), spec review agy gemini-4-hydrogen-medium (pane `cs05-spec`), standards review agy gemini-4-hydrogen-medium (pane `cs05-std`), Google reading an Anthropic build.

**Summary.** The Scene moves on one camera track: adapter from `space.ts` to the track input, a shared Scene state store with all four fields, the track layer (wheel, pinch, slider, Space, `[`, `]`, `Esc`), a readout with a labeled slider and stop buttons, the opening pull-back with Skip (once per session, 4.7 to 5.4 s measured), reduced-motion landing, `SceneHud.tsx` with three empty slots, `copy.opening.ts`. Ticket 04's temporary framing function is removed.

**Evidence.** Baseline (`./wf baseline`, the six new test files copied onto `master`): all six fail (modules missing); 259 tests in 23 files pass on the branch; `./wf check` green in the builder (twice) and in `./wf land`. Reviews: spec passes, no findings; standards 0 blocking, 3 non-blocking (`0.01` literal that should be `AT_STOP_TOLERANCE`, bracketing-stops code duplicated in `opening.ts` and `readout.ts`, stop buttons 36 px and slider 32 px tall on a phone), left as they are. Runtime check by the builder in headless Chromium; the coordinator looked at `desktop-far-1-opening.png` and `phone-far-3-today.png` (Skip, readout, slider and stops show; all fixture NEOs in frame; Earth a labeled pip on the far day) and did not re-run the script after the rebase. Screenshots in `docs/plans/connected-system/runtime-checks/2026-12-06-ticket-05/`. Not shown: a real phone or GPU, real touch pinch, a screen reader.

**Merge danger.** Not a one-way door: no deploy, key, secret or history change; `git revert 7d87250` undoes it. Blast radius: camera movement and the readout on `/`; tickets 06, 07 and 10 build on its state module and HUD slots.

Layout note: on a 390x844 phone the readout and legend take the lower 40% of the screen; on desktop the readout overlaps Earth's bottom edge by about 10 px in the opening frame.

## 2026-12-06: ticket 08, art: Earth, sky and desktop bloom, landed

Landed on `master` at `12dc948` (builder `2f3f321`, a coordinator note, a spec-table row fix `c50e9b5`, rebased by the builder and again by `./wf land`) and pushed, on the user's yes at 20:10 EST. Status `done`. Built in parallel with 05 and 09 (different files).

Models: coordinator claude sonnet (pane `pc-coord`, `supervised`), builder claude sonnet (pane `cs08`, lane B), spec review agy gemini-4-hydrogen-medium (`cs08-spec`), standards review agy gemini-4-hydrogen-medium (`cs08-std`), Google reading an Anthropic build.

**Summary.** `Earth.tsx` gets a lit day and night edge and an atmosphere rim (custom shaders with the four log-depth chunks); `Starfield.tsx` a richer camera-attached field (900 stars on phones, 2600 on desktop, a faint band); the effects layer runs selective bloom on desktop only (skipped entirely on phones and under reduced motion), and the sky tint hook (`sky.ts`, defaulting to today's colors) is ready for scene-rebuild 17. No data-driven value changed (grep clean).

**Evidence.** Baseline (`sky.test.ts` and `toneCompensation.test.ts` copied onto `master`): both fail (modules missing); 271 tests in 25 files pass on the rebased branch in `./wf land`; `./wf check` green. Reviews: spec passes, no findings; standards 0 blocking, 4 non-blocking, left as they are (per-frame ACES solve with array allocations in `EffectsLayer.tsx` on desktop, `det3` duplication, duplicated sun-direction and tint constants and now-unused `STAR_*`/`EARTH_*` in `constants.ts`, a weak band assertion). Bloom works with the logarithmic depth buffer per the builder (zero console errors at five camera distances on both days). Phone frame rate 14.2 to 31.9 fps in software GL against ticket 04's 22.3 and 17.4. The coordinator looked at `desktop-far-close-earth.png` and `phone-close-today.png`; after the rebase only the builder re-looked, at desktop on the close day (the Earth stop shows the lit side, rim and stars; no console errors); phone width, reduced motion and the far day were not re-seen. Note: the committed `rc.mjs` camera moves no longer stick since ticket 05's track owns the camera; its close-earth and terminator shots predate the rebase. Not shown: a real phone or GPU.

**Merge danger.** Not a one-way door: `git revert 12dc948` undoes it. Blast radius: Earth, sky and the effects layer on `/`.

## 2026-12-06: ticket 09, art: rocky NEO shapes and trails, landed

Landed on `master` at `1a2d867` (builder `c29281e`, a coordinator note, rebased by the builder as `ab8bc7f` and again by `./wf land`) and pushed, on the user's yes at 20:10 EST. Status `done`. Built in parallel with 05 and 08 (different files).

Models: coordinator claude sonnet (pane `pc-coord`, `supervised`), builder claude sonnet (pane `cs09`, lane C), spec review agy gemini-4-hydrogen-medium (`cs09-spec`), standards review agy gemini-4-hydrogen-medium (`cs09-std`), Google reading an Anthropic build.

**Summary.** New `RockyNeo.tsx` and `rockGeometry.ts` (a faceted rock from a hash of the NASA id, vertices between 0.6 and 1.3 of the true radius, low subdivision on phones, the hazardous variant with big flat facets, no red, no pulse), `NeoTrail.tsx` and `trailGeometry.ts` (a short soft trail 24 to 64 CSS pixels long, rising with NASA relative speed, along an invented direction sideways to the Earth line, not pickable, static on phones and under reduced motion), a trails line in `SceneLegend.tsx` tagged `drawn` from `copy.trails.ts`. `NeoObject.tsx` only mounts them.

**Evidence.** Baseline (`rockGeometry.test.ts`, `trailGeometry.test.ts`, `copy.trails.test.ts` and the extended `SceneLegend.test.tsx` copied onto `master`): all four fail; 292 tests in 28 files pass on the rebased branch in `./wf land`; `./wf check` green. Reviews: spec no blocking finding; standards 0 blocking, 3 non-blocking, left as they are (a fade texture built per NEO that duplicates `markerTextures.ts`, the `pxToScale` formula duplicated in `NeoTrail` and `NeoObject`, unnamed tuning constants in `rockGeometry.ts`, `RockyNeo.tsx` and `NeoTrail.tsx`). The coordinator looked at `desktop-far-today.png` and `phone-far-today.png`: four markers with short trails, one gold ring, Earth a labeled pip, trails line in the legend, no trail reads as a prediction; after the rebase the builder re-looked at one fixture day (trails and markers show with 05's camera and 08's art). Not shown: a real phone or GPU, touch picking.

**For the user.** At the shipped near plane (0.05) no real NEO's rock outgrows its marker, so users see a marker and a trail only until a later camera lowers `near` (ticket 06 or 07); the rocks were seen only in near shots with `near` lowered by hand. They look pale under today's lights. `MOON_ORBIT_LABEL` in `src/lib/neo/overlay.ts` is still wrong beside the legend (ticket 10 has it noted).

**Merge danger.** Not a one-way door: `git revert 1a2d867` undoes it. Blast radius: NEO markers and the legend on `/`. A stray unsent line in the builder's input box ("start the reviews", later "Land it on master") was cleared each time and never sent. `./wf pull` refused on a diverged master; `git pull --rebase origin master` then `./wf push` fixed it.

## 2026-12-06: ticket 10, the compressed view as a named mode, landed

Landed on `master` at `ec54540` (builder `6ec355e`, rebased by the builder as `4e6e501`, then by `./wf land`) and pushed, on the user's yes at 20:18 EST (relayed by the chief of staff). Status `done`.

Models: coordinator claude sonnet (pane `pc-coord2`, `supervised`; the earlier coordinator `pc-coord` took 10 through build, reviews and baseline), builder claude sonnet (pane `cs10`, lane F), spec review agy gemini-4-hydrogen-medium (`cs10-spec`), standards review agy gemini-4-hydrogen-medium (`cs10-std`), Google reading an Anthropic build.

**Summary.** A named True and Compressed distance control (`DistanceModeControl.tsx`, `DistanceModeLayer.tsx`, `compressedFit.ts`) that blends the layout, labels the compressed picture as drawn in the legend and readout, defaults by tier until the visitor chooses and then persists in `sessionStorage`. Earth keeps 15 to 16 percent of the shorter side in the compressed overview.

**Evidence.** Baseline (the four new test files copied onto `master`): all four fail there. `./wf check` green in `./wf land`: 320 tests in 31 files, build ok. Reviews: spec no blocking finding, 4 non-blocking; standards 0 blocking, 4 non-blocking judgement calls, left unfixed (a 36px phone touch target on the radio labels, an unused import `compressedPlacement`, helpers exported from `compressedFit.ts`, duplicated magic numbers). Earth was 16.0 percent of the shorter side on desktop and 15.5 percent on the phone against the 15 percent target. The coordinator looked at `desktop-close-earth-stop-control-compressed.png` (1280x800) and `phone-far-today-compressed.png` (390x844): the control reads, Earth is a clear disc, the Moon's orbit ring is labeled. On the phone the legend sits over the bottom of the track readout and clips the stop buttons; ticket 16 (phone Key button) is the planned fix.

**For the user.** `TrackReadout.tsx` was edited outside the ticket's ownership list so the readout can say "compressed" and name the rings; it is a 20-line conditional. The control shows at Earth and NEO views too, not only at the overview (the spec says the overview); the spec review asked for this call. `DistanceModeLayer.tsx` blends with a tightened compressed curve instead of `space.ts` `blendedDistance` so Earth can reach 15 percent. `MOON_ORBIT_LABEL` ("to scale of nothing else") is still shown in the legend and is ticket 12's.

**Merge danger.** Not a one-way door: `git revert ec54540` undoes it. Blast radius: the Scene readout, legend and distance layout on `/`.

## 2026-12-06: ticket 07, the view from a NEO, landed

Landed on `master` at `32c104a` (builder `f224d6a`, rebased by the builder as `82e50de`, then by `./wf land`) and pushed, on the user's yes at 20:18 EST (relayed by the chief of staff). Status `done`.

Models: coordinator claude sonnet (pane `pc-coord2`, `supervised`; `pc-coord` took 07 through build and reviews), builder claude sonnet (pane `cs07`, lane E), spec review agy gemini-4-hydrogen-medium (`cs07-spec`), standards review agy gemini-4-hydrogen-medium (`cs07-std`), Google reading an Anthropic build.

**Summary.** "View from here" moves the camera beside a NEO: `neoView.ts`, `neoViewControl.ts`, `copy.view.ts`, the NEO pose in `track.ts` (rock in frame at about a third of the shorter side, look axis near the rock, `near` below the rock's front), `NeoViewLayer.tsx` (drawn rock at a viewing scale, Earth and the Moon at true apparent size, an Earth edge marker tagged drawn), `NeoViewHud.tsx` (caption, pill, Previous and Next NEO, Back to Earth), `NeoPanel.tsx` (the one button). Carried items from ticket 02's re-review are fixed in `track.test.ts`.

**Evidence.** Baseline (the five test files copied onto `master`): `copy.view`, `neoView`, `neoViewControl` and `NeoPanel` fail to load, six `track.test.ts` tests fail; 351 tests in 34 files pass on the rebased branch in `./wf check` and `./wf land`, build ok. Reviews: spec passes; standards 0 blocking, 1 important (per-frame allocations and layout reads in `NeoViewLayer` `useFrame`: no written rule, left as a later cleanup), 3 minor (an `aria-label` on a div with no role, a `<summary>` without a focus ring, an uncleared timeout), 1 duplicated camera-basis helper. The coordinator looked at `desktop-far-neo-view.png` (1280x800) and `phone-far-neo-view.png` (390x844): the rock fills about a third of the shorter side, the Earth edge marker says 56 degrees toward the left, the HUD reads, Distances control present. The HUD card covers the bottom of the rock (about 8 percent on desktop, 15 percent on the phone; the builder said more). The close day was read from script output only.

**For the user.** The HUD covers the rock's lower edge. On the phone the Distances control highlights Compressed while the legend and the NEO view are in true proportion (ticket 10's control shows at NEO views). The legend overlaps the stop buttons on the phone (ticket 16).

**Merge danger.** Not a one-way door: `git revert 32c104a` undoes it. Blast radius: the NEO panel button, the camera at a NEO and its HUD on `/`.

## 2026-12-06: ticket 06, the light ruler, landed

Landed on `master` at `e22d162` (builder `e8dc65d`, rebased as `9e73c59`) and pushed, at 9:22 PM EST, on the user's yes at 20:18 EST. Status `done`.

Models: coordinator Claude Sonnet 5.5 (pane `pc-coord2`, `supervised`), builder Claude Sonnet (pane `cs06`), spec review agy gemini-4-hydrogen-medium, standards review agy gemini-4-hydrogen-medium, Google reading an Anthropic build.

**Summary.** The light ruler on the track: rates, clock, light pulse, ring labels and arrival markers (`ruler.ts`, `copy.ruler.ts`, `rulerController.ts` and the ruler UI). The ruler stands down in a NEO view.

**Evidence.** Baseline: the three new test files (`ruler.test.ts`, `copy.ruler.test.ts`, `rulerController.test.ts`) fail on `master` and pass on the branch. `./wf check` green on the land branch: 389 tests, build ok. Reviews: spec 1 deviation, non-blocking (`sceneStore.playbackRate` is not used; the builder kept its own multiple because `trackController` divides stop-to-stop move durations by it); standards 0 blocking, non-blocking per-frame allocations and layout reads noted as a later cleanup. The coordinator looked at screenshots at 1280x800 and 390x844 (far fixture day only): the ruler reads fine; one phone defect, the "10 lunar distances" label is overlapped by the "View from a NEO" select (non-blocking, ticket 16's HUD layout). Not shown: the close day, a real phone or GPU.

**For the user.** Builder findings not fixed: on phones the compressed default hides the pulse and labels until True is picked; the phone legend covers the readout stop buttons (ticket 16).

**Merge danger.** Not a one-way door: UI only, none of the one-way doors apply; `git revert e22d162` undoes it. Blast radius: the Scene ruler, readout and HUD on `/`.

## 2026-12-06: ticket 12, wording fixes, landed

Landed on `master` at `c450cb0` (builder `f1977eb`, rebased as `83c5b44`) and pushed, at about 9:25 PM EST, with the user's yes relayed by the chief of staff. Status `done`.

Models: coordinator Claude Sonnet 5.5 (pane `pc-coord2`, `supervised`), builder Claude Sonnet (pane `cs12`), spec review agy gemini-4-hydrogen-medium, standards review agy gemini-4-hydrogen-medium, Google reading an Anthropic build.

**Summary.** Wording fixes nobody owns (the Moon label, "1 times", "NaN km", "not to scale", "Close to Earth"): strings only, in `overlay.ts`, `copy.ts`, `terms.ts` and `copy.opening.ts` with their tests.

**Evidence.** Baseline: five tests fail on `master` (in `overlay.test.ts`, `copy.test.ts`, `readout.test.ts` and `terms.test.ts`) and pass on the branch. `./wf check` green on the land branch: 353 tests, build ok. Reviews: spec 0 blocking; standards 0 blocking, non-blocking: `formatKilometers` is unguarded elsewhere. No browser check (wording only).

**For the user.** Nothing new. `formatKilometers` is still unguarded in other callers (non-blocking, not fixed here).

**Merge danger.** Not a one-way door: strings only, none of the one-way doors apply; `git revert c450cb0` undoes it. Blast radius: the Scene's labels and sentences on `/`.

## 2026-12-06: chores 01, `npm audit fix`, landed

Landed on `master` at `f35010b` (builder `a9a3d4a`, rebased, then `e367ebb` with the spec table row) and pushed, at about 9:25 PM EST, with the user's yes relayed by the chief of staff. Status `done`. The chores plan has no RUNS file, so the entry is here.

Models: coordinator Claude Sonnet 5.5 (pane `pc-coord2`, `supervised`), builder Claude Sonnet (pane `ch01`), spec review agy gemini-4-hydrogen-medium, standards review agy gemini-4-hydrogen-medium, Google reading an Anthropic build.

**Summary.** `npm audit fix` without `--force`: 7 findings (4 high, 3 moderate) cleared, `npm audit` now reports 0 vulnerabilities. `package.json` unchanged; only `package-lock.json` changed.

**Evidence.** No new test, so no baseline (a chore with no behavior change). `./wf check` green on the land branch: 351 tests, build ok; 0 vulnerabilities. Reviews: both 0 blocking. The spec review named what `package-lock.json` lost: about 530 lines, 27 transitive packages, mostly the `glob@10` tree dropped when `sucrase` went from 3.35.0 to 3.35.1; nothing was downgraded; every resolved host is `registry.npmjs.org`. Non-blocking: the ticket's Comments said `brace-expansion` 2.1.8 where the lockfile has 5.1.2 under `typescript-estree` (the builder was told to fix it; `f95ddde` corrected it). No browser check (no screen changed).

**For the user.** Nothing outstanding.

**Merge danger.** Lockfile change, no deploy: `git revert f35010b` undoes it. Blast radius: the dependency tree for `npm ci`.

## 2026-12-06: ticket 13, the pull-back on every load, landed

Landed on `master` at `94b26ae` (builder `68c62b7`, rebased as `da8a481`; the rebase needed one compile fix after ticket 10) and pushed, at about 9:38 PM EST, on the user's yes ("yes land 13 when reviews pass"). Status `done`.

Models: coordinator Claude Sonnet 5.5 (pane `pc-coord2`, `supervised`), builder Claude Sonnet (pane `cs13`), spec review agy gemini-4-hydrogen-medium, standards review agy gemini-4-hydrogen-medium, Google reading an Anthropic build.

**Summary.** The opening pull-back plays on every page load: the `seenThisSession` flag is removed, so only reduced motion opens on Today, still.

**Evidence.** Baseline: the new tests cannot fail at runtime on `master` (the change removes the `seenThisSession` flag); they fail the type-check on `master` (`seenThisSession` is required in `OpeningInput`, 6 errors in `trackController.test.ts`). Accepted as baseline seen. `./wf check` green on the land branch: 388 tests, build ok. Reviews: spec passes; standards no findings. Browser check after the rebase (far fixture day, 1280x800 and 390x844, screenshots looked at via a Sonnet subagent): first load and reload both open near Earth with Skip, pull back in about 5.1 to 5.9 s and end on Today with NEOs in frame; reduced motion lands on Today with no Skip; `sessionStorage` is empty after a reload. Not seen: the close-pass day after the rebase.

**For the user.** Other defects seen in the shots belong to other tickets: panels cover Earth; the phone legend covers the stop buttons (ticket 16); the NEO select overlaps labels; the phone compressed mode is inconsistent with the legend text (ticket 18).

**Merge danger.** Not a one-way door: UI and pure logic, none of the one-way doors apply; `git revert 94b26ae` undoes it. Blast radius: the opening camera on `/`.

## 2026-12-06: ticket 18, the rock clear of the card at a NEO view, and a Distances control that shows what is drawn, landed

Landed on `master` at `78def95` (built at `91f27ae`, rebased on `7683e31`), at about 10:15 PM EST. Status `done`.

Models: coordinator Claude Sonnet (pane `pc-coord2`, `supervised`), builder Claude Sonnet 5.5 (the Assignment's claude sonnet builder row, pane `cs18`), spec review agy gemini-4-hydrogen-medium, standards review agy gemini-4-hydrogen-medium, Google reading an Anthropic build.

**Summary.** At a NEO view the rock sits clear of the card, and the Distances control shows what is drawn (it agrees with the legend).

**Evidence.** Baseline: the 4 new or changed test files (`DistanceModeControl.test.tsx`, `NeoViewHud.test.tsx`, `compressedFit.test.ts`, `track.test.ts`) fail on `master` (12 tests). `./wf check` green on the rebased branch: 406 tests, production build ok. Reviews: spec passes, 0 blocking; non-blocking: the rock is about 0.27 of the shorter side on desktop and 0.21 on the phone, not a third, because `NEO_VIEW_ROCK_REACH` is 1.25 (the builder logged this as `Decided without the user:`; the review says it should go to the user, who may prefer 1/3 on desktop); the toggle's click, Enter and Space were verified only in the browser, not in unit tests. Standards: 0 blocking, 1 non-blocking (the brittle `BUTTON_CLASS.replace("sm:min-h-8","sm:min-h-11")` in `NeoViewHud.tsx`; it cites no written rule). Screenshots at 1280x800 and 390x844 on both fixture days, toggle closed and open, were looked at by a Sonnet subagent, not by the coordinator: the rock is whole and above the card in all 8, the card is the same height closed and open, the drawn tags are visible closed, and the control agrees with the legend in every shot of the control sequence.

**For the user.** Open: your choice on the rock reach (about 0.27 of the shorter side on desktop now; 1/3 is possible). An unsent line, "keep the larger rock, set the reach to 1", was in the builder's input box; it was not sent and its author is unknown. The phone legend covering the stop buttons is ticket 16's known defect.

**Merge danger.** Not a one-way door: UI only; `git revert 78def95` undoes it. Blast radius: the NEO view HUD, the camera framing at a NEO and the Distances control on `/`.

## 2026-12-06: ticket 14, names in the Scene: NEO labels, Earth and the Moon, landed

Landed on `master` at `1763ce8` (5 commits rebased), at about 10:27 PM EST. Status `done`.

Models: builder Claude Opus (the Assignment's claude opus builder row, pane `cs14`, `trusted`), spec review agy gemini-4-hydrogen-medium, standards review agy gemini-4-hydrogen-medium, Google reading an Anthropic build.

**Summary.** The Scene now names what it shows: NEO labels with a pure layout, Earth's and the Moon's labels, ticket 06's light time stacked under each name, labels kept off the page's panels, and ring captions that give way through a tested pure rule.

**Evidence.** Baseline: 3 test files (`copy.labels.test.ts`, `labelLayout.test.ts`, `copy.test.ts`) fail on `master`. `./wf check` green on the landing branch: 441 tests. Reviews: spec passes and standards passes, both with no blocking findings. One fix round, done by the same builder: the Moon-stop ring caption overlap (`b7e7104` before the rebase). Browser check at 1280x800 and 390x844 done. Not seen: the phone Today stop shows no labels with motion on; panels cover the scene (both owned by tickets 16 and 18); the close-pass NEO is uncounted at Today; ticket 06's ring captions overlap on the real-day opening frame.

**Merge danger.** Not a one-way door: UI and pure logic; `git revert` of the 5 commits (tip `1763ce8`) undoes it. Blast radius: the labels in the Scene on `/`.

## 2026-12-07: ticket 15, the opening and the camera path, landed

Landed on `master` at `afc4807` (2 commits: the build, and the fix "leaving a NEO view is not a drag") and pushed, with the user's yes relayed by the chief of staff at 19:31 EST.

Models: coordinator claude sonnet (`pc-coord3`), builder claude opus (Herdr pane `cs15`), standards review agy gemini-4-hydrogen-medium, spec review agy gemini-4-hydrogen-medium, review of the fix commit agy gemini-4-hydrogen-medium (spec axis, standards checked in the same brief).

**Summary.** The Earth stop opens with Earth large (about 80% of the shorter side), the camera rises along the pull-back to Today's angle, the ring fades in, and a visitor's drag is kept; leaving a NEO view returns to the track's angle.

**Evidence.** Baseline: the build's 3 test files (12 tests) fail on `master`; for the fix, `track.test.ts` fails 14 of 38 on `master`. `./wf check` green on the landing branch: 459 tests. All three reviews have no blocking finding. Screenshots looked at on both sizes. Not shown, left for the user: the light ruler's ring labels are drawn across Earth on the desktop opening frame (`RulerLayer.tsx`); on the phone, panels hid Earth at Today and "True" looked highlighted while the readout said compressed (cause not checked); a real touch device.

**Merge danger.** Not a one-way door: UI and pure logic; `git revert` of the 2 commits undoes it. Blast radius: the camera on `/`.

## 2026-12-07: ticket 16, a compact readout, stops at the side, plain words, landed

Landed on `master` at `0d24151` (4 commits) and pushed, under the user's standing grant to land a reviewed ticket that is not a one-way door ([permissions.md](../../agents/permissions.md)); the chief of staff said to land it at 20:07 EST. The first `./wf land` was refused because `origin/master` moved during the check.

Models: coordinator claude sonnet (`pc-coord3`), builder claude opus (Herdr pane `cs16`), standards review agy gemini-4-hydrogen-medium, spec review agy gemini-4-hydrogen-medium, review of the fix commits agy gemini-4-hydrogen-medium.

**Summary.** The readout is compact with plain stop names, the stops sit at the side, and the phone folds the key and the lesser controls. Two fix rounds from the screenshots: overlaps on the phone and at the NEO view, and "What is drawn here" showing no text when opened.

**Evidence.** Baseline: 6 test files fail on `master` (40 of 69 tests). `./wf check` green on the landing branch: 490 tests. All reviews have no blocking finding. Screenshots looked at on both sizes; four things left for the user are in [cs16-to-see.md](../../agents/handoffs/briefs-2026-12-07/cs16-to-see.md). Not shown: a real touch device.

**Merge danger.** Not a one-way door: UI and pure logic; `git revert` of the 4 commits undoes it. Blast radius: the readout and panels on `/`.

## 2026-12-08: ticket 17, rocks, sunlight and the light pulse, landed

Landed on `master` at `668ea4f` (11 commits, from `04d78a3`) and pushed, by the chief of staff with `./wf land connected-system-17` on the main PC at about 00:34 EST, under the user's standing grant to land each ticket when its reviews pass ([permissions.md](../../agents/permissions.md)). The rebase stopped on one conflict, in the ticket file, resolved by taking the branch's copy (the third review's spec finding 2); after it the ticket file and `src/` matched the reviewed branch at `0024551`. The ticket needed three review rounds and ten builder fix rounds; the light pulse was moved out of it, and the NEO-view camera is `master`'s again (the user, 2026-12-07 23:11 EST: "earth wins, go with your rec").

Models: coordinator and chief of staff `claude`, on the main PC; builder `agy` `gemini-4-neon-medium` (row rung `standard`, Herdr pane `cs17`); third review `claude` `sonnet`, both axes in one pane (`cs17-r3`, [findings](../../agents/handoffs/briefs-2026-12-08/review-cs17-r3-findings.md)); the first two rounds are in the handoffs of 2026-12-07.

**Summary.** At a NEO view the rock is a cratered, smooth-shaded geodesic mesh lit by one sun from `SUN_DIRECTION`, with a warmer palette and fewer, deeper craters on a Potentially hazardous rock. The overview keeps its lights and the rig blends between them.

**Evidence.** The third review passes with no blocking finding and 5 non-blocking, filed as ticket 24 (the pale line is ticket 23). `./wf check` green on the landing branch at landing: 44 test files, 502 tests, build OK. Eight before-and-after pairs from `master` and the branch's runtime shots are in `runtime-checks/2026-12-06-ticket-17/`; the reviewer opened them. Not shown: no browser was run at landing, only `./wf check`. The shipped hazardous-rock shots are backlit (dot products -0.77 and -0.90) and read as a dark shape, not a rock; this was accepted until guided-tour 05 places the camera, and the craters on a hazardous rock were judged on four shots from `f7b63f3`, a camera that is not shipped. The user has not yet compared the rock to the prototype's by eye. A pale line or stub over some rocks is ticket 23. A real touch device was not tried.

**Merge danger.** Not a one-way door: UI and pure logic, no key, no deploy; `git revert` of the 11 commits undoes it. Blast radius: the rock at a NEO view and the lights on `/`.
