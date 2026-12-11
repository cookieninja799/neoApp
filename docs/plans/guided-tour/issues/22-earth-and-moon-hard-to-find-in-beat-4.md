# 22: Earth and the Moon hard to find in beat 4: no locator ring on the far day, a dot for the Moon's disc on the close day

Parent spec: [../spec.md](../spec.md) (beat 4). Filed after ticket 05 landed as `2a49504`, from spec reviews `gt05-spec1` (other 4) and `gt05-spec2` (other 5 and 6).

## What to build

What was seen:

- **Far day, beat 4 (1280 by 800).** At 105 lunar distances Earth is under a pixel; it reads as two labels, "Moon" and "Earth", around a short dash, much weaker than prototype C's ringed Earth. True size is right. A drawn locator ring, tagged as drawn, would help. Evidence: [`runtime-checks/2026-12-10-ticket-05/shots/run4/far-1280-beat4.png`](../runtime-checks/2026-12-10-ticket-05/shots/run4/far-1280-beat4.png).
- **Close day, beat 4 (390 by 844).** In the two-disc picture, the Moon's disc is a barely visible dot with no ring, so the comparison is hard to see. Evidence: [`runtime-checks/2026-12-10-ticket-05/shots/run4/close-390-beat4.png`](../runtime-checks/2026-12-10-ticket-05/shots/run4/close-390-beat4.png).

Both must stay at true size and ratio (principles 2 and 3); only drawn aids may be added.

**Blocked by:** None.

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser and a person's eye beside prototype C.

**Removes:** Nothing.

**Size:** S to M.

**Status:** needs-triage

- [ ] Tests first, seen failing: <the new test>.
- [ ] Runtime check: Earth can be picked out in the far-day beat-4 shot; the close-day Moon disc is findable, still at the true ratio.
- [ ] `./wf check` passes.

## Comments

- 2026-12-11 (filed by an agent for the chief of staff, on the user's "let gt5 land"): `needs-triage`, not read by the user. Two small visibility notes in one ticket; split at triage if they go to different builders.
