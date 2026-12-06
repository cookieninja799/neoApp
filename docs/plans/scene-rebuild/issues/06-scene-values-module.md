# 06: Scene-values module (pure mapping from NEOs to Scene values)

Parent spec: [../spec.md](../spec.md).

## What to build

A pure module (no `three` import) that takes the normalised NEOs and returns, per NEO: rendered size, speed, distance from Earth in Scene units, the Potentially hazardous flag passed straight through, and the invented values (shape seed, glow, direction) derived from a stable hash of the NEO id. Rules: one output per NEO; size monotonic in the midpoint of the estimated diameter, compressed into a visible range; speed monotonic in relative speed; distance monotonic in Miss distance, with a fixed Moon's-orbit-ring radius, a NEO at 1 lunar distance on it, one inside inside, one outside outside, the farthest still in the default view; ties broken by id. The curve is the builder's choice, tested for monotonicity and the ring crossing. The additions (scrubber, sky palette, highlight selector, true-scale layout, size-comparison bracket) are not built here: each addition's ticket adds its own pure function to this module.

Spec sections: Slice 4 ("The mapping from data to Scene values is a pure module", "Invented, and deterministic"), Testing Decisions (seam 2, the plain properties), Principles 2 and 3.

**Blocked by:** 03.

**Stops at:** 07 (nothing draws these values yet).

**Where:** routine.

**Removes:** Nothing.

**One-way door:** no.

**Builder fit:** narrow (one module, one test file, exact properties listed). Fits a narrow-ticket row.

**Size:** S to M.

**Status:** done (2026-12-06, on branch scene-rebuild-06, not merged)

- [x] Tests first, seen failing before the module exists: one output per input; order of distance equals order of Miss distance; a larger diameter never gives a smaller size; a faster NEO never gives a slower speed; a NEO at exactly 1 lunar distance lands on the ring radius, inside inside, outside outside; the hazard flag is copied; equal inputs give equal outputs and a given id gives the same invented values every call; an empty list gives an empty list; a tiny and a huge NEO, and a Miss distance of zero or very large, stay finite and in range.
- [x] No import of `three` or any DOM API in the module.
- [x] `./wf check` passes.

## Comments

- **Tests-first red run (2026-12-06):** wrote `src/lib/scene/values.test.ts` importing from `@/lib/scene/values` and ran Vitest; failed with `Cannot find package '@/lib/scene/values'` before `src/lib/scene/values.ts` existed.
- **Implementation notes:**
  - Pure module lives in `src/lib/scene/values.ts` (`mapNeosToSceneValues`, `NeoSceneValue`, `NeoInventedValues`, `SceneDirection`, and Scene-unit constants `EARTH_RADIUS`, `MIN_NEO_DISTANCE`, `MOON_ORBIT_RADIUS`, `MAX_NEO_DISTANCE`, `MIN_NEO_SIZE`, `MAX_NEO_SIZE`, `MIN_NEO_SPEED`, `MAX_NEO_SPEED`). Takes `Neo` from `src/lib/neo/types.ts` with no `three` or DOM imports.
  - Seam-2 tests live in `src/lib/scene/values.test.ts` (11 tests).
  - Decided without the user: placed the module at `src/lib/scene/values.ts` (mirroring `src/lib/neo/day.ts`) and exported Scene-unit constants (`EARTH_RADIUS = 1`, `MOON_ORBIT_RADIUS = 6`, `MIN_NEO_DISTANCE = 1.6`, `MAX_NEO_DISTANCE = 18`, `MIN_NEO_SIZE = 0.08`, `MAX_NEO_SIZE = 0.42`, `MIN_NEO_SPEED = 0.08`, `MAX_NEO_SPEED = 0.65`) with a piecewise distance curve (linear inside `1 LD`, bounded log-rational `ln(d)/(ln(d)+3)` outside `1 LD`), bounded `log1p`-rational curves for diameter midpoint and speed, FNV-1a + Mulberry32 deterministic hash of `neo.id` for `invented` (`shapeSeed`, `glow`, unit-vector `direction`), and output sorted by `missDistanceLunar` ascending with `id` tie-breaker.
- **For ticket 07:** the default view must frame at least `MAX_NEO_DISTANCE` Scene units.
- **For ticket 07:** the output is sorted by Miss distance, so a consumer keys by id, never by index.
