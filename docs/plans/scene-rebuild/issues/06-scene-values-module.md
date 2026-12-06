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

**Status:** ready-for-agent

- [ ] Tests first, seen failing before the module exists: one output per input; order of distance equals order of Miss distance; a larger diameter never gives a smaller size; a faster NEO never gives a slower speed; a NEO at exactly 1 lunar distance lands on the ring radius, inside inside, outside outside; the hazard flag is copied; equal inputs give equal outputs and a given id gives the same invented values every call; an empty list gives an empty list; a tiny and a huge NEO, and a Miss distance of zero or very large, stay finite and in range.
- [ ] No import of `three` or any DOM API in the module.
- [ ] `./wf check` passes.

## Comments
