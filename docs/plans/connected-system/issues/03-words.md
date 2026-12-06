# 03: Words

Parent spec: [../spec.md](../spec.md) (Slice 8 legend wording, Slice 9, "Terms for `domain-modeling`", Further Notes).

## What to build

The project's words say the same thing as the Scene will: distances in true proportion by default, compressed only where the page says so. This ticket changes the words only, and no component.

- **`GLOSSARY.md`**: the entry for **Scene** says "its compressed distances are invented"; rewrite it so it is true after the vision's reword of 2026-12-06 (read `docs/VISION.md`, principle 2). Add entries for **True proportion** (the layout where distances and sizes keep their real ratios, other than the markers' pixel floor), **Compressed view** (the named layout of today's Scene, labeled wherever it appears), **Track** (the one camera path through the Scene), **Stop** (a named place on the track), **Light travel time** (how long light takes to cross a distance) and **Pixel floor** (the smallest drawn size of a marker). Follow the glossary's own form (definition, then `_Avoid_`) and the `domain-modeling` skill (`.agents/skills/domain-modeling/SKILL.md`).
- **Terms content** (`src/lib/terms.ts` and its test): add a `lightTravelTime` term with an explanation and a NASA or JPL link (a primary source, whose address you check is real and on a `nasa.gov` host), and update the `lunarDistance` explanation, which today calls the lunar distance "the Scene's yardstick" and says nothing of the true-proportion layout. `terms.test.ts` counts the required terms: update that count and list for the new term, and keep every other assertion as it is.
- **Strings as exported constants** in a new `src/lib/scene/copy.ts`, American spelling, each with a test that it is non-empty and free of the alarm words the project avoids ("danger", "dangerous", "threat", "most dangerous", "hazardous" on its own; "Potentially hazardous" is the allowed form):
  - the legend line for the true view: "Distances in true proportion; markers drawn larger than true size";
  - the legend line for the compressed view: "Distances compressed";
  - the labels for a "Distances: true / compressed" control and its two options;
  - the line for the Earth under a pixel: "Earth, smaller than a pixel at this scale";
  - the three pull-back captions as functions of numbers passed in (never computing the numbers themselves): "Earth, 12,742 km across", "The Moon's orbit: 384,400 km, 1 lunar distance", "Today's NEOs: closest <name> at <n> lunar distances";
  - the "drawn" notes: "The rock is drawn larger than life to be seen; Earth and the Moon are at their true apparent size";
  - the plain sentence for the view from a NEO as a function of a distance in lunar distances, a distance in kilometers and the ratio to the full Moon: "From here Earth is 38 million km away (100 lunar distances) and looks about 1/27th as wide as the full Moon does from your backyard";
  - the light-travel-time line ("light takes 2 min 8 s to reach it") as a function of seconds, formatting seconds, minutes and hours; and the Earth's-apparent-size line, as a function of degrees and a ratio.

  The functions take their numbers as arguments. They do not import ticket 01's module (built at the same time); a later ticket wires the numbers.
- The README line "distances compressed" is not changed here (scene-rebuild ticket 21 owns the README).

**Blocked by:** None.

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Built on the main PC; the `Where` is local, not `routine`, so a scheduled run does not pick it while a pane is on it.

**Removes:** The stale sentence in the Scene's glossary entry ("its compressed distances are invented") and the "yardstick" wording in the lunar distance explanation.

**Status:** done (2026-12-06, merged to master as de5c7cd)

Files you own: `GLOSSARY.md`, `src/lib/terms.ts`, `src/lib/terms.test.ts`, new `src/lib/scene/copy.ts` and `copy.test.ts`. Do not edit any component, `docs/VISION.md`, `README.md`, `src/lib/scene/values.ts`, `space.ts` (ticket 01's) or `track.ts` (ticket 02's).

- [x] Tests first: `copy.test.ts` (every string and every function's output is non-empty, has no alarm word, uses American spelling in the words you can check, and each number function formats a known case as written above, for example 128 seconds gives "2 min 8 s", 1.28 seconds gives a seconds form, 100 lunar distances at 38 million km gives the 1/27th sentence), and the extended `terms.test.ts` for `lightTravelTime`, both seen failing before the change.
- [x] `GLOSSARY.md` no longer says the compressed distances are invented, has the six new entries, and uses `_Avoid_` lines in the existing form.
- [x] The existing assertions in `terms.test.ts` are kept; only the term count and list are extended.
- [x] No component, vision or README file is changed; `./wf check` passes.
- [x] The report lists every exported name in `copy.ts` for the tickets that will use them (04, 05, 06, 07, 10, 11).

## Comments

- Answered (user, 2026-12-06): settled on the spec's recommendation by the chief of staff; the user agreed, "Yes, apply all of it" (spec question 6). The question as asked: (2026-12-06, from cutting 03) Should a desktop visitor see a small "Distances: true / compressed" control at the overview, true by default? Recommended: yes. (Spec question 6.) Write the control's labels as constants; they are words only here and cheap to drop or reword.
- Answered (user, 2026-12-06): settled on the spec's recommendation by the chief of staff; the user agreed, "Yes, apply all of it" (spec question 8). The question as asked: (2026-12-06, from cutting 03) For numbers worked out from NASA's Miss distance (light travel time, how big Earth looks from a NEO), should the page tag them `NASA` with a short "worked from NASA's Miss distance", or add a third tag? Recommended: reuse `NASA` with the note. (Spec question 8.) Write the "worked from" note as its own constant so the wording is one edit.
- Answered (user, 2026-12-06): "Yes, with a labeled pip" (spec question 3); the recommendation stands, so the label `EARTH_UNDER_PIXEL_LABEL` may need to say "pip" when ticket 06 wires it. Question as asked: (2026-12-06, from cutting 03) On a day when every NEO is more than 100 lunar distances away, is it right that Earth shows under a pixel, with the label "Earth, smaller than a pixel at this scale"? Recommended: yes. (Spec question 3.) The label is one constant.
- Built on the stated defaults: the control labels (`DISTANCE_CONTROL_*`), the "worked from" note (`WORKED_FROM_NOTE`) and the Earth-under-a-pixel label (`EARTH_UNDER_PIXEL_LABEL`) are each one named constant.
- Decided without the user: the NASA link for `lightTravelTime` is NASA Space Place, "What Is a Light-Year?" (`https://spaceplace.nasa.gov/light-year/en/`, HTTP 200 on 2026-12-06, says light travels 300,000 km per second). No CNEOS or JPL page on light travel time was found; this is the closest confirmed page.
- Decided without the user: the "ratio to the full Moon" argument is Earth's apparent width over the full Moon's (so 1/27th is about 0.037); at or above 1 the sentence says "about N times as wide as". Lunar distances show 2 decimals under 10, 1 under 100, none above.
- Post-landing review (2026-12-06, a fresh re-review the user asked for, since the first round's output was not kept; reviewers agy gemini-4-hydrogen-medium spec and standards, findings in `docs/agents/handoffs/briefs-2026-12-06/rereview-cs03-spec-findings.md` and `docs/agents/handoffs/briefs-2026-12-06/rereview-cs03-standards-findings.md`): no blocking finding on either axis. Non-blocking, for whoever next touches the files: `formatMoonRatio` says "about 1 times as wide as" for a ratio from 1 to 1.04 (`copy.ts:106-108`); `formatKilometers` (`copy.ts:40-42`) has no finite guard, so `earthCaption(NaN)` prints "NaN km"; the test "is calm and non-empty, even for an alarming-sounding name" (`copy.test.ts:149-153`) passes a neutral name; the `lunarDistance` explanation says "not to scale" where the glossary's True proportion entry lists that as an `_Avoid_` phrase (`terms.ts:61`).
