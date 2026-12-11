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

**Status:** ready-for-agent

- [ ] Tests first, seen failing: <the new test>.
- [ ] Runtime check: Earth can be picked out in the far-day beat-4 shot; the close-day Moon disc is findable, still at the true ratio.
- [ ] `./wf check` passes.

## Comments

- 2026-12-11 (triage, for the chief of staff): Prototype parity (weak spots of coverage rows 5 and 7). Decided without the user: both aids are drawn, thin and tagged "drawn" the way "Distances compressed DRAWN" is, never changing true size or ratio (principles 2 and 3): a thin locator ring around Earth's dash when Earth is under about 4 px at a NEO view, and a thin outline ring around the Moon's disc in the two-disc picture when it is under about 6 px. Steps: tests first in `src/lib/scene/neoView.test.ts` (the ring's radius is `max(true, floor)` and the `drawn` flag is set only when the floor applies); `skyOverlay` in `src/lib/scene/neoView.ts`, drawn by `src/components/Scene/NeoViewLayer.tsx`; the two-disc picture in `NeoViewHud.tsx` with `src/lib/scene/copy.tourRock.ts` for the tag words. Size S to M.

- 2026-12-11 (filed by an agent for the chief of staff, on the user's "let gt5 land"): `needs-triage`, not read by the user. Two small visibility notes in one ticket; split at triage if they go to different builders.
