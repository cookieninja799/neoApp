# Standards review: `connected-system-12` (`f1977eb` vs `61999fa`)

Reviewed against [docs/agents/standards.md](../../../docs/agents/standards.md), [docs/VISION.md](../../../docs/VISION.md) (Principles), and the Fowler smell baseline in `.agents/skills/code-review/SKILL.md`.

## Findings

### Non-blocking (judgement calls)

1. **`formatKilometers` lacks an `isUsable` guard; `earthCaption` and `moonOrbitCaption` duplicate the check** — `src/lib/scene/copy.ts:42-44, 167-170, 178-180` (baseline smell: *Duplicated Code* / consistency).
   - Every other formatter in `src/lib/scene/copy.ts` (`formatKilometersForSentence`, `formatLunarDistances`, `formatMoonRatio`, `formatDegrees`, `formatDuration`) guards with `if (!isUsable(x) || x < 0)`. `formatKilometers` itself remains unguarded.
   - `earthCaption` and `moonOrbitCaption` both add `if (!isUsable(...) || ... < 0)` to drop the km clause (returning `"Earth"` and `"The Moon's orbit, ..."` rather than `"0 km"`), so they still need their own branch to omit the phrase, though `formatKilometers` remains unprotected if called directly elsewhere in the module.

### Pre-existing note (not introduced by this diff)

- **`SCENE_LEGEND_DRAWN` is an unused export in production code** — `src/lib/neo/overlay.ts:8` is imported only by `src/lib/neo/overlay.test.ts:5, 147`. Left untouched in this diff because `12-wording-fixes.md` scoped `overlay.ts` edits to `MOON_ORBIT_LABEL` only.

## Checklist from brief

- **American spelling & alarm words:** All new and changed user-facing strings (`"Moon's orbit, in true proportion"`, `"about the same width as"`, `"Earth"`, `"The Moon's orbit, ..."`, `"not in true proportion"`, `"Close to ..."`, `"Farther out than ..."`) use American spelling and contain no alarm words (`docs/agents/standards.md`, `docs/VISION.md` Principles 2, 4, 5).
- **Tests assert something real:** On `61999fa`, `earthCaption(NaN)` returned `"Earth, NaN km across"` and `moonOrbitCaption(NaN, 1)` returned `"The Moon's orbit: NaN km, 1 lunar distance"`, so the new NaN assertions in `src/lib/scene/copy.test.ts:149-158` fail on the old code.
- **Every existing test edited in the diff (3 total, none weakened):**
  1. `src/lib/neo/overlay.test.ts:150` — updated `MOON_ORBIT_LABEL` expectation from `"Moon's orbit, to scale of nothing else"` to `"Moon's orbit, in true proportion"` to match the new constant. Not weakened.
  2. `src/lib/scene/copy.test.ts:160` — renamed `"is calm and non-empty, even for an alarming-sounding name"` to `"is calm and non-empty for the captions it words"`. Assertions inside are unchanged; the old title claimed to pass an alarming-sounding name while passing `"2024 AB"`. Not weakened.
  3. `src/lib/scene/readout.test.ts:78-87` — updated test title and pinned strings from `Closer than ${first.name}` / `Beyond ${last.name}` to `Close to ${first.name}` / `Farther out than ${last.name}` to match the updated `closerThanLabel` and `beyondLabel` functions. Not weakened.
- **Magic numbers, `any`, `ts-ignore`, dead code:** None introduced by this diff.
- **Strings pinned in tests vs. components:** `SceneLegend.tsx` and `SceneLegend.test.tsx` both import `MOON_ORBIT_LABEL` directly; `git grep` across `src/` shows no remaining `"Beyond "` or `"to scale"` strings, and `"Closer than"` appears only in an unrelated comment in `src/lib/scene/trackController.ts:36`.
