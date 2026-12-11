# 27: A thin horizontal line crosses the opening Earth frame (beat 1)

Parent spec: [../spec.md](../spec.md) (beat 1, "What are NEOs?"). Filed from [the first-prototype coverage check](../../../research/2026-12-11-prototype-coverage.md), row 24 and "No ticket yet" 4, on the user's 2026-12-11 word that art direction waits until `master` covers the first prototype ([wiki](../../../agents/wiki/art-direction-2026-12-08.md), last section).

## What to build

What was seen (headless Chromium with SwiftShader, so it may be a render artifact): on the opening frame, desktop and phone, far and close fixture days, a thin horizontal line crosses the frame behind or over Earth's top edge and ends at a small Moon dot. Evidence from the research's scratch shots, not committed: `t-far-1280-a-beat1.png` and `far-390-1-beat1.png`.

The suspect and why it is not proven: the Moon's orbit ring. Connected-system 15 and the prototype (`VariantA.tsx`: `lerp(0.16, 0.96)` for the camera's rise and `smoothstep(12, 36)` for the ring's fade) hide the ring within about 12 Earth radii of the camera; `src/lib/scene/ringFade.ts` (`MOON_RING_FADE_START_EARTH_RADII = 12`) and `src/components/Scene/MoonOrbitRing.tsx` implement it. The opening camera sits about 1.2 radii from Earth at a low pitch (about 9 degrees), so a ring seen edge-on would draw a horizontal line, and a ring that fades to zero should draw nothing. The line may instead be something else: the equator or terminator in `earthShaders.ts`, a trail (`NeoTrail.tsx`), the Moon's own path, or the Earth's pip. Source not identified.

Wanted: find what draws the line (disable the layers one at a time in a browser, or read the draw calls), then hide or fade it as the gap list's item 3 and connected-system 15 intended: no hairline across the opening Earth. If it is only a software-rendering artifact that a real GPU does not draw, say so in the ticket's Comments and close it as `wontfix`.

**Blocked by:** None.

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser, ideally with a real GPU, and a person's eye.

**Removes:** The line (whatever draws it, at the opening frame).

**Size:** S.

**Status:** done (2026-12-11, on branch guided-tour-27, not merged)

Files you own: whichever of `src/components/Scene/MoonOrbitRing.tsx`, `src/lib/scene/ringFade.ts` and `ringFade.test.ts`, `src/components/Scene/NeoTrail.tsx`, `src/components/Scene/earthShaders.ts` the cause turns out to be; say which.

- [x] Tests first, seen failing (if the cause is the ring's fade): a pure test that the opacity at the opening camera distance is zero, or whatever the cause needs.
- [x] Runtime check: the opening frame, beat 1, at 1280 by 800 and 390 by 844 on both fixture days, with no horizontal line across Earth; the cause named in the README of `docs/plans/guided-tour/runtime-checks/` for this ticket, with the before and after shots.
- [x] `./wf check` passes.

## Comments

- 2026-12-11 (builder gt27): **Cause:** the light ruler's rings at 10 and 100 lunar distances (`RulerLayer.tsx`), drawn at 0.28 at every camera distance and seen edge-on from the opening camera. Not the Moon's ring (already at 0 there). Real, not a software artifact: ANGLE Metal on an Apple M5 Pro draws it too. Fix: they take the Moon ring's fade (`rulerRingOpacity`, `ringFade.ts`). Files: `ringFade.ts`, `ringFade.test.ts`, `RulerLayer.tsx`. Runtime check: [2026-12-11-ticket-27](../runtime-checks/2026-12-11-ticket-27/README.md), 37 passed (before the fix: 18 failed). The three new tests were seen failing first.
- Decided without the user: the 10 and 100 rings use the Moon ring's curve and distances (hidden within 12 Earth radii, full from 36), so the three come in together; as a result they are also hidden at the Earth stop in free exploration, like the Moon's ring.
- Decided without the user: the "10 lunar distances" and "100 lunar distances" labels hide while their rings are hidden. The Moon's label stays: the Moon is still drawn.
- Decided without the user: the fade also holds during a light run. The camera holds still, so a run started at the Earth stop shows the pulse without the 10 and 100 rings or their labels (partly drawn between 12 and 36 Earth radii), as the Moon's ring already did. Raised by the spec review.
- 2026-12-11 reviews (both Claude Sonnet, the builder's own model, as the brief set; no hard violation, nothing blocking). Spec: the light run line above; the beat number in the runtime check's README, fixed. Standards, judgement calls left as they are:
  - `RulerLayer.tsx` works out the layout and ring opacity in both frame hooks (the labels' at priority -3, so they can trail their rings by a frame; the rings' at 0).
  - The ruler derives the Moon ring's scale and the camera distance its own way, not as `MoonOrbitRing` reads them; the two must stay in agreement.
  - The ring's material is reached through `group.children[0]`, not a ref on `<Line>`.
  - `MOON_RING_FADE_*` now governs the ruler's rings too; `moonRingScale` names both a function and a parameter.
- 2026-12-11 second reviews, both Claude Opus, no fix round: `DONE spec-review gt27-spec1: 0 blocking findings, 5 non-blocking`; `DONE standards-review gt27-std1: 0 blocking findings, 2 non-blocking`.

- 2026-12-11 (triage, for the chief of staff): Prototype gap (gap list item 3, coverage row 24). Ready as an investigation with its own exit: disable the layers one at a time in a browser (ring first: `MoonOrbitRing.tsx`, `ringFade.ts`), name the cause, hide or fade it; if it is a software-rendering artifact, close as wontfix saying so. Decided without the user: if the cause is the Moon's ring, the fix is a zero opacity at the opening camera distance, not a new fade curve.

- 2026-12-11 (filed by an agent for the chief of staff, from the coverage research): `needs-triage`, not read by the user. The line was seen only in headless software rendering; confirm it is not an artifact before changing code. Related but different: connected-system 23 (a pale line across the rock at a NEO view, needs-triage) and guided-tour 20 (a ring around the rock at a NEO view).
