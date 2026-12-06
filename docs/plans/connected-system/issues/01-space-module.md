# 01: Space module (pure)

Parent spec: [../spec.md](../spec.md) (Slice 1, Slice 8, "Testing Decisions", Seam 1).

## What to build

One pure module that decides what is true about distances and sizes in the Scene, with no `three` import and no GPU, so every later ticket (the true-proportion Scene, the text equivalents, the track, the compressed view) leans on one tested source. It sits beside `src/lib/scene/values.ts`.

Given the normalized NEOs (the `Neo` type) and a layout, it returns for each NEO, ordered by Miss distance then id as `values.ts` does today: its position distance in Earth radii, its true radius in Earth radii, the true angular diameter of Earth as seen from it, its light travel time in seconds, and the same invented values `values.ts` already derives (direction, glow, shape and the rest). It also exposes the constants once, and the helpers other tickets need.

- **Unit and constants**: one Earth radius is the unit (6,371 km). The Moon's mean distance is 384,400 km, which is 60.336 Earth radii; one lunar distance is that. The Moon's radius is 1,737.4 km. Light moves at 299,792.458 km/s (so one lunar distance takes about 1.2822 s). The full Moon's apparent diameter is 0.518 degrees (spec Assumption 7: cite a source for each constant in a comment or the ticket's Comments).
- **True layout**: a NEO's position distance is its Miss distance in lunar distances times 60.336. No curve.
- **True radius**: half the midpoint of the estimated diameter range, in meters, divided by 6,371,000.
- **Helpers**: apparent angular diameter of a sphere at a distance (`2 * atan(radius / distance)`; 1 lunar distance gives 1.90 degrees for Earth); the same expressed as a ratio to the full Moon; light travel time of a distance in kilometers.
- **Pixel floor**: the drawn marker size in CSS pixels for a NEO, never below the floor (default 4), never above the cap (default 10), never smaller for a larger NEO, and equal to the true projected size once that exceeds the marker (continuous at the crossover). Inputs are the true radius, the camera distance to the NEO, the field of view and the viewport height in pixels. Floor and cap are named constants, easy to change (spec Assumption 10).
- **Compressed layout**: today's `mapDistance` curve (and the sizes and speeds it sits with) moves into this module as the named compressed layout, with no change in behavior, and keeps its existing tests. `values.ts` keeps every export it has now (re-exporting from the new module where code moved) so no component or other test breaks.
- **Blend**: a function of a parameter from 0 (true) to 1 (compressed) that returns the true layout at 0, the compressed layout at 1, and is monotonic between.
- **Fixtures**: two committed days as plain `Neo[]` data in a new fixtures file next to the module: a far day (every NEO beyond 100 lunar distances) and a close-pass day (nearest under 0.5, farthest under 10). If the repo's own snapshot is neither, write them by hand and label them as fixtures in a comment.

**Blocked by:** None.

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Built on the main PC; the `Where` is local, not `routine`, so a scheduled run does not pick it while a pane is on it.

**Removes:** Nothing. (`mapDistance` moves and is re-exported, not duplicated: no second copy of the curve stays in `values.ts`.)

**Status:** done (2026-12-06, merged to master as 6feab3d)

Files you own: new `src/lib/scene/space.ts`, `space.test.ts`, the new fixtures file; `src/lib/scene/values.ts` and `values.test.ts` only to move code out and re-export. Do not edit any component, `src/lib/scene/track.ts` (ticket 02's), `src/lib/terms*`, `GLOSSARY.md`, or `src/lib/scene/copy.ts` (ticket 03's).

- [x] Tests first: `space.test.ts`, seen failing before any code exists, with these properties: the Moon's ring is at 60.336 Earth radii and a NEO at x lunar distances sits at x times that; Earth's angular diameter at 1 lunar distance is 1.90 degrees (within 0.01) and falls monotonically with distance; light travel time of 1 lunar distance is 1.2822 s (within 0.001) and is monotonic; a NEO's true radius is half the midpoint diameter over 6,371,000 m; marker size is never below the floor, never above the cap, never smaller for a larger NEO, and equals the true projected size once that exceeds the marker (continuity at the crossover); the compressed layout keeps today's tests (monotonic, 1 lunar distance on the ring, inside stays inside, outside stays outside); the blend equals the true layout at 0 and the compressed at 1 and is monotonic between; zero, NaN and very large inputs stay finite; ties break by id; empty in gives empty out.
- [x] The existing `values.test.ts` still passes with no assertion weakened or removed, and every export `values.ts` has today is still exported.
- [x] Both fixture days exist, are checked by a test (far day: every NEO beyond 100 lunar distances; close-pass day: nearest under 0.5 and farthest under 10), and are labeled as fixtures.
- [x] No `three` import in the module or its test; `./wf check` passes.
- [x] The report says which constants carry a source and lists the exported names later tickets will import.

## Comments

- Answered (user, 2026-12-06): settled on the spec's recommendation by the chief of staff; the user agreed, "Yes, apply all of it" (spec question 7). The question as asked: (2026-12-06, from cutting 01) Should a NEO too small to see be drawn as a small marker at least 4 pixels wide (kept in relative size, and tagged `drawn` in the legend and the panel), rather than not drawn at all? Recommended: yes; nothing visible would leave the Scene empty on every day. (Spec question 7; the pixel floor.) Build the 4 px floor and 10 px cap as the defaults and keep them as named constants that are easy to change.
- Decided without the user: the marker's cap bounds the floor-to-cap marker, not a NEO the camera is next to. The ticket asks for "never above the cap" and "equals the true projected size once that exceeds the marker"; both hold only if the result is `max(marker, true projected size)`, with the marker in [floor, cap]. So the size can exceed the cap once the true size does. The test states it that way.
- Decided without the user: the marker share between floor and cap rises with the NEO's diameter on the same log curve as the compressed view's sizes (`SIZE_HALF_POINT`), so it depends on the NEO and not on the camera distance.
- Decided without the user: `EARTH_RADII_PER_LUNAR_DISTANCE` is computed as 384,400 / 6,371 (60.3358), which rounds to the spec's 60.336, rather than hard-coding 60.336. The Moon's ring and 1 LD then agree exactly.
- Decided without the user: the blend is a straight mix of the two layouts. It moves one way per NEO (up for a NEO inside about 0.03 LD, down for the rest) and keeps NEOs in Miss distance order at every parameter. A log mix would not survive a Miss distance of 0.
- Decided without the user: position, Earth's apparent size and light time are all worked from `missDistanceLunar` (NASA's field), not `missDistanceKm`, so they agree with each other.
- Decided without the user: far-day fixture distances mirror the repo's snapshot (a far day: 104.59 to 123.78 LD); the close-pass day is hand-written. Both are in `space.fixtures.ts` and labeled FIXTURES. The ticket's file split was kept (`space.ts`, `space.fixtures.ts`).
- Constant sources (each is cited in a comment in `space.ts`): Earth radius 6,371 km, Moon mean distance 384,400 km and Moon radius 1,737.4 km (NASA Earth and Moon Fact Sheets); light speed 299,792.458 km/s (exact, SI definition); the full Moon's 0.518 degrees is worked from the Moon's radius and distance (a test checks it within 0.001).
- Decided without the user: the working file split above (the module in `space.ts`, fixtures beside it) follows `split.md`'s proposal; the file names may be changed if the builder has a reason, and the report says so.
