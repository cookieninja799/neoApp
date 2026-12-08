# Spec review: connected-system 17 at `f61dcd2`

Fixed point: `master` (`8de4b00`). Read: `git diff master...connected-system-17`, the branch's ticket, all rock, ruler and reduced-motion PNGs (with enlarged crops of the 8 rock shots), and the three prototype reference shots. `./wf check` was not rerun; the builder reports it green (508 tests) at `f61dcd2`. No server or build was run, so everything about the running app comes from code and the committed PNGs.

**Verdict: does not pass.** 4 blocking findings, 4 non-blocking.

## As a visitor, beside the prototype

**Rock: not as good yet.** The branch's rock is a real step up: it has craters, a warm hazardous variant that looks calm, and on the hazardous shots a proper lit side and dark side. But:

- The craters look stamped on: near-identical round rings, evenly spaced, with beaded or stitched edges. The prototype's surface is lumpy ridges and soft, uneven hollows, and reads as one piece of stone.
- The nearest (ordinary) rock is evenly grey with hardly any dark side. The prototype's grey rock has deep black shadow.
- The rock is small, about a fifth of the desktop width, against the prototype's rock filling most of the screen. Framing is ticket 18's, not this ticket's.

**Pulse: clearly not as good.** The prototype's pulse is a whole glowing ring around Earth, moving out through the Moon's orbit and the other rings. It is the most striking frame. On the branch the visitor sees at most an arc along the top edge of the screen, far outside the rings. At the Today stop it is two slivers in the corners on desktop and nothing on a phone. A visitor would not know that light is travelling.

Outside this ticket, not findings: Earth in frame at the rock, a still camera during the pulse, live countdowns. The still camera is why the prototype's pulse is seen travelling (see B1).

## Blocking

### B1. The pulse is not visible as the ticket requires

Requirement: "The ruler running at 20x on both days: the pulse visible as a soft glow at the Today stop and mid-travel". The box is ticked.

At `f61dcd2`:

| Shot (`*-ruler-*.png`) | What it shows |
| --- | --- |
| `phone-far-ruler-today`, `phone-close-ruler-today` | no pulse |
| `phone-close-ruler-mid` | a faint tint at the very top edge |
| `phone-far-ruler-mid` | a thin arc at the top edge, behind the header |
| `desktop-far-ruler-today`, `desktop-close-ruler-today` | two slivers in the top corners |
| `desktop-far-ruler-mid`, `desktop-close-ruler-mid` | an arc across the top, outside every ring |

- Cause: `src/components/Scene/RulerLayer.tsx:329-331` scales the pulse to the camera's own distance from Earth (ticket 06's behaviour, kept). The camera is always as far out as the pulse, so only the far side of the ring can be in view, and it never crosses the rings on screen.
- The rebase made it worse. The shots at `ae1e8ac`, before tickets 15 and 16, show the arc well inside the frame (desktop Today at about a quarter of the way down). The pulse source did not change between `ae1e8ac` and `f61dcd2`; ticket 15 changed the camera path (inference from the two sets of shots).
- This is also the user's comment of 2026-12-07 in the ticket: the light "doesn't show the light actually traveling around to the points of the rings".
- A change to the shader alone will not fix it. Changing the pulse's radius or the camera goes past "the pulse's look" in "Files you own", so the chief of staff or user may need to widen the ticket or cut a follow-up and say the acceptance item moves there.
- `rc.mjs` checks only `pulse.visible`, which is true even when nothing is on screen.

### B2. Fix round 5 is not met: ragged edges and broken rims remain

Requirement (`fix-cs17-5.md`): "no spikes, tears or ragged black pits" in all four hazardous shots; desktop's sawtooth rims softened if the same change does it.

- `desktop-far-hazardous` and `phone-far-hazardous`: a ragged, torn-looking flange along the bottom edge. This is the failure round 5 named for `phone-far-hazardous` ("clear mesh spikes and tears at the bottom").
- `desktop-close-hazardous` and `phone-close-hazardous`: a jagged black notch beside the bottom crater; serrated outline on the right edge.
- Crater rims are beaded or segmented at both sizes, worst on the phone and on the ordinary rocks, where several rims are rows of separate blobs (`phone-far-nearest`, `phone-close-nearest`, `desktop-far-nearest`).
- Rim geometry: `src/components/Scene/rockGeometry.ts:111-117` and the mesh sizes at `:26-29`. The rim band is a quarter of a crater radius wide, which on these meshes is only about one to two segments (my arithmetic, likely cause, not tested).
- The README (`runtime-checks/2026-12-06-ticket-17/README.md`) says "smooth rims with no mesh spikes or tears". The PNGs do not show that.

### B3. The light colours are set in the wrong colour space

Requirements: "Away from a NEO view, they stay as now"; at a NEO view "dim ambient", "a faint cool fill".

- `src/components/Scene/sceneLights.ts:48-52` turns hex colours into raw sRGB fractions. `SceneLights.tsx` passes them to `color.setRGB(r, g, b)` every frame (ambient, key, fill). Without a colour-space argument three.js reads these as linear (`three/src/math/Color.js:114`). The old JSX `color="#d4e4f7"` converted from sRGB.
- Effect, by calculation (luminance of the colour): overview ambient about 16% brighter, overview fill about 40% brighter and less blue; NEO-view ambient about 1.7 times and NEO-view fill about 2 times brighter than the hex values say.
- So the overview lighting did change, and the NEO-view shadow side is lifted. No test sees it: `sceneLights.test.ts` compares intensities and positions, not the colour that reaches the light.
- Fix: pass `THREE.SRGBColorSpace` to `setRGB`. The shots and the luminance numbers were tuned with the error in place, so retake them.

### B4. The sun is not at `SUN_DIRECTION` for most camera angles (needs the user's yes, or removal)

Requirement: "the sun strong (about 3.6) from `SUN_DIRECTION` so the rock and Earth are lit from the same side"; acceptance: "the lit side facing the same way as Earth's day side".

- `sceneLights.ts:139-172` (`neoViewKeyPosition`) replaces the sun with a camera-relative light whenever `dot(sun, toCamera) < 0.45`. Over all directions that is about 72% of them, so the real sun direction is the exception. `SceneLights.tsx` also moves the fill to oppose the substitute.
- The hazardous shots are lit from up and right, which matches the substitute's formula (inference; the shots do not record the light position).
- The builder recorded it as "Decided without the user". It contradicts a written requirement, so it is not the builder's to decide.
- No shot shows Earth's day side from a NEO view. `desktop-earth-lit-ref.png` is the opening view of Earth, so the acceptance item "same way as Earth's day side" is not demonstrated.
- The switch is a hard threshold (and a second one at `dotRight < -0.05`), so the light can jump during a move between views (from the code; not seen).

## Non-blocking

1. **The ordinary nearest rocks have little dark side.** Acceptance: "a lit side and a dark side". `desktop-close-nearest`, `desktop-far-nearest`, `phone-far-nearest` are front-lit, flat grey, with only a dim lower edge. B3 contributes.
2. **The README is stale after `f61dcd2`.** That commit replaced all the PNGs and left the README: it still says the ruler shots are "unchanged from round 3", describes an arc "concentric with the thin 10 LD and 100 LD rings", gives old readouts (for example `142 million km` where the shot says 143 million, and different mid-travel distances), and its luminance and warmth numbers were measured on the earlier PNGs. Its date line also names a rebase onto tickets 14 and 18, not 15 and 16.
3. **Acceptance evidence is partial.** "Before-and-after pairs from `master`": none in the folder or the README (the ticket comment only points at ticket 06 and 07 folders, which predate 15 and 16). There is one reduced-motion shot, desktop only; there is no phone one to open.
4. **Things poking through the rock** (not this ticket's files; cause inferred): a pale line sticks out of the hazardous rock on the phone (top of `phone-close-hazardous`, bottom of `phone-far-hazardous`) and a dashed line crosses the face in `phone-close-nearest`; it looks like the NEO's trail. Single star-like dots also show on the rock faces on desktop. Worth a ticket if it is not already known; a visitor reads them as mesh spikes.

## Acceptance items

| Item | My reading |
| --- | --- |
| Tests first | Tests exist for the crater profile, bowls on a built rock, smooth normals, the hazardous palette and trait, the rig blend and the pulse profile. "Seen failing" cannot be checked from history. Gap: B3. |
| Runtime check, rock shots | Craters and ridges visible; hazardous rock distinct and calm. Not met: B2, B4, non-blocking 1. |
| Runtime check, pulse | Not met: B1. No flash in the code (constant alpha, no time uniform). |
| Reduced motion | Met by code reading: pulse not mounted (`RulerLayer.tsx:363`), lights cut (`stepLightBlend`), spin code untouched. The no-spin result is the builder's script output. |
| Build time for 20 NEOs | Reported: 285.6 ms desktop, 153.0 ms phone if eager; lazy build in use. Not rerun. |
| `./wf check` | Builder reports green, 508 tests. Not rerun. |
| Potentially hazardous trait | Stated: 16 larger, deeper craters against 22, warmer palette. Holds in code and test. |

## Scope, rebase and tests

- **Files:** all source edits are within "Files you own". `sceneLights.ts` and `pulseProfile.ts` with their tests are the pure helper and "a file of its own". `NeoViewLayer.tsx` is untouched, as the ticket comment says. `SceneCanvas.tsx` and `constants.ts` changes are the lights only. No scope creep beyond B4.
- **Tickets 15 and 16:** the diff touches no camera path, opening, track or HUD file, and in `RulerLayer.tsx` only the pulse and its comment. The rebase kept them whole by this reading. Their camera change does affect how 17's pulse shows (B1).
- **Tests weakened or removed:** none found. "distinct silhouette" (face count) is replaced by warmth plus crater count and size, which follows the new design; "leaves no crack" is stronger than before; 09's determinism and radius-bound tests are unchanged.
- **VISION:** no conflict. The rock stays tagged `drawn`, no number changes, the hazardous rock is not menacing.
