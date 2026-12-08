# 24: Ticket 17's small leftovers: a weakened test, README sentences and two untested or duplicated bits

Parent spec: [../spec.md](../spec.md) (Slice 7; `docs/VISION.md` principle 3, numbers are true or labeled). Filed from the non-blocking findings of the third review of ticket 17 at `0024551` (`docs/agents/handoffs/briefs-2026-12-08/review-cs17-r3-findings.md`; read it for the detail, it is not retyped here). Ticket 17 landed on `master` at `668ea4f` with these left open. Spec finding 2 of that review (the ticket file's conflict) was settled at landing and is not in this ticket.

## What to build

The audience is the next agent or the user who reads ticket 17's evidence folder or runs its tests and expects them to mean what they say. Nothing here changes what a visitor sees.

Four small items:

1. **The README understates the build time a visitor pays** (review spec 1). `docs/plans/connected-system/runtime-checks/2026-12-06-ticket-17/README.md`, item 5, says a visitor builds only the opened rock at about 6.4 ms (phone) and 10.7 ms (desktop). The first rock opened also welds the cached template: the reviewer computed about 104 ms desktop and 74 ms phone for it (node warm-up included), then 8.9 and 4.9 ms. Fix: one sentence.
2. **Small README inaccuracies** (review spec 3). Item 1 says the light readout covers "all 8 rock shots"; the script logs lights for the four nearest shots and reduced motion only. Face counts, crater counts and node build times sit under "directly observed" but come from code or a measurement. Add one line that a pale line or stub shows over the rock in some shots and has ticket 23.
3. **The radius-bound test got weaker** (review standards 1). `src/components/Scene/rockGeometry.test.ts`, "keeps every vertex inside the stated bound of the true radius": the running min and max with `<` and `>` skip a `NaN` length, so an all-`NaN` mesh passes. Fix: `Math.min` and `Math.max` (they carry `NaN` through), or assert `Number.isFinite`.
4. **Two carried-over leftovers** (review standards 2). `SceneLights.tsx` writes the overview light hex colors in the JSX and again in `OVERVIEW_LIGHT_RIG` (one source). `RockyNeo.tsx`'s lazy build and its latch have no test.

**Blocked by:** None. (17 has landed.)

**Stops at:** None.

**Where:** local (desktop-2o35kmv). No browser needed; items 3 and 4 are pure tests and a small code move.

**Removes:** Nothing.

**Size:** S.

**Status:** needs-triage

Files you own (if it is built): `src/components/Scene/rockGeometry.test.ts`, `SceneLights.tsx` and `sceneLights.ts` with their tests, `RockyNeo.tsx` and a new test for it (no behavior change), and ticket 17's runtime-check README. Do not edit the rock's mesh code or any other file.

- [ ] README: the first-rock cost is stated (item 1), and the shot counts and the "directly observed" heading match what the PNGs and script output show (item 2), with the line pointing at ticket 23.
- [ ] Tests first, seen failing: the radius-bound test fails on a mesh with a `NaN` vertex and passes on `master`'s meshes.
- [ ] The overview light colors have one source; the lazy build and latch have a test (a rock built on first activation, not rebuilt after leaving the view).
- [ ] `./wf check` passes.

## Comments

- 2026-12-08 (filed by an agent for the chief of staff, after ticket 17 landed): from the review's non-blocking findings, checked against `master` at `64955ec`: the README's "6.4 ms" and "all 8 rock shots" sentences and the test's `<` / `>` comparisons are still there. The duplicated hex and the missing latch test are as the review reports them, not re-read here. Nothing was run.
- Status is `needs-triage`: filed by an agent, not yet read by the user.
