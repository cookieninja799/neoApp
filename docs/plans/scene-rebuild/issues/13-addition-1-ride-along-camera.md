# 13: Addition 1: Ride-along camera ("Follow this NEO")

Parent spec: [../spec.md](../spec.md). Addition 1 in [../amped.md](../amped.md); story 35.

## What to build

A "Ride along" button in a NEO's panel (and double-tap or double-click on the NEO) glides the camera to match the NEO's motion and turns it back toward Earth and the Moon's orbit. `Esc`, a free drag or "Back to Earth" glides home. While riding, a compact pill shows the NEO's Miss distance and speed tagged `NASA` beside "View, shape, spin and path: `drawn`", and a "Back to Earth" button. Build the camera-glide as a reusable helper: ticket 19 (Tour today) reuses it. Phone: launched from the bottom sheet, with a top "Back to Earth" pill. Reduced motion: cuts straight to the vantage point, with no glide and no spin.

Spec sections: Slice 4 ("Ride-along camera"), Slice 5 ("Ride-along trigger and HUD pill"), Slice 6 (ride-along on phones and under reduced motion), Principles 1, 3, 5.

**Blocked by:** 11, 12.

**Stops at:** None.

**Where:** local.

**Removes:** Nothing.

**One-way door:** no. Can be dropped alone: remove the button, the pill and the helper's one caller (ticket 19 must go first or with it).

**Builder fit:** broad (camera feel, judgment). Standard row or above.

**Size:** S to M.

**Status:** wontfix (superseded 2026-12-06 by connected-system 07)

- [ ] Tests first: the pure part, the vantage point for a NEO (position and look-at target from its Scene values) is a function tested for finiteness and for looking toward Earth for any NEO; seen failing before it exists.
- [ ] Runtime check, screenshots: ride along from the panel, `Esc` and "Back to Earth" both return; the pill shows `NASA` numbers and the `drawn` credit; phone width and reduced motion behave as described. The builder says what was not seen.
- [ ] `./wf check` passes.

## Comments

- Superseded 2026-12-06 by connected-system 07 (the view from a NEO); the pill, the exits and the reduced-motion rule carry over. Reopen as filed only if the user's verdict on the prototype is that the NEO view does not work (the user kept all three moments, spec question 1, so this stands closed).
