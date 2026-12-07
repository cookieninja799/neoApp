# 14: Names in the Scene: NEO labels, Earth and the Moon

Parent spec: [../spec.md](../spec.md) (Slice 1's markers, Slice 9, Slice 10 rule 2; `docs/VISION.md` principles 3, 4 and 6). Source: [`docs/agents/wiki/prototype-gap-list-2026-12-06.md`](../../../agents/wiki/prototype-gap-list-2026-12-06.md), "In the prototype and in no ticket", items 1, 2 and the "pip" line.

## What to build

The user's words, 2026-12-06, about 20:30 EST, looking at the dev build of `master`: "not all tickets have landed of course but i consider this a small regression when compared for our prototypes". Asked at 20:36 EST about the four tickets proposed from the gap list, about 20:39 EST: "yes write all four on opus builders". This is the first of the four.

The audience is the vision's: a kid or a layman who opens the page and wants to know what the dots are. Today they see grey dots with trails and must tap one to learn its name. The prototype named every NEO in the Scene, and the user ranks it above `master`.

**What is true now** (`master` at `85e30c7`). `NeoObject.tsx` draws a marker sprite, the gold halo and a trail; a name shows only in the panel after a tap. `EarthPip.tsx` labels Earth only while Earth is under 2 CSS pixels (`EARTH_PIP_BELOW_PX`), with `EARTH_UNDER_PIXEL_LABEL` from `copy.ts`: "Earth, a pip smaller than a pixel at this scale" ("pip" is jargon to a kid). The Moon (the `moon` mesh in `MoonOrbitRing.tsx`) has no label at any distance.

**What the prototype did** (`git show prototype-scale:src/components/Scene/prototype-scale/VariantA.tsx`, `PullBackScene`; read it with `git show`, never check the branch out in the shared checkout):

- Each NEO a pill button (drei `Html`): a dot, the name, `missDistanceLunar.toFixed(1)` "LD", a "Closest" tag on the nearest; border and dot in amber if Potentially hazardous, sky blue if closest, slate otherwise. A tap called `onSelectNeo`.
- A pill showed once the camera was more than 12 Earth radii out and at least 0.45 times that NEO's distance (`showThisLabel`), so none showed in the opening Earth frame and each appeared as the pull-back passed it.
- "Earth" with a small glowing dot from 45 Earth radii out (`showEarthPip`); "Moon · 1 LD" while the camera was between 18 and 1,800 Earth radii (`showMoonLabel`).
- It never handled labels that overlap: on a close-pass day the pills stacked on each other.

**What to build.**

- **A name label per NEO**, real text laid over the canvas (as `EarthPip.tsx` does, or drei `Html`), anchored at the NEO's projected position: the name and its Miss distance in lunar distances ("1.8 lunar distances"; "1.8 LD" allowed at phone width, with the accessible name spelled out). The nearest NEO (the Scene state's `closestNeo`) carries a "Closest" tag. A Potentially hazardous NEO's label uses the halo's gold (`SCENE_COLORS.neoHazardousHalo`) for its border and dot, never red, and its accessible name says "Potentially hazardous (NASA's classification)". A label is a button: a tap, click or Enter opens that NEO's panel exactly as a tap on its marker does (`onSelectNeo`), and stops an automatic move first (spec Slice 10 rule 1).
- **Reveal as the pull-back passes**: no NEO label in the opening Earth frame; each appears once the camera is far enough out (the prototype's rule, 12 Earth radii and 0.45 times the NEO's distance, as named constants; you may restate them in on-screen pixels if that reads better on a phone, and say so). A pure function decides it. Under reduced motion the page opens on Today with every label shown.
- **Labels that would overlap** (the prototype never did; a close-pass day and any crowded real day): a pure layout function in a new `src/lib/scene/labelLayout.ts`. In: each label's anchor and box in CSS pixels, a priority, the viewport. Out: per label, a side (right, left, above, below its anchor, with a short leader line if moved) or hidden. No two shown labels overlap each other or the Earth and Moon labels; every shown label stays inside the viewport. Priority: the selected NEO, the closest, Potentially hazardous ones, then by Miss distance, ties by id. A hidden label's NEO keeps its marker and tap target, and the nearest shown label adds "+N nearby" (text, not a control; the accessible list reaches them, Slice 10 rule 2). Run the layout at most about ten times a second and keep a label's side while it still fits, so labels do not flicker while the camera moves.
- **Shared anchor with ticket 06**: 06 mounts each NEO's light-time label from the ruler layer at the NEO's projected position. Read how it does that and use the same anchor, so a NEO has one stack (its name label, 06's light-time line under it) and the layout treats the stack as one box. If 06's label must move for that, you own its placement in `RulerLayer.tsx` and nothing else there (the pulse is ticket 17's).
- **Earth's label**: "Earth" once Earth no longer fills the view (the prototype's 45 Earth radii, Earth about 40 px across at 1280 by 800; a named constant, in pixels if you prefer), beside the existing ring when Earth is under 2 px. The under-a-pixel wording loses "pip": change the value of `EARTH_UNDER_PIXEL_LABEL` in `copy.ts` to a short line such as "Earth (smaller than a pixel from here)". Tickets 06 and 07 use the same constant, so their text follows; update any assertion that pins "pip", and only that.
- **The Moon's label**: "Moon · 1 lunar distance" ("Moon · 1 LD" allowed at phone width) at the Moon's world position, while the camera is between about 18 and 1,800 Earth radii (the prototype's numbers, named constants). Find the Moon by its mesh name; do not edit `MoonOrbitRing.tsx` (ticket 15's).
- **At a NEO view** (ticket 07): no Scene labels while the Scene state's `neoViewTarget` is set; 07's pill, edge marker and reticle are the labels there.
- New strings in a new `src/lib/scene/copy.labels.ts` with its test, not in `copy.ts` (the one constant above excepted).

**Blocked by:** 06, 07, 12. (06: the shared anchor with its light-time labels. 07: what the NEO view shows, so labels do not double it. 12 is changing `copy.ts` now; this ticket changes one constant there.)

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser and a person's eye; label crowding is judged on screen.

**Removes:** The long Earth label with "pip", and the rule that Earth is labeled only under 2 px. A NEO's name is no longer reachable only by tapping it.

**Size:** M.

**Status:** ready-for-agent

Builder: the Assignment's `claude` `opus` builder row, at the user's word (wiki/opus-builders-for-larger-tickets.md).

Files you own: a new labels layer (for example `src/components/Scene/SceneLabels.tsx`) and its mount in `SceneCanvas.tsx` (that one line and its `onSelectNeo` prop only), `src/lib/scene/labelLayout.ts` and its test, `copy.labels.ts` and its test, `EarthPip.tsx` (its label's text and when it shows), `copy.ts` and `copy.test.ts` (the value of `EARTH_UNDER_PIXEL_LABEL` and the assertion pinning it only), and `RulerLayer.tsx` (the placement of 06's light-time label only, if needed). Do not edit `NeoObject.tsx`, `MoonOrbitRing.tsx`, `track.ts`, `TrackLayer.tsx`, `space.ts` (ticket 15's), `SceneHud.tsx`, `TrackReadout.tsx`, `SceneLegend.tsx` (ticket 16's), `rockGeometry.ts`, `RockyNeo.tsx` or the lights (ticket 17's), `NeoViewLayer.tsx` or `NeoViewHud.tsx` (07's).

- [ ] Tests first, seen failing: `labelLayout.test.ts`: for a crowded input (a dozen anchors within 40 px of each other) no two shown labels overlap and all stay inside the viewport; the closest and the selected label are always shown; the same input gives the same output; a small move of every anchor keeps each label's side; the "+N nearby" count equals the number hidden near it. The reveal rule: no NEO label at the Earth stop's camera distance; a NEO's label shows from 0.45 times its distance. `copy.labels.ts`: non-empty, no alarm words ("danger", "threat", "most dangerous", "hazardous" alone), American spelling; the Earth label does not contain "pip".
- [ ] Runtime check, screenshots on the far and close-pass fixture days (`?fixture=far`, `?fixture=close`) at 1280 by 800 and 390 by 844: the opening frame (no NEO label), mid pull-back (some labels shown, farther ones not yet), the Moon stop (the "Moon" and "Earth" labels), Today (every NEO named or counted in "+N nearby", none overlapping, the hazardous one gold and calm); a tap on a label opens its panel; a NEO view shows no Scene label. Also the real day the check runs on. The builder says what was not seen.
- [ ] Reduced motion: the page opens on Today with the labels shown and nothing moving (how you checked).
- [ ] Labels are buttons with accessible names (name, Miss distance spelled out, "Closest", the Potentially hazardous explanation); say how they sit in the Tab order and how you checked.
- [ ] `./wf check` passes.

## Comments

- 2026-12-06 (20:47 EST): cut by a subagent of the chief of staff from the gap list and the user's words above, after reading `VariantA.tsx` on `prototype-scale`, `NeoObject.tsx`, `EarthPip.tsx`, `MoonOrbitRing.tsx`, `SceneCanvas.tsx` and tickets 06, 07, 10, 12 and 13. Decided without the user: the "Closest today: <name>" line the gap list also names is in ticket 16 (it lived in the prototype's readout panel, which is 16's file), not here; this ticket's in-Scene "Closest" tag covers the Scene. Also: the label spells out "lunar distances" where it fits, because "LD" is jargon to a kid.
