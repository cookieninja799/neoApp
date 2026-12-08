# Standards review, second pass: connected-system 17 at `f7b63f3` against `master`

**Verdict: does not pass.** 1 blocking finding, 6 others. The blocker is in the written evidence; I found no blocking fault in the code.

**Check (quoted, not rerun):** the builder reports `./wf check` green, 44 test files, 503 tests, at `f7b63f3`.

Paths are on `connected-system-17`. `RC` = `docs/plans/connected-system/runtime-checks/2026-12-06-ticket-17/`.

## Blocking

### 1. BLOCKING: the runtime evidence claims things it does not show (`RC/README.md:22`, `:27`; the ticket's build-time box)

Rule: `docs/agents/merge-danger.md`, "Evidence here" ("Say plainly what wasn't shown at runtime instead of leaving it out").

- **The move between two NEO views.** `README.md:27` says "Moves from overview -> nearest NEO -> hazardous NEO (`Next NEO`) land centered on the rock above the card with no jump or clipping", under a heading that says "directly observed in each PNG". `rc.mjs` never presses Next NEO: it goes nearest, Back to Earth, then the picker. No still shows a move. `fix-cs17-8.md` asked for exactly this to be looked at. If the builder watched it by hand, say how; otherwise move it to "What was not seen".
- **Earth's terminator.** `README.md:22` says the "terminator curves down toward the lower-left shadow side". I see no terminator or night side in `desktop-earth-lit-ref.png`: the disk is lit to its rim, and the dark lower left is ocean. This shot is the only support for "the lit side facing the same way as Earth's day side".
- **Rock build time.** The ticket ticks "The rock build time for a 20-NEO day, desktop and phone width, reported". The last figures (~14.3 ms desktop, ~7.7 ms phone, fix round 5) are for the `SphereGeometry` mesh. Round 6 replaced it with a geodesic mesh welded through string keys (`rockGeometry.ts`, `buildGeodesicSphere`). I found no figure for that mesh on the branch.

## Not blocking

### 2. A bright line is drawn across or out of the rock in several shots (chief of staff: please look)

`desktop-close-nearest.png` and `desktop-close-reduced.png` have a thin light streak across the face of `fx-close-1`; `phone-close-hazardous.png` and `phone-far-nearest.png` have a short stub standing out of the top of the rock. To a visitor it reads as a needle or a scratch. The README says "zero spikes or tears" and does not mention it. My inference, not run: it is the NEO's drawn trail (`NeoTrail`), now seen from the new camera side. The same NEO's shot at `f61dcd2` has no such line.

### 3. Records and comments left stale by the camera change

- `src/lib/scene/track.test.ts:1056`: "Earth is a few degrees off axis at most 53 degrees". Earth is now 45 to about 169 degrees off axis.
- Ticket, "Runtime check" item: its parenthetical still says `fx-far-2` and `fx-close-3` are eclipsed crescents. The two rounds after it fixed that.
- `docs/plans/connected-system/spec.md:169` still calls 53 degrees the usual case (not owned by this ticket).

### 4. The HUD's Earth sentence now reaches odd values (visitor string, judgement call)

No string changed, but Earth used to sit 52 to 57 degrees off axis for every NEO. It can now be nearly behind the camera, so a visitor can read "Earth is off screen, 165 degrees to the upper left". `copy.view.ts` is outside this ticket; the guided tour's rock beat places the camera again, so a follow-up note is enough.

### 5. `rc.mjs`: the opening can be skipped over silently (`RC/rc.mjs`, `toToday`)

The header says "missing controls throw". `toToday` clicks Skip only `if (await skip.isVisible(...))`, and `isVisible` does not wait (its `timeout` is ignored). The earlier version waited up to 5 s for the button. A missing or late Skip button now passes without a word.

### 6. Duplicated values (smells, judgement calls)

- `track.ts:304`: `SUN_DIRECTION_RAW` retypes `SUN_DIRECTION` from `earthShaders.ts`. The new test only fails if the two drift by enough to push the dot below 0.5. Assert the dot is about 0.707, or move the vector into `lib/scene` and import it in both places.
- `rockGeometry.ts`: `ROCK_VIEW_REACH_CLAMP = 1.249` copies `NEO_VIEW_ROCK_REACH` as a literal, so the 1.3 bound test cannot fail at the top.
- `SceneLights.tsx`: the overview hex colors are written in the JSX and again in `OVERVIEW_LIGHT_RIG`.

### 7. Smaller leftovers

- `rockFaceCount`'s `hazardous` argument is still ignored, and its test still loops over it.
- `rc.mjs` still writes review crops to `/tmp/cs17-crop-*`.
- `RockyNeo.tsx`'s lazy-build and latch rules still have no test.
- The crater counts and sizes were last retuned to make the shots pass (`CRATER_CONFIG`). The tests hold only "hazardous: fewer and larger", not the numbers; the shots are the evidence.
- None of the shot NEOs takes the `NEO_STANDOFF_SUN_LEFT` side (4 of the 12 fixture NEOs do: `fx-far-5`, `fx-far-6`, `fx-close-4`, `fx-close-5`), where the lit side is on the other side of the frame. The tests cover them; no picture does.

## The two changes ordered by the chief of staff

**1. Sun-facing camera (`track.ts`): the code holds.**

- Holds for every NEO and day: I swept every direction `space.ts` can invent (`|y| <= 0.25`) at aspects 390:844, 4:3, 16:10, 16:9 and 21:9, with a script that copies the pose math. Sun dot is 0.707 everywhere (`master`: down to -0.975). Earth is never in frame, and at least 45.2 degrees off axis.
- Smallest: small and simple in code, with no dead helper left. In effect it moves the camera for every NEO, including ones already well lit.
- The new test would fail without it: `master`'s placement goes far below 0.5. I did not run it against `master`; the builder reports it failed first.
- Stops and moves: the stand-off distance, look-at rule and `blendPoses` are unchanged, and the on-track stops are untouched. The move tests are in the quoted green run. The move was not shown at runtime (finding 1), and the view has the side effects in findings 2 and 4.

**2. Ticket 07's `< 65` bound (`neoView.test.ts`): acceptable.**

- What remains still holds something: more than 45 degrees off axis and `inFrame === false`, both days, both viewports. The margin is thin (45.2 at worst in my sweep), so it would catch a regression.
- Title and comment say what it holds and why the bound went. The ticket has the required "Decided without the user" line.
- No other test in the diff was loosened. The light intensities in `sceneLights.test.ts` moved to the ticket's own values (0.07, 0.22). The `neoViewKeyPosition` and pulse tests left with their code. The seam test was replaced by a closed-mesh test, which is as strong.

## First review (`f61dcd2`), finding by finding

| # | Finding | At `f7b63f3` |
|---|---|---|
| 1 | `rc.mjs` used DOM clicks | Fixed: real click, tap and select. One silent path remains (finding 5). |
| 2 | False runtime evidence | The ruler claims and stale readouts are gone. New unsupported claims (finding 1). |
| 3 | No Evidence or Merge danger section | The blast radius and "no one-way doors" given in my brief are correct. I did not see the full report, so its Evidence section is unchecked. |
| 4 | Rock rebuilt after leaving | Fixed (latched on first target). No test. |
| 5 | Every rock re-rendered each frame | Fixed (subscribes to `neoViewTarget` only). No test. |
| 6 | Colors and light not named as drawn | Not fixed; unchanged strings, a follow-up. |
| 7 | Leftovers | Hemisphere colors and `pulseProfile`: fixed. `Math.min(…, 1.249)`: now a named constant, still a copy. `rockFaceCount` argument and crop code: not fixed. |
| 8 | Stale comments and decision records | Fixed for the items listed (new ones in finding 3). |
| 9 | Hard thresholds in the camera-aware key light | Fixed: the function is gone. |

## Checked, no finding

- **Pulse:** `RulerLayer.tsx` is identical to `master`; `pulseProfile.ts`, its test, the ruler scenario and the ruler shots are gone. What remains are notes saying it moved.
- **Files outside "Files you own":** `track.ts` (on the ticket's "Do not edit" list), `track.test.ts`, `neoView.test.ts`. Each is covered by `fix-cs17-7.md` or `fix-cs17-8.md`: the chief of staff's order, not the user's.
- **Visitor strings:** none added or changed; nothing in British spelling.
- **Reduced-motion check:** still meaningful. `noSpin` reads the mesh that `NeoObject` spins.
- **Gates:** no lint rule, gate or model changed. `rc.mjs` gives no pass or fail verdict, so the stub-checker run does not apply.
- **Merge danger:** one-way doors none is right; nothing touches a key, secret, deploy or pushed history.
