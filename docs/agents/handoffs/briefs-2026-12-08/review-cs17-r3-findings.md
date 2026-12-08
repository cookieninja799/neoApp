# Spec review 3: connected-system 17 at `0024551`

**Verdict: passes. No blocking finding.** 5 non-blocking: 3 Spec, 2 Standards. Spec 1 and 2 are worth fixing at landing.

Fixed point: `git merge-base master connected-system-17` = `d39e544`. `./wf check` was not rerun: the builder reports it green (44 test files, 502 tests) at `0024551` (503 at `f7b63f3`, less the one removed sun-facing test). No server, build or browser was run. All 23 PNGs in the runtime-check folder were opened. "Computed" means the branch's pure functions run in node from a scratch copy. I did both axes myself, without sub-agents.

`answer-cs17-10.md` is on `origin/master` (`b4f4c3a`), not on this machine's local `master`.

## Blocking

None.

## Spec (non-blocking)

### 1. The build time a visitor pays is understated

`runtime-checks/2026-12-06-ticket-17/README.md`, item 5: a visitor "builds only the rock opened in a NEO view (`~6.4 ms` phone, `~10.7 ms` desktop)".

That is not true of the first rock opened. It also welds the template that the cache then keeps. Computed in a fresh node process: first rock **104 ms desktop, 74 ms phone**; median of the next 19, 8.9 ms and 4.9 ms. (The first figure includes node's warm-up. The builder's own uncached 58.6 and 30.2 ms per rock point the same way.) With lazy building, a visitor who opens one rock pays the first-rock cost.

The 20-NEO totals the ticket asks for are reported and plausible (mine: 298 and 192 ms). Fix: one sentence, in the README.

### 2. The ticket file still conflicts with `master`

`fix-cs17-9.md`, "Evidence to put right" 4: take `master`'s text "so landing has no conflict". The text was taken, but a three-way merge of `origin/master` and the branch still stops on `17-rocks-light-and-pulse.md`, in two places (the Runtime check item and the end of Comments). The branch's copy holds everything in `master`'s, so resolve by taking the branch's copy. No other file conflicts.

### 3. Small README inaccuracies

`fix-cs17-9.md` 1: every line under "directly observed" must be something a PNG or the script's output shows.

- Item 1 says the NEO-view light readout covers "all 8 rock shots". `rc.mjs` logs lights for the four nearest shots (and reduced motion); the hazardous log line has no lights.
- Face counts, crater counts, "why backlit", "same mesh" and the node build times are under that heading but come from code or an uncommitted measurement. I checked the ones that matter and they hold (below), except spec 1.
- A pale line or stub is drawn over or out of the rock (`phone-close-nearest`, `phone-close-reduced`, `phone-far-nearest`, both phone hazardous shots) and the README does not say so. It is outside this ticket and has ticket 23 on `origin/master`; one line pointing there is enough.

## Standards (non-blocking)

### 1. The radius-bound test got weaker

`src/components/Scene/rockGeometry.test.ts`, "keeps every vertex inside the stated bound". The per-vertex `expect` became a running min and max with `<` and `>`. A `NaN` length fails both comparisons and is skipped; if every length is `NaN`, min stays `Infinity`, max `-Infinity`, and both assertions pass. Before this round that failed. Other tests would likely catch an all-`NaN` mesh, not a few bad vertices. Fix: `Math.min` / `Math.max` (they carry `NaN` through), or assert `Number.isFinite`.

### 2. Carried over, not ordered this round (judgement calls)

- `SceneLights.tsx`: the overview hex colors are written in the JSX and again in `OVERVIEW_LIGHT_RIG` (possible Duplicated Code).
- `RockyNeo.tsx`: the lazy build and its latch still have no test.

## What the round changed in code

- **The cached geodesic mesh cannot serve one rock's mesh to another.** The cache holds only the unit sphere, keyed by detail. Positions are copied per rock; colors and normals are per rock. The index array is shared between geometries, but nothing writes to it, and each geometry wraps it in its own attribute, so `dispose` is per rock.
- **Same mesh as before.** 48 builds (12 seeds, both kinds, both tiers) at `0024551` and at `f7b63f3`: position, color, normal and index identical, maximum difference 0.
- `ROCK_VIEW_REACH_CLAMP` now derives from `NEO_VIEW_ROCK_REACH`. `rockFaceCount`'s unused argument is gone. No dead code found.
- `rc.mjs`: `toToday` waits for Skip and throws; no `/tmp` writes.
- `git diff master connected-system-17 -- src/lib/scene/track.ts src/lib/scene/track.test.ts src/lib/scene/neoView.test.ts`: **empty** (run).

## The hazardous-shot bar on the `f7b63f3` shots

**Mesh and lights are those the shots were taken with.** In `src/components/Scene`, only `rockGeometry.ts` and its test changed since `f7b63f3` (mesh identical, above); the light files are untouched. In `src/lib/scene`, only the camera went back to `master`'s. The four PNGs are the same blobs as at `f7b63f3`.

**Bar met on all four:** at least 3 rimmed craters inside the outline, a lit and a dark side, no spikes or tears in the mesh. The two far shots are marginal (exactly 3, one foreshortened or close to the edge). The stub under `phone-far-hazardous` is the pale line, not the mesh.

**Should it have gone to the user? No.** It decides which pictures count as evidence; a visitor sees nothing different whichever way it goes, so it fails the first part of the product-question test (`workflow.md`). It is logged as "Decided without the user" and the README says the camera is not shipped.

Two things the user should have in front of them when judging the look by eye:

- Judge from the shipped shots too. The `f7b63f3` shots show a view no visitor can reach.
- "Until guided-tour 05" is not a promise of a lit rock. Ticket 05's note of 23:11 puts Earth in frame first and lighting second, so some rocks may stay backlit after it.

## What a visitor sees in the shipped hazardous shots

A black shape against the dark blue sky, with a few thin tan slivers along the upper right and one or two short arcs inside the outline. No craters, no surface, no warm rock color to speak of; at a glance it reads as a hole or a shadow more than a rock, and on a phone it is easy to lose. On `master` the same two views showed a bright, plain tan stone. The HUD still says what and where it is. The README does not hide this: all four are called backlit, with the dot products (computed: -0.7685 and -0.9021, as stated). This is accepted until guided-tour 05 and is not a finding. In the fixtures it is the two Potentially hazardous rocks that go black, by the chance of their invented directions; VISION principle 4 ("distinct, never menacing") is worth keeping in mind when ticket 05 places the camera.

Also seen, not this ticket's: the desktop hazardous shots show no Earth marker; a sliver of it sits under the Distances panel at the left edge, in `master`'s shots too.

## The second reviews' findings at `0024551`

| Spec review 2 | Now |
| --- | --- |
| B1 rock pops into view at the end of the move | **Fixed for this ticket**: the camera is `master`'s, the "no jump" claim is gone. The jump is `master`'s and has ticket 22. |
| B2 two decisions belonged to the user | **Fixed**: asked, answered, reverted. The `> 45` claim is gone. |
| B3 before-and-after pairs | **Fixed**: 8 pairs, same NEO, size and camera. |
| B3 build time for this mesh | **Fixed**: reported (see spec 1). |
| B3 ticket file conflicts at landing | **Not fixed** (spec 2); the text itself is now right. |
| NB1 look against the prototype | Open; the user's eye. |
| NB2 beaded rims on ordinary rocks | **Not fixed**; the README now says so. |
| NB3 README claims the PNGs do not show | **Fixed** for both claims. |
| NB4 pale line over the rock | **Not fixed**, not this ticket's; ticket 23. |
| NB5 files outside "Files you own" | **Fixed**. |

| Standards review 2 | Now |
| --- | --- |
| 1 (blocking) Next NEO claim, Earth terminator, no build time | **Fixed**, all three. |
| 2 bright line across the rock | **Not fixed**, ticket 23. |
| 3 stale comments and records | **Fixed**. |
| 4 HUD Earth sentence | Moot with `master`'s camera. |
| 5 `toToday` silent | **Fixed**. |
| 6 duplicated values | Sun vector and clamp **fixed**; light hex **not** (standards 2). |
| 7 leftovers | Face-count argument and crops **fixed**; latch test **not** (standards 2). |

## The briefs, order by order

| `fix-cs17-9.md` | Met? |
| --- | --- |
| Decided 1: three files identical to `master` | Yes (run). |
| Decided 2: keep sun, sRGB, geodesic rock | Yes. |
| Decided 3: mark lines withdrawn, add the user's line | Yes. |
| Shots: lit hazardous, else `NEEDS`; keep a backlit one; no fixture change | Yes. |
| Evidence 1: README | Mostly (spec 1 and 3). |
| Evidence 2: sentence restored, pairs made | Yes. |
| Evidence 3: build time, plain fix with before and after | Yes (spec 1). |
| Evidence 4: ticket file | Text yes; "no conflict" no (spec 2). |
| Evidence 5: `rc.mjs` | Yes. |
| Leftovers: clamp, argument, beaded rims | Yes (rims: said and left). |
| Done: diff empty, check green, two commits, README, reduced motion | Yes, by the builder's report for check and reduced motion. |

| `answer-cs17-10.md` | Met? |
| --- | --- |
| 1 no fixture, camera or light change | Yes. |
| 2 shipped shots called backlit, with dot product and why | Yes. |
| 3 four PNGs back, folder named, "same mesh and lights" | Yes, and the claim is true. |
| 4 bar stated in README and ticket | Yes. |
| 5 the "Decided without the user" line | Yes, word for word. |
| Rules: shots and scripts in the folder | Yes. Push and stopped servers not checked. |

## The ticket's acceptance items

| Item | My reading |
| --- | --- |
| Tests first | Present. "Seen failing" cannot be checked from history. One weakened (standards 1). |
| Craters and ridges, lit and dark, not pale | Met on the ordinary rocks, though at 23 to 28 degrees from the sun their dark side is only a narrow edge. Not visible on the shipped hazardous rocks (accepted). |
| Hazardous distinct and calm, craters | Judged on the `f7b63f3` shots: met. |
| Lit side faces as Earth's day side | By code only; no picture shows it, and the README says so. |
| Before-and-after pairs, what was not seen | Met. |
| Reduced motion | Met by the builder's script output; both shots opened. |
| Build time for 20 NEOs | Reported (spec 1). |
| `./wf check` | Quoted, not rerun. |

## VISION

No conflict in what the diff builds: shapes and light are invented and tagged `drawn`, no number changes, no product string changes. See the note on principle 4 above.
