# 08: On the far day a tap can open the wrong NEO, and a phone cannot reach a covered one

Parent spec: [../spec.md](../spec.md) ("Free exploration", "Phone"; `docs/VISION.md` principle 3). Found by the runtime check and the spec re-review of guided-tour 03 (2026-12-08, twenty-fourth and twenty-sixth chief-of-staff sessions; handoff `docs/agents/handoffs/2026-12-08f-chief-of-staff.md`, to-do 4).

## What to build

What was seen:

1. On the far fixture day a tap at `fx-far-3`'s center opens `fx-far-4`'s panel. The two markers are 2 px apart; none of 13 taps within 10 px of `fx-far-3` opened it.
2. With the pills hidden and "+N nearby" gone, a phone has no way to reach a NEO that another NEO covers, from the Scene.
3. By reading the code (03's spec re-review, not run): desktop hover can name one NEO while a click opens the other, the same two-pick split that 03's fix round 3 closed for a phone tap.

Wanted, for triage to shape: a tap or click opens the NEO the visitor sees named, and a covered NEO has a way to be reached on a phone (for example a list, or a nudge to the nearest marker), without a new concept that piles on the screen.

**Blocked by:** guided-tour 03 landed.

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser and a phone-sized viewport.

**Removes:** Nothing.

**Size:** S to M.

**Status:** ready-for-agent

- [ ] Triage: the user decides how a covered NEO is reached on a phone.
- [ ] Tests first, seen failing: a tap at `fx-far-3`'s center opens `fx-far-3`'s panel; hover and click name the same NEO.
- [ ] Runtime check on the far fixture day at 390 by 844 and 1280 by 800.
- [ ] `./wf check` passes.

## Comments

- 2026-12-11 (triage, for the chief of staff): Rank 8 of the non-parity tickets. Decided without the user: a covered NEO on a phone is reached through the existing "Today's NEOs list" button in the dim line (GT 01 and 03), not a new control; and a tap or click opens the NEO whose marker centre, projected to the screen, is nearest the pointer, and hover names that same one. Steps: in `src/components/Scene/NeoObject.tsx` (`handleClick`, `handlePointerOver`, the `hitRef` sprite at `NEO_MIN_PICK_PX`) resolve overlapping hits to the nearest-centre NEO using the event's `intersections` and the marker's projected position, then make the first failing test (two markers 2 px apart: a tap at one's centre opens that one; hover and click agree). Runtime check as listed.

- 2026-12-08 (filed by an agent for the twenty-seventh chief-of-staff session, from handoff 2026-12-08f to-do 4): `needs-triage`, not read by the user. Not run by the filer.
