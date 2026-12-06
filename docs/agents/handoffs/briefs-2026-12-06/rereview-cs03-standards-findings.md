# Standards review: connected-system 03 (Words)

Reviewed commits `b31b8c0` and `de5c7cd` (`GLOSSARY.md`, `src/lib/terms.ts`, `src/lib/terms.test.ts`, `src/lib/scene/copy.ts`, `src/lib/scene/copy.test.ts`) against `docs/agents/standards.md`, `docs/agents/domain.md`, `.agents/skills/domain-modeling/GLOSSARY-FORMAT.md`, `.agents/skills/code-review/SKILL.md`, and `docs/plans/connected-system/issues/03-words.md`.

## Blocking

no findings

## Non-blocking

1. **Test name overstates what it asserts** — [src/lib/scene/copy.test.ts](file:///home/cookieninja/projects/neoApp-rereview-cs03-standards/src/lib/scene/copy.test.ts#L149-L153)
   - **Rule / expectation**: Tests should accurately describe what they assert (review brief: "tests whose name overstates what they assert").
   - **Where**: `it("is calm and non-empty, even for an alarming-sounding name", ...)` passes `"2024 AB"` to `todayCaption("2024 AB", 100)`.
   - **What was checked**: Read `src/lib/scene/copy.test.ts` lines 149–153 and `src/lib/scene/copy.ts` lines 175–180. `"2024 AB"` is a neutral designation, not an alarming-sounding name (and `todayCaption` interpolates `closestName` verbatim, so an alarming word in `closestName` would fail `expectCalmAmericanText`).

2. **Glossary `_Avoid_` phrase `"to scale"` used in `lunarDistance` explanation** — [src/lib/terms.ts](file:///home/cookieninja/projects/neoApp-rereview-cs03-standards/src/lib/terms.ts#L61)
   - **Rule**: `docs/agents/domain.md` ("Use the glossary's vocabulary": don't drift to synonyms the glossary explicitly avoids) and `GLOSSARY.md` line 21 (`True proportion` lists `_Avoid_: To scale, real scale`).
   - **Where**: `TERMS.lunarDistance.explanation`: `"...where the page says its distances are compressed, they are not to scale."`
   - **What was checked**: Read `GLOSSARY.md` lines 19–21 and `src/lib/terms.ts` lines 57–64. Using `"not in true proportion"` would avoid the glossary's `_Avoid_` phrase.

3. **Inconsistent non-finite/negative input guard in `formatKilometers`** — [src/lib/scene/copy.ts](file:///home/cookieninja/projects/neoApp-rereview-cs03-standards/src/lib/scene/copy.ts#L40-L42)
   - **Rule**: Internal consistency across the module's formatters (smell baseline / defensive formatting).
   - **Where**: `formatKilometers(kilometers)` (used by `earthCaption` and `moonOrbitCaption`) calls `formatNumber(Math.round(kilometers), 0)` without checking `isUsable(kilometers)` or `kilometers < 0`, unlike `formatKilometersForSentence`, `formatLunarDistances`, `formatDegrees`, and `formatDuration`.
   - **What was checked**: Read `src/lib/scene/copy.ts` lines 40–70 and 120–131. Passing `NaN` to `earthCaption` or `moonOrbitCaption` produces `"NaN km"`.
