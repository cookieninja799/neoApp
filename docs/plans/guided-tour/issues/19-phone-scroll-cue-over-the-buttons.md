# 19: On a phone in free exploration, "More below" prints over the NEO view's buttons

Parent spec: [../spec.md](../spec.md) ("Phone", "Free exploration"). Filed after ticket 05 landed as `2a49504`, from spec review `gt05-spec2` (Sonnet, on `09a8460`), other finding 4, and seen again in ticket 05's runtime check run4.

## What to build

What was seen, 390 by 844, far day, free exploration at `fx-far-2` (Potentially hazardous):

- The scroll cue's fade and "More below ↓" sit on top of the button row (What is drawn here, Previous NEO, Next NEO) at the caption's foot.
- The button row cuts off the "Potentially hazardous" gold badge and the classification lines; they show only after a scroll inside the caption.

Evidence: [`runtime-checks/2026-12-10-ticket-05/shots/run4/far-phone-free-fx-far-2.png`](../runtime-checks/2026-12-10-ticket-05/shots/run4/far-phone-free-fx-far-2.png) (also run2 and run3). In beat 4 the buttons are hidden, so the cue is clear there; it is free exploration only.

The user, 2026-12-11, on ticket 05: "keep the rock at half, a scroll cue is fine". So the cue stays; it must not cover the buttons.

**Blocked by:** None (ticket 05 is on `master`).

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser at 390 by 844 and 390 by 664.

**Removes:** Nothing.

**Size:** S.

**Status:** ready-for-agent

- [ ] Tests first, seen failing: at 390 by 844 in free exploration, the cue's box does not intersect any button's box.
- [ ] Runtime check at 390 by 844 and 390 by 664, both days: the cue clear of the buttons, the badge reachable by scrolling.
- [ ] `./wf check` passes.

## Comments

- 2026-12-11 (triage, for the chief of staff): Decided without the user: the button row stays put and the cue moves up so it sits above the row, over the caption text only. Steps: in `src/components/Scene/NeoViewHud.tsx` (scroll cue near line 358, the footer row near line 473) move the cue's fade and "More below" above the sticky button row; the test is a DOM box test (cue box does not intersect any button box at 390 by 844, free exploration). Size S; not parity.

- 2026-12-11 (filed by an agent for the chief of staff, on the user's "let gt5 land"): `needs-triage`, not read by the user. Evidence is ticket 05's run4 shot, looked at by the filer, and gt05-spec2's finding 4.
