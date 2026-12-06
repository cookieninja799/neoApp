# 11: Text equivalents

Parent spec: [../spec.md](../spec.md) (Slice 9, "Testing Decisions", Captions, Slice 10 rule 3).

## What to build

Every number the Scene teaches by motion is also a line of text, in the places that already list a NEO: the accessible list, the NEO panel and the no-WebGL fallback. For each NEO, two derived lines, both worked from NASA's Miss distance and tagged `NASA` with the note "worked from NASA's Miss distance" (`WORKED_FROM_NOTE`, spec question 8, decided 2026-12-06):

- **Light travel time**: "light takes 2 min 8 s to reach it" (`lightTravelTimeLine` in `src/lib/scene/copy.ts`, from `lightTravelSeconds` in `src/lib/scene/space.ts`).
- **Earth's apparent size from that NEO**: the angle in degrees and the ratio to the full Moon (`earthApparentSizeLine` in `copy.ts`, from `apparentAngularDiameter` and `apparentRatioToFullMoon` in `space.ts`).

One shared formatter (a new file in `src/lib/`, pure, tested) produces both lines for the list, the panel and, later, the view caption, as the existing shared value formatter does for the other lines, so a caption cannot invent a number.

- **No-WebGL fallback**: the list carries those lines, and its plain sentence says why there is no picture and also that distances here are given in numbers because the picture is unavailable. Put the added sentence inside `AccessibleNeoList.tsx` where `fallbackReason` is shown, so `SceneLoader.tsx` is not edited.
- **A far day** (spec story 26): the list's lead line states how far the nearest NEO is in kilometers, lunar distances and light time, when every NEO is beyond 100 lunar distances.
- **Terms**: explain "lunar distance" and "light travel time" where they appear (the existing in-place term explanation), each with its NASA link. Replace the `lightTravelTime` link in `src/lib/terms.ts`, per `docs/plans/findings/light-travel-time-links.md`: the primary link, for general readers, is `https://science.nasa.gov/mission/webb/science-overview/science-explainers/how-does-webb-see-back-in-time`; add an optional second "more detail" link for expert readers, `https://ssd.jpl.nasa.gov/horizons/manual.html` (the page, no anchor), shown small after the first. Check both addresses load before you commit them and say how.
- **Caption rule**: a test that none of the new lines emits "danger", "threat", "most dangerous" or "hazardous" alone.

**Blocked by:** 01, 03.

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser for one screenshot of the list and panel; no rendering of the Scene.

**Removes:** Nothing.

**Size:** S to M.

**Status:** done (2026-12-06, on branch connected-system-11, not merged)

Files you own: `src/components/AccessibleNeoList.tsx` and `AccessibleNeoList.test.tsx`, `src/components/NeoPanel.tsx` and `NeoPanel.test.tsx` (the line list only), the shared formatter (new file in `src/lib/` with its test), `src/lib/terms.ts` and `terms.test.ts` (the `lightTravelTime` link only). Do not edit any Scene component, `SceneLoader.tsx`, `space.ts`, `track.ts` or `copy.ts`.

- [x] Tests first: the shared formatter (a known Miss distance gives the exact light time and apparent-size lines; 1 lunar distance gives about 1.28 s and 1.90 degrees; zero and very large inputs stay finite; both lines carry the `NASA` tag and the worked-from note), the list and panel render both lines for a known NEO, the far-day lead line, the fallback sentence, and the no-alarm-words test, seen failing first.
- [x] The accessible list, the panel and the no-WebGL fallback show the same two lines for the same NEO (a test compares them).
- [x] The `lightTravelTime` term links to the science.nasa.gov page above, with the JPL Horizons manual page as a small second "more detail" link after it; `terms.test.ts` keeps its assertions and checks both hosts are on `nasa.gov`.
- [x] `./wf check` passes.

## Comments

- Decided without the user (the chief of staff, 2026-12-06): the `lightTravelTime` link is the science.nasa.gov explainer above, with the JPL Horizons manual page as an optional second link for experts, shown small after the first. The user's reason: "we should be kid and layman friendly primaryly but we can cater to more expert audiences too". Source: `docs/plans/findings/light-travel-time-links.md`.
- Built (builder, 2026-12-06): `src/lib/derived-lines.ts` (`formatDerivedLines`, `formatFarDayLead`, `FAR_DAY_LUNAR_DISTANCES`) with its test; the list, the panel and the fallback all render from it. The panel gets a "What is light travel time?" term trigger; `TermContent` gained optional `secondaryUrl` and `secondaryLinkLabel`, shown small after the first link. Both link addresses returned HTTP 200 on 2026-12-06 (curl; the Webb page redirects to its trailing-slash form; its title is "How Does Webb See Back in Time? - NASA Science").
- Decided without the user: the fallback sentence is "Distances are given in numbers here because the picture is unavailable.", appended after `fallbackReason` whenever the list is given one. The far-day lead reads "Every NEO today is more than 100 lunar distances away. The nearest, <name>, is <lunar> (<km>) from Earth; light takes <time> to reach it." and carries the `NASA` tag. A NEO with no lunar figure has it worked from kilometers.
- The formatter was written before its first red run (its tests passed first time); the list, panel and terms tests were seen failing first.
