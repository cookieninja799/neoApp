# 12: Wording fixes nobody owns

Parent spec: [../spec.md](../spec.md) (Slice 8 legend wording, Slice 9; `docs/VISION.md` principles 2, 3 and 6).

## What to build

Five small on-screen wording fixes found in reviews of tickets 03 and 04 that no other ticket owns. The audience is the vision's: a curious visitor with no astronomy background, a kid or a layman, who reads these words on the legend, the captions and the term explanations and has no one to ask. Each line must say what is true in plain words, and use the glossary's own terms (`GLOSSARY.md`: **True proportion**, **Compressed view**).

1. **The Moon's orbit label.** `MOON_ORBIT_LABEL` in `src/lib/neo/overlay.ts` reads "Moon's orbit, to scale of nothing else". Since ticket 04 the orbit is in true proportion with Earth and the NEOs, so the label is wrong, and it shows in the legend of every screenshot. Source: `docs/agents/handoffs/briefs-2026-12-06/pc-coord-report.md` ("Open words", item 4) and ticket 04's Comments. Replace it. Its test (`overlay.test.ts` line 150) pins the old string and changes with it. `SceneLegend.tsx` imports the constant and is owned by ticket 10 (the legend line by mode): do not edit that file here, so this ticket changes the constant's value and the two tests only. Whether the label should read differently in the compressed view is ticket 10's to decide, and ticket 10 may replace the constant; if it has by the time this is built, do only items 2 to 5.
2. **"1 times".** `formatMoonRatio` in `src/lib/scene/copy.ts` (lines 106 to 108) says "about 1 times as wide as" for a ratio from 1 to 1.04, where `0.99` already says "about the same width as". Make a ratio that rounds to 1 say "about the same width as".
3. **"NaN km".** `formatKilometers` (`copy.ts` lines 40 to 42) has no finite and non-negative guard, so `earthCaption(NaN)` and `moonOrbitCaption(NaN, 1)` print "NaN km". Guard it as the module's other formatters do (`isUsable`), and fall back to the caption without the number.
4. **"Not to scale".** The `lunarDistance` explanation in `src/lib/terms.ts` (line 61) says compressed distances are "not to scale", a phrase the glossary's **True proportion** entry lists under `_Avoid_`. Say "not in true proportion" instead.
5. **A test name that overstates.** `copy.test.ts` lines 149 to 153, "is calm and non-empty, even for an alarming-sounding name", passes the neutral name "2024 AB". Either pass a name that contains an alarm word and assert the output stays calm, or rename the test to say what it checks.

Items 2 to 5 are the four non-blocking findings of the post-landing re-review of ticket 03 (`docs/agents/handoffs/briefs-2026-12-06/rereview-cs03-spec-findings.md` and `rereview-cs03-standards-findings.md`, also recorded in ticket 03's Comments). Tickets 06, 07 and 10 do not edit `copy.ts` or `terms.ts`, so these changes do not collide with them.

**Recommended wording for item 1 (a recommendation, not decided):** "Moon's orbit, in true proportion". Shorter alternatives: "Moon's orbit" alone (the legend line already says distances are in true proportion), or "Moon's orbit (about 384,400 km from Earth)" (a true number). The recommended line keeps the legend's habit of saying what is real, which is what principle 3 asks.

- Open question (user): (2026-12-06, from cutting 12) What should the label on the Moon's orbit ring in the legend say now that the orbit is drawn in true proportion? Today it says "Moon's orbit, to scale of nothing else", which is no longer true. For example, the legend would read "Moon's orbit, in true proportion". Recommended: "Moon's orbit, in true proportion". (`MOON_ORBIT_LABEL`)

**Blocked by:** None.

**Stops at:** None.

**Where:** routine.

**Removes:** The "to scale of nothing else" label, the "1 times" sentence and the "not to scale" phrase.

**Size:** S.

**Status:** needs-info

Files you own: `src/lib/neo/overlay.ts` and `overlay.test.ts` (the constant and its test only), `src/lib/scene/copy.ts` and `copy.test.ts`, `src/lib/terms.ts` and `terms.test.ts`. Do not edit `SceneLegend.tsx` or any component. American spelling, no alarm words.

- [ ] Tests first: `overlay.test.ts` expects the new label; `copy.test.ts` has a case that a ratio of 1 and 1.04 does not say "1 times" and that `earthCaption(NaN)` and `moonOrbitCaption(NaN, 1)` contain no "NaN"; `terms.test.ts` asserts the `lunarDistance` explanation does not contain "to scale". All seen failing first.
- [ ] Item 5's test passes a name with an alarm-sounding word, or is renamed to what it checks.
- [ ] `./wf check` passes.

## Comments

- 2026-12-06: cut by a subagent of the chief of staff from the carried-over "four small 03 items" and the open `MOON_ORBIT_LABEL` word. Checked that no ticket owns the label: ticket 10 owns `SceneLegend.tsx` and the legend line by mode but not `overlay.ts`; 06 and 07 do not touch either. The ticket waits at `needs-info` only for the user's yes on item 1's wording; items 2 to 5 need no decision, so the chief of staff may split them out as `ready-for-agent` if they should not wait.
