# 11: Captions that start on the bottom edge, switch place on a drag, or sit over a marker

Parent spec: [../spec.md](../spec.md) ("What a visitor sees in each beat": a caption beside the thing it names). Found by the re-reviews of guided-tour 02 (2026-12-08, handoff `docs/agents/handoffs/2026-12-08f-chief-of-staff.md`, to-do 4 and the twenty-sixth session's "Not done").

## What to build

What was seen:

1. At 800 by 600 the Earth caption starts on the bottom edge for about a second, then moves beside Earth.
2. A drag at the end of the beat makes the caption switch between beside the thing and the bottom edge (a note in re-review 3 of 02, not an item).
3. A vertical drag on the far day puts the caption over its own marker (same note).

Wanted, for triage to shape: a caption has one kind of place per showing from its first frame, and never sits over the marker it names.

**Blocked by:** guided-tour 02 landed.

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser at 800 by 600, 1024 by 768 and 1280 by 800.

**Removes:** Nothing.

**Size:** S to M.

**Status:** needs-triage

- [ ] Tests first, seen failing: the placement from the first frame at 800 by 600; no switch of place on a drag at the end of the beat; no overlap with the marker on a vertical drag on the far day.
- [ ] Runtime check at the three sizes.
- [ ] `./wf check` passes.

## Comments

- 2026-12-11 (triage, for the chief of staff): Missing: reproduction. Only item 1 (the Earth caption starting on the bottom edge at 800 by 600) was seen; items 2 and 3 are reviewers' notes never reproduced, and ticket 16 item 2.1 says on small phones the caption now waits for a clear place by design (the user accepted that). Reproduce item 1 on `master` in a browser, then it is ready.

- 2026-12-08 (filed by an agent for the twenty-seventh chief-of-staff session, from handoff 2026-12-08f): `needs-triage`, not read by the user. Items 2 and 3 are the reviewers' notes, not reproduced by the filer. Not run.
