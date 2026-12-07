# Spec review: connected-system-12 (`f1977eb` vs `61999fa`)

Ticket: `docs/plans/connected-system/issues/12-wording-fixes.md`
Checks: `./wf check` passed on `f1977eb` (294 tests, per brief; not rerun).

## Item-by-item check

1. **`MOON_ORBIT_LABEL`:** Passes. On `origin/master`, `MOON_ORBIT_LABEL` was still `"Moon's orbit, to scale of nothing else"`. On `connected-system-12`, `src/lib/neo/overlay.ts:65` sets `MOON_ORBIT_LABEL = "Moon's orbit, in true proportion"`, and `src/lib/neo/overlay.test.ts:53` pins `"Moon's orbit, in true proportion"` (would fail before the change).
2. **"1 times":** Passes. `formatMoonRatio` in `src/lib/scene/copy.ts:106-111` checks `if (formatNumber(ratio, 1) === "1") return "about the same width as";` when `ratio >= 1`. `src/lib/scene/copy.test.ts:168-174` tests `viewFromNeoSentence` with `[1, 1.04, 0.99]`, asserting `"about the same width as"` and not `"1 times"` (would fail before the change for `1` and `1.04`).
3. **"NaN km":** Passes with one non-blocking note. `earthCaption` (`src/lib/scene/copy.ts:167-172`) and `moonOrbitCaption` (`src/lib/scene/copy.ts:174-182`) guard `!isUsable(x) || x < 0` and fall back to `"Earth"` and `` `The Moon's orbit, ${lunarDistancePhrase(lunarDistances)}` `` without `"NaN"`. `src/lib/scene/copy.test.ts:149-158` verifies `[NaN, Infinity, -5]` (would fail before the change). *Non-blocking note:* `formatKilometers` itself (`src/lib/scene/copy.ts:40-42`) was left unguarded rather than guarded directly, though it is unexported and its only other caller (`formatKilometersForSentence`, lines 46-54) already guards `!isUsable(kilometers) || kilometers < 0`.
4. **"Not to scale":** Passes. `src/lib/terms.ts:64` replaces `"not to scale."` with `"not in true proportion."`. `src/lib/terms.test.ts:116-117` asserts `not.toMatch(/to scale/i)` and `toMatch(/not in true proportion/i)` (would fail before the change).
5. **Alarming-sounding name test:** Passes. `src/lib/scene/copy.test.ts:160` renames the test to `"is calm and non-empty for the captions it words"`, matching the ticket's option to rename the test to what it checks.
6. **`closerThanLabel` and `beyondLabel`:** Passes. `src/lib/scene/copy.opening.ts:81-87` updates `closerThanLabel` to `` `Close to ${stop}` `` and `beyondLabel` to `` `Farther out than ${stop}` ``. `src/lib/scene/readout.test.ts:78-87` updates the test title and pinned strings to `` `Close to ${first.name}` `` and `` `Farther out than ${last.name}` `` (would fail before the change). `git grep -n "Closer than" connected-system-12 -- src` returns only a code comment at `src/lib/scene/trackController.ts:36` (`/** Closer than this in track position counts as already there. */`), and no UI or copy strings.

## Ownership, tone, and decisions

- **Ownership:** Only ticket-owned files (`src/lib/neo/overlay.ts`, `overlay.test.ts`, `src/lib/scene/copy.ts`, `copy.test.ts`, `src/lib/terms.ts`, `terms.test.ts`, `src/lib/scene/copy.opening.ts`, `readout.test.ts`, plus the ticket and `docs/plans/connected-system/spec.md` status) were modified. `SceneLegend.tsx` and all components are untouched.
- **Spelling and tone:** All new strings use American spelling ("Farther", "true proportion") and contain no alarm words.
- **Spoken slider text and caption:** `"Close to Earth, 17,520 kilometers, 0.05 lunar distances"` and `"Close to Earth"` read sensibly and accurately.
- **`Decided without the user`:** Ticket 12 records `"Close to Earth"` and `"Farther out than Today"` as decided without the user to replace the broken `"Closer than Earth"` label. Reasonable not to block the ticket on this, and no user decision is required before landing (alternatives are noted in the ticket if the user wants to tweak the phrasing later).

## Summary

No blocking findings. One non-blocking note on item 3 (`formatKilometers` itself remains unguarded, while all callers guard `!isUsable(x) || x < 0`).
