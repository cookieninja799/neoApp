# 20: Addition 8: True-scale reality check ("See true scale")

Parent spec: [../spec.md](../spec.md). Addition 8 in [../amped.md](../amped.md); story 42.

## What to build

A toggle in the legend relaxes the compressed distances toward true proportions between Earth and the Moon's orbit: Earth shrinks to its real ratio (about 1 to 30.2: 12,742 km against 384,400 km) and each NEO sits at its true proportional lunar distance, marked by crisp locator pips so it stays visible (a 20 m NEO is still far below a pixel, and the legend says so). Miss distance ratios tagged `NASA`; pips and approach directions tagged `drawn`. The change interpolates smoothly; under reduced motion it switches instantly. Identical on phones.

Spec sections: Slice 4 ("True-scale reality check layout"), Slice 5 ("True-scale legend toggle"), Slice 6 (on phones and reduced motion), Story 42, Principles 3, 6.

**Blocked by:** 10, 12.

**Stops at:** None.

**Where:** local.

**Removes:** Nothing.

**One-way door:** no. Can be dropped alone.

**Builder fit:** narrow for the layout curve, broad for the transition and pips. Standard row or above.

**Size:** S to M.

**Status:** wontfix (superseded 2026-12-06 by connected-system 01 and 10)

- [ ] Tests first: the pure true-scale layout curve keeps Earth's radius at its real ratio to the Moon ring, maps a NEO at x lunar distances to x times the ring radius, keeps extreme values (zero, very large) finite; seen failing before it exists.
- [ ] Runtime check, screenshots of compressed and true-scale views of the same day, and phone width; reduced motion switches instantly.
- [ ] `./wf check` passes.

## Comments

- Superseded 2026-12-06 by connected-system 01 (the true layout and its tests) and 10 (the control, reversed as "Distances: true / compressed"). The toggle's job is now the desktop default; the pure curve test moved to 01, the smooth interpolation and the reduced-motion instant switch to 10.
