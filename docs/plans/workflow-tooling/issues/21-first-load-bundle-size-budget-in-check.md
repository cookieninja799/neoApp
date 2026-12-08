# 21: `./wf check` fails when the first-load bundle grows past a budget

Parent spec: [../spec.md](../spec.md). Asked for in the re-reviews of guided-tour 02 (2026-12-08, handoff `docs/agents/handoffs/2026-12-08f-chief-of-staff.md`, the twenty-sixth session's "Not done").

## What to build

The class: a cost that only grows and that no check watches, so a change can add weight to the first load and nothing says so. Guided-tour 02's reviews asked for a first-load bundle-size budget.

Wanted, for triage to shape:

1. `./wf check` builds (or reads the last build's output) and compares each route's first-load JavaScript with a budget kept in a file in the repo.
2. A change that goes over the budget fails with the route, the size and the budget; raising the budget is a visible edit to that file.
3. The first budget is set from the size on `master` plus a small margin, not guessed.

**Blocked by:** None.

**Stops at:** None.

**Where:** local (desktop-2o35kmv). A full build is heavy; the choice of build or reading `.next` output is for triage.

**Removes:** Nothing.

**Size:** S to M.

**Status:** needs-triage

- [ ] Triage: the user or the chief of staff decides the margin and whether `./wf check` runs a build.
- [ ] Tests first, seen failing: a size over the budget fails the check with route, size and budget; a size under it passes.
- [ ] `./wf check` passes on `master`.

## Comments

- 2026-12-08 (filed by an agent for the twenty-seventh chief-of-staff session, from handoff 2026-12-08f): `needs-triage`, not read by the user. Not run by the filer.
