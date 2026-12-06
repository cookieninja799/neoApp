# Spec re-review: connected-system 03 (Words)

Reviewed commits `b31b8c0` and `de5c7cd` on `master` against [03-words.md](file:///home/cookieninja/projects/neoApp-rereview-cs03-spec/docs/plans/connected-system/issues/03-words.md), [spec.md](file:///home/cookieninja/projects/neoApp-rereview-cs03-spec/docs/plans/connected-system/spec.md) (Slices 8, 9, Terms for `domain-modeling`, Further Notes), [VISION.md](file:///home/cookieninja/projects/neoApp-rereview-cs03-spec/docs/VISION.md) (principle 2), and [standards.md](file:///home/cookieninja/projects/neoApp-rereview-cs03-spec/docs/agents/standards.md).

## Blocking

no findings

## Non-blocking

1. **Singular/plural grammar at `ratio` near 1 in `formatMoonRatio`**:
   - **Requirement / rule**: `03-words.md` ("plain sentence for the view from a NEO... as a function of... the ratio to the full Moon") and `copy.ts` comment (`"about 3.7 times as wide as" at or above 1`).
   - **Where it falls short**: For `ratio >= 1` that rounds to `1` at one decimal place (`1 <= ratio < 1.05`, e.g., `ratio = 1` or `1.04`), `formatNumber(ratio, 1)` returns `"1"`, so `formatMoonRatio` returns `"about 1 times as wide as"` (singular `"1"` with plural `"times"`), whereas `ratio = 0.99` returns `"about the same width as"`.
   - **File and line**: [copy.ts](file:///home/cookieninja/projects/neoApp-rereview-cs03-spec/src/lib/scene/copy.ts#L106-L108).
   - **What was checked**: Traced `formatMoonRatio(1)` and `formatMoonRatio(1.04)` by hand through `formatNumber(ratio, 1)` (`minimumFractionDigits: 0, maximumFractionDigits: 1`).

2. **Missing finite/non-negative guard in `formatKilometers`**:
   - **Requirement / rule**: Defensive finite-input consistency across `copy.ts` formatters (`formatKilometersForSentence`, `formatLunarDistances`, `formatDuration`, `formatDegrees`, and `formatMoonRatio` all guard with `isUsable(...)`).
   - **Where it falls short**: `formatKilometers` calls `formatNumber(Math.round(kilometers), 0)` without checking `isUsable(kilometers)` or `kilometers < 0`, so `earthCaption(Number.NaN)` produces `"Earth, NaN km across"` and `moonOrbitCaption(Number.NaN, 1)` produces `"The Moon's orbit: NaN km, 1 lunar distance"`.
   - **File and line**: [copy.ts](file:///home/cookieninja/projects/neoApp-rereview-cs03-spec/src/lib/scene/copy.ts#L40-L42).
   - **What was checked**: Read `formatKilometers`, `earthCaption`, `moonOrbitCaption`, and `copy.test.ts` (which tests `earthCaption(12742)` and `moonOrbitCaption(384400, 1)`).

## Checklist summary (verified against code and tests)

- [GLOSSARY.md](file:///home/cookieninja/projects/neoApp-rereview-cs03-spec/GLOSSARY.md): **Scene** entry (lines 15-17) no longer says compressed distances are invented and matches `VISION.md` principle 2; all 6 new entries (**True proportion**, **Compressed view**, **Track**, **Stop**, **Light travel time**, **Pixel floor**, lines 19-41) exist with the ticket's meanings, `_Avoid_` lines, American spelling, and no implementation details.
- [terms.ts](file:///home/cookieninja/projects/neoApp-rereview-cs03-spec/src/lib/terms.ts) & [terms.test.ts](file:///home/cookieninja/projects/neoApp-rereview-cs03-spec/src/lib/terms.test.ts): `lightTravelTime` added with explanation and `https://spaceplace.nasa.gov/light-year/en/` (known to be replaced in ticket 11); `lunarDistance` explanation (line 61) removes "yardstick" and describes true-proportion vs. compressed layout; `REQUIRED_TERM_IDS` extended to 6 and all prior assertions preserved.
- [copy.ts](file:///home/cookieninja/projects/neoApp-rereview-cs03-spec/src/lib/scene/copy.ts) & [copy.test.ts](file:///home/cookieninja/projects/neoApp-rereview-cs03-spec/src/lib/scene/copy.test.ts): zero imports; all required constants (`TRUE_LEGEND`, `COMPRESSED_LEGEND`, `DISTANCE_CONTROL_*`, `EARTH_UNDER_PIXEL_LABEL`, `WORKED_FROM_NOTE`, `DRAWN_NOTE`) and functions (`earthCaption`, `moonOrbitCaption`, `todayCaption`, `viewFromNeoSentence`, `lightTravelTimeLine`, `earthApparentSizeLine`, `formatDuration`) present with exact ticket wording, American spelling, no alarm words, and per-string/function tests; hand-checked `formatDuration` at `0` (`"0 s"`), `59.5` (`"1 min"`), `3600` (`"1 h"`), `128` (`"2 min 8 s"`), and `formatLunarDistances` near `10` and `100`.
- `git --no-pager show --stat b31b8c0` and `de5c7cd`: no component, `docs/VISION.md`, or `README.md` file was changed.
