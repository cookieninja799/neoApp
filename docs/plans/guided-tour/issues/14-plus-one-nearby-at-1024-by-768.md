# 14: "+1 nearby" at 1024 by 768

Parent spec: [../spec.md](../spec.md) ("Free exploration"). Listed in the twenty-sixth chief-of-staff session's "Not done" (handoff `docs/agents/handoffs/2026-12-08f-chief-of-staff.md`), as one of four new items from re-review 3 of guided-tour 02.

## What to build

What was seen: a "+1 nearby" mark at 1024 by 768. The handoff gives no more than that: what is wrong with it (wrong count, overlap, cut off, or shown when it should not be) is not recorded.

Wanted, for triage: read the re-review 3 reports of 02 (the spec and standards findings in `docs/agents/handoffs/`) for the detail, then state the defect and the fix here. Related: ticket 08 (the "+N nearby" mark is gone on a phone).

**Blocked by:** guided-tour 02 landed.

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser at 1024 by 768.

**Removes:** Nothing.

**Size:** S.

**Status:** needs-triage

- [ ] Triage: say what is wrong, with the screen and the day.
- [ ] Tests first, seen failing: <the new test, once the defect is stated>.
- [ ] `./wf check` passes.

## Comments

- 2026-12-11 (triage, for the chief of staff): Missing: the defect. The ticket never said what is wrong with "+1 nearby" at 1024 by 768; look at `?fixture=far` and `?fixture=close` at that size on `master` (the label code is `labelLayout.ts` and `SceneLabels.tsx`), say what is wrong, or close it. Likely folds into 17 or 08.

- 2026-12-08 (filed by an agent for the twenty-seventh chief-of-staff session, from handoff 2026-12-08f): `needs-triage`, not read by the user. Thin: the handoff names only the mark and the size. Not run by the filer.
