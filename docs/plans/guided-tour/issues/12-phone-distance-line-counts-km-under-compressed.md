# 12: On a phone the distance line counts kilometers in the first second under "Distances compressed"

Parent spec: [../spec.md](../spec.md) ("Phone"; `docs/VISION.md` principle 3, numbers are true or labeled). Found by the runtime check of guided-tour 02 (2026-12-08, handoff `docs/agents/handoffs/2026-12-08f-chief-of-staff.md`, to-do 4).

## What to build

What was seen: on a phone, in the first second under "Distances compressed", the distance line counts kilometers (a count-up in km) before it settles. The label says compressed while the number shown is a true-looking km figure that is not at the compressed scale.

Wanted, for triage to shape: the line shows only a number that is true or labeled for what is on screen from its first frame.

**Blocked by:** guided-tour 02 landed.

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser at 390 by 844.

**Removes:** Nothing.

**Size:** S.

**Status:** needs-triage

- [ ] Tests first, seen failing: the first frame under compressed shows no uncompressed km count.
- [ ] Runtime check at 390 by 844.
- [ ] `./wf check` passes.

## Comments

- 2026-12-11 (triage, for the chief of staff): Missing: the defect's exact shape. The filer did not have the numbers; read the guided-tour 02 runtime check report, reproduce at 390 by 844 (first second of beat 2 under "Distances compressed"), and name the function that prints the km count; then it is ready.

- 2026-12-08 (filed by an agent for the twenty-seventh chief-of-staff session, from handoff 2026-12-08f to-do 4): `needs-triage`, not read by the user. Wording of the defect is thin in the handoff; read the 02 runtime check's report for the exact numbers. Not run by the filer.
