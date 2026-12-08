# Spec review 2: connected-system 17 at `f7b63f3`

Fixed point: `git merge-base master connected-system-17` = `d39e544`. Read: the diff, the branch's ticket, the first review, fix briefs 5 to 8, VISION, the guided-tour wiki, spec and ticket 05, the four hazardous, four nearest and two reduced-motion shots (plus enlarged crops), `desktop-earth-lit-ref.png`, and the two prototype rock shots. `./wf check` was not rerun; the builder reports it green (44 files, 503 tests) at `f7b63f3`. No server or build was run. Where a number says "computed", I ran the branch's (or `master`'s) pure camera and geometry functions with node from a scratchpad copy; it was not seen in a browser.

**Verdict: does not pass.** 3 blocking, 5 non-blocking. The rock itself meets the ticket's written bar. What blocks is the camera change and the ticket evidence.

## Blocking

### B1 (BLOCKING). The rock pops into view on the last frame of the move, and the branch makes the jump much larger

Requirement: `fix-cs17-8.md`: the move to a NEO view and between two views "still ends on the rock with no jump; say what you saw". `fix-cs17-7.md` point 4: if moving the camera breaks the move between views, stop with `NEEDS`. The README says the moves "land centered on the rock above the card with no jump or clipping".

Computed, frame by frame at 60 fps with `blendPoses` and `easeTrackMove`, as `NeoViewLayer.tsx` applies them, on the eight fixture NEOs at 1280 by 800:

| Move from the overview to a rock | `master` | branch |
| --- | --- | --- |
| View turns in the final frame (84 of 84) | 51 to 56 degrees | 51 to 133 degrees |
| Rock off the look axis one frame before arrival | 51 to 53 degrees | 48 to 140 degrees |

- So the rock is off screen for the whole 1.4 s move and then appears at once. Cause: `src/lib/scene/neoView.ts` (`blendPoses`) moves the look-at point in a straight line while the camera's distance shrinks geometrically. That is ticket 07's code and the jump is on `master` too.
- The branch's part: the end pose in `src/lib/scene/track.ts:387-395` no longer sits at a fixed angle to Earth's direction, so the final turn grows.
- Rock to next rock also jumps, on both (`master` 49 to 140 degrees, branch 71 to 132). Not clearly worse.
- Nothing recorded a move: `rc.mjs` waits 3.8 s and then takes the shot. The `blendPoses` "no jump" test measures camera position only, not look direction.
- Check by eye before acting: pick a NEO from the overview and watch whether the rock glides in or appears. The fix is in `neoView.ts`, outside this ticket's files, so it needs a widened ticket or a new one, and the README claim removed.

### B2 (BLOCKING, needs the user). Both chief-of-staff decisions should go to the user before this lands

**Decision 1: camera on the sun-facing side, no substitute light** (`fix-cs17-7.md`).

Does it serve the ticket? The look of one rock, yes: the sun is true, the hazardous rocks go from dark crescents to a lit face with craters and a dark side. No substitute light is right. What it costs a visitor:

- **Every rock is seen from the same direction.** 7 of the 8 fixture NEOs have an identical view direction (computed; the one other uses the second fixed direction). In the PNGs the same stars sit in the same places behind every rock, and the light falls from the same side. Next NEO reads as swapping the model, not travelling to another place. Inference: this works against the ticket's "so the moment feels like being in space".
- **Where Earth ends up.** `master`: 52 to 56 degrees off the look axis, just past the frame edge. Branch: 51 to 133 degrees on the fixtures, and the formula allows up to 180. For `fx-far-3`, `fx-far-4` (133) Earth is behind the visitor while an edge arrow points sideways.
- **The move from the overview**: B1.
- **It now binds the guided tour.** Guided-tour ticket 05 requires Earth and the Moon in frame, in their true direction, and "17's test stays green". With the camera within 60 degrees of the sun, Earth must sit at least 33, 36, 36 and 50 degrees from the rock on screen for `fx-far-2`, `fx-far-3`, `fx-far-4` and `fx-close-3` (computed). A 390 by 844 frame at a 45 degree field of view has room for roughly 34 degrees between a half-frame rock and Earth (my estimate). So 05 probably cannot meet all its conditions for some rocks.

Should it have gone to the user? **Yes.** The reason given was "easy to change later". It passes all three parts of the product-question test (`workflow.md`): a visitor notices; nothing settles it, and the user's latest yes asks for Earth in frame; and it has become a precedent that ticket 05 builds on. The question to ask: when sunlight on the rock and Earth in the sky cannot both be had, which wins?

**Decision 2: the "Earth under 65 degrees" bound dropped** (`fix-cs17-8.md`, `src/lib/scene/neoView.test.ts:28-44`).

- **The user's yes does not cover it.** The reversal asked was "Earth in frame at the rock", which means Earth nearer the look axis. Removing the upper bound permits Earth farther from it, as far as directly behind. The yes covers replacing the bound with an in-frame test (ticket 05), not removing it for a pose that goes the other way.
- **What lost its test:** that Earth is just past the frame edge, so the edge marker means "home is right there". Nothing bounds it now. The marker's placement on the edge is still tested.
- The kept `> 45` is not guaranteed either: the two stand-off directions are at right angles and the switch is at a dot of 0.70, so the formula's floor is about 44.4 degrees, not 45 (arithmetic from `track.ts:340-395`). The fixtures happen to pass. The README states `> 45` for every NEO.

### B3 (BLOCKING). A runtime-check requirement is unmet and was cut from the ticket

- `master`'s ticket still asks, in the runtime-check item: "Before-and-after pairs from `master`. The builder says what was not seen." The branch's copy no longer has either sentence (`f61dcd2` had both). The folder holds no before-and-after pair. The README does say what was not seen.
- "The rock build time for a 20-NEO day, desktop and phone width, reported": no number exists for the mesh at `f7b63f3`. The last ones (about 14 ms desktop, 8 ms phone per rock, fix round 5) are for the `SphereGeometry` that round 6 replaced. Computed in node on this machine for the current mesh: **about 91 ms per desktop rock and 38 ms per phone rock** (2.0 s and 0.8 s for 20). The build is lazy, so this is a pause at the moment a visitor picks a rock, longer on a real phone. Report it, and look at whether the string-keyed welding in `rockGeometry.ts` (`buildGeodesicSphere`) is the cost (not profiled).
- **At landing:** the ticket file conflicts with `master` (the one conflicted file). The branch's copy shows the pulse as not struck and lacks `master`'s "Moved" line and the 21:00 comment. Keep `master`'s text and add the branch's comments.

## The rock beside the prototype

**No, it does not yet look as good as the prototype's.** It is much better than before and craters read more clearly than in the prototype's frames, but:

- **Craters look stamped on.** Near-identical round rings with a bright outline, evenly spread over a rounded potato. The prototype is a long, lumpy body with soft uneven hollows that reads as one piece of stone. The branch uses 14 or 18 craters on an even lattice with brightened rims; the ticket's recipe is ten seeded craters.
- **Rim edges are scalloped**, like stitching, worst on the grey rocks and the phone (`phone-far-nearest`, `desktop-far-nearest`).
- **Regular stripes** cross the grey rock (`desktop-close-nearest`, `desktop-close-reduced`). Likely the `cos(v.z * 6)` term, which is the prototype's own; it shows more here.
- **It is small**: about a fifth of the desktop width, against most of the screen. Framing is ticket 18's now and guided-tour 05's next, not a finding here.
- Good: the hazardous palette is warm and calm, there is a real dark side, and nothing is pale.

Earth in frame at the rock: outside this ticket (guided tour).

## Non-blocking

1. **The rock's look**, as above: stamped craters and stripes. The user's eye should judge it against the prototype before more rounds.
2. **Beaded rims remain on ordinary rocks.** `fix-cs17-6.md` asked for them fixed along with the hazardous ones.
3. **README claims the PNGs do not show.** "zero spikes, tears, or beaded rims" (beaded: see 2). `desktop-earth-lit-ref.png` is said to show a terminator curving to a shadow side; I see a fully lit disc with no terminator, so no picture shows "the lit side facing the same way as Earth's day side". By code it holds: the key light and Earth's shader both use `SUN_DIRECTION`.
4. **A pale line and dots are drawn over the rock** (`phone-close-nearest` has a line across the face; `phone-close-hazardous` and `phone-far-hazardous` have a stub at the edge; star-like dots on desktop). Not this ticket's files; the line looks like the NEO's trail (inferred). A visitor reads it as a defect. Wants a ticket if none exists.
5. **Files outside "Files you own":** `src/lib/scene/track.ts` (the ticket says "Do not edit"), `track.test.ts` and `neoView.test.ts`. Allowed by the chief of staff in fix briefs 7 and 8; the ticket's file list was not changed.

## The first review's findings at `f7b63f3`

| Finding | Now |
| --- | --- |
| B1 pulse not visible | Moved out of the ticket. `RulerLayer.tsx` is identical to `master`'s; `pulseProfile.ts` and its test are gone. |
| B2 ragged and broken rims | **Fixed for the hazardous shots** (no flange, notch, spikes or tears; slight serration on the outline). Beading on ordinary rocks **not fixed**. |
| B3 light colour space | **Fixed.** `applyLightRig` passes `THREE.SRGBColorSpace`; a test reads the colour that reaches each light. |
| B4 substitute sun | **Fixed.** Removed; key light is `SUN_DIRECTION`, fill opposite. The picture with Earth's day side is still missing. |
| NB1 ordinary rock has little dark side | **Fixed.** |
| NB2 stale README | **Fixed** for stale numbers; new unsupported claims (B1, non-blocking 3). |
| NB3 before-and-after pairs, phone reduced-motion shot | Phone shot **added**. Pairs **not done** (B3). |
| NB4 line and dots through the rock | **Not fixed** (not this ticket's). |

## Acceptance items

| Item | My reading |
| --- | --- |
| Tests first | Present: crater profile, bowls on a built rock, smooth normals, hazardous palette and trait, rig blend, sRGB, sun-facing camera. "Seen failing" cannot be checked from history. |
| Hazardous shots (fix-cs17-5 bar) | **Met**, all four: 3 or more whole rimmed craters, a lit and a dark side, no spikes or tears. The two far ones are marginal (exactly 3, one foreshortened near the edge). |
| Craters and ridges, lit and dark, not pale, hazardous distinct and calm | Met on all eight rock shots. |
| Lit side faces as Earth's day side | Met by code; not shown by a picture. |
| Before-and-after pairs | **Not met** (B3). |
| Reduced motion | Met: lights cut (`stepLightBlend`); no spin by the builder's script output on both sizes; both shots opened. |
| Build time for 20 NEOs | **Not reported for this mesh** (B3). |
| `./wf check` | Builder reports green, 44 files, 503 tests. Not rerun. |
| Pulse is `master`'s | Met. |

## Tests weakened or removed

- Weakened: `neoView.test.ts`, the `< 65` bound (B2).
- Removed with their code: `pulseProfile.test.ts`, the `neoViewKeyPosition` tests.
- Replaced, not weaker: "distinct silhouette" (now warmth, crater count and size); "leaves no crack" (now a closed-mesh check).

## VISION

No conflict. The rock stays tagged `drawn`, no number changes, the hazardous rock is not menacing, reduced motion is still.
