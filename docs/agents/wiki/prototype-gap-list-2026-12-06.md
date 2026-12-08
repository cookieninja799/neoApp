# The prototype against master: a gap list, 2026-12-06

What the `prototype-scale` branch showed that `master` did not, as read on 2026-12-06 at about 20:35 EST. A dated record, not the state of the code. Related: [scale-and-wow-factor](scale-and-wow-factor.md), [opus-builders-for-larger-tickets](opus-builders-for-larger-tickets.md).

- 2026-12-06, about 20:30 EST, the user, looking at the dev build of `master` with connected-system 01 to 05, 08, 09 and 11 landed: "not all tickets have landed of course but i consider this a small regression when compared for our prototypes". Minutes before: the readout wording "Closer than Earth" made no sense to them, and "we should start at earth scale then zoom out on app launch".
- The ninth chief-of-staff session had an Opus subagent compare the two from code and committed screenshots. It ran neither app, and no screenshot showed `master` with all landed tickets together, so how the parts look together was inferred. `master` was at `cookieninja799/neoApp@6b56940`.

## In the prototype and in no ticket (most noticeable first)

1. No NEO names in the Scene. Prototype A (`VariantA.tsx`) drew each NEO as a clickable pill (name, lunar distances, a "Closest" tag, gold if potentially hazardous) that appeared as the pull-back passed it. `NeoObject.tsx` on master drew grey dots with trails; a name showed only after a tap.
2. No "Earth" or "Moon · 1 LD" labels at middle distances. `EarthPip.tsx` labelled Earth only under 2 px, with a long sentence; the Moon was an unlabelled dot.
3. The Moon's orbit ring was drawn at 0.55 opacity at every distance (`MoonOrbitRing.tsx`), so a line crossed the opening Earth frame. The prototype faded it in between 12 and 36 Earth radii.
4. The readout and the legend stacked at bottom centre and overlapped once ticket 09 added the trails line (the user's screenshot shows it), and covered the lower part of Earth at the opening. The prototype had a compact readout top-left and a stop rail on the right.
5. No clickable "Closest today: <name>" from the first frame.

## Specified, built weaker than the prototype

1. Ticket 05, opening Earth size: `DEFAULT_EARTH_SHARE = 0.4` in `track.ts` (Earth about 40% of the height, camera about 6 radii out); the prototype opened with Earth about 85% of the frame. Ticket 13's "about 3 Earth radii" was wrong on this.
2. Ticket 05, camera path: one 22.7 degree elevation along the whole track; the prototype rose from about 9 to about 55 degrees and flattened the NEOs' vertical spread, so its Today view read as circles around Earth.
3. Ticket 09's rock: a flat-shaded icosahedron, against prototype C's noise layers and rimmed craters; ticket 07 may not edit it.
4. NEO-view lighting: the canvas lights were flat; prototype C used a dim ambient and a strong sun.
5. Ticket 06's pulse was specified "thin, faint"; prototype B's broad glowing wavefront was its most striking frame.
6. Ticket 07 lacked prototype C's two-disc picture and its named nearest-to-farthest list.

## Worse for a kid or layman

- Stops named "Nearest" and "Today" read as places ("Farther out than Today").
- "light takes 0.13 s to reach it" never said what "it" is; the distance shown was the camera's with no heading.
- "pip" in the Earth label is jargon.
- On a phone the readout and legend took about a third of the screen.

## The subagent's candidate tickets

1. In-scene labels: NEO name pills, Earth and Moon labels (M; shares anchors with 06).
2. Opening and camera path as in the prototype: Earth at about 80%, rising elevation, the ring fading in (S to M; touches `track.ts`, after 07).
3. Readout declutter: fix the overlap, compact readout with a stop rail, plain stop names (S to M; the legend is 10's file, after 10).
4. Runner-up: the rock and NEO-view lighting at prototype C's quality (M, after 07).

What the user chose is recorded below as dated lines.

- 2026-12-06, about 20:38 EST, the user, asked whether to write the four as tickets on Opus builders: "yes write all four on opus builders".
- 2026-12-06, by 20:50 EST, an Opus subagent wrote them as connected-system 14 (names in the Scene), 15 (opening and camera path), 16 (readout declutter, with "Closest today" moved into it) and 17 (rocks, light and pulse), on `master` at `cookieninja799/neoApp@7f834e6`. 16 was `needs-info` on one question: on a phone, may the legend fold into a "Key" button with only its first line showing (the writer recommended yes, phone only). The same commit corrected ticket 13's "about 3 Earth radii" (the code gave about 6 on desktop); the same wrong figure stayed in ticket 12 item 6 and spec Slice 3.
- 2026-12-06, about 20:56 EST, the user answered 16's open question: "yes to 16 phone only, keep neon paused". The legend folds into a "Key" button on a phone only; 16 is `ready-for-agent`.
- The ninth retro ([retro-2026-12-06-ninth-cos-session](retro-2026-12-06-ninth-cos-session.md)) traced where the features were lost: the spec set Earth at 40% as a default, name pills were never a spec line, and the spec writer read the prototype second-hand.

See also: [hud-at-the-right-moment-2026-12-07](hud-at-the-right-moment-2026-12-07.md), the user's 2026-12-07 verdict on a preview of tickets 15, 16 and 17.

## 2026-12-07, about 20:31 EST: the first prototype is still the reference

After tickets 15 and 16 landed and the user had looked at the three-variant HUD prototype, the user told the fifteenth chief-of-staff session, as an addition to its handoff:

"I still think we should use the prototype as a reference. I still was genuinely more impressed with our original prototype than any other iteration that came afterwards and the aim of everything we did after that first prototype is to bring all the things that we did in that first prototype together, and somehow we're still failing"

"Our original prototype" is the three-variant `prototype-scale` branch of 2026-12-06 ([scale-and-wow-factor](scale-and-wow-factor.md)), not the HUD prototype of 2026-12-07: asked, the user confirmed minutes later, "yes the prototype-scale one from 12-06". The chief of staff's reading of what follows, not confirmed by the user: a ticket's builder and reviewers get the prototype itself to compare against (run side by side, or its screenshots), not a description of it; the ninth and thirteenth retros found the features were lost where someone read the prototype second-hand. This is the third time the user said the build falls short of it (2026-12-06 "a small regression"; 2026-12-07 "regressed from the prototype"; this).
