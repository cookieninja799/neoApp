# 07: The view from a NEO

Parent spec: [../spec.md](../spec.md) (Slice 5 and its update from ticket 02's review, Slice 2's update on the logarithmic depth buffer, Slice 9, Slice 10, "Testing Decisions", Seam 2). Closes scene-rebuild ticket 13 ("Ride-along camera") into this one.

## What to build

The visitor stands beside a NEO and looks home. "View from here" in a NEO's panel (it replaces the "Ride along" button of scene-rebuild 13; the double-tap or double-click on a NEO does the same) moves the camera off the track to a stand-off point beside that NEO. The NEO fills about a third of the frame; Earth and the Moon sit in the sky at their true apparent size and separation. The user kept this moment (spec question 1).

**Two findings from ticket 02's review are this ticket's to fix and carry:**

1. **The rock is out of frame.** As `src/lib/scene/track.ts` stands (ticket 02), at a NEO view the camera looks at Earth, with the NEO about 53 degrees off the look axis, which is outside a 45 degree vertical field of view, so the rock is not in frame; the spec wants it to fill about a third of the frame. Fix the NEO view pose in the track module (`buildNeoViewStop` and what it sets: position, look-at, near, far) so the rock is in frame, and add a test that the rock is in frame (its projected center inside the viewport and its projected diameter about a third of the frame's shorter side, within a stated tolerance) at 1280 by 800 and at 390 by 844, for the far fixture day and the close-pass fixture day (`space.fixtures.ts`, through ticket 05's adapter or inline numbers). Keep what ticket 02's tests already hold (finite poses, near below the stand-off, far past Earth, Earth's apparent size equal to the space module's), updating an assertion only where it encodes the old look-at direction, and say which.
2. **NEO views need the logarithmic depth buffer** (depth ratios about 7e6 on the close day, up to about 1e9 on the far day; `requiresLogDepth` marks them). Ticket 04 turned it on for the canvas; this ticket does not turn it off, does not rely on adaptive near and far at a NEO view, and checks a NEO view of each fixture day for z-fighting, clipping of the rock, and jitter (floating origin, spec Slice 2), reporting what it saw.

- **Earth and the Moon** at their true angular size and true separation from the NEO's Miss distance (`apparentAngularDiameter` in `space.ts`). Where Earth is under about 2 pixels it is drawn as a 1 to 3 pixel point of light with a reticle and the labeled-pip wording (`EARTH_UNDER_PIXEL_LABEL`, as ticket 04 words it); the number is in the caption. When Earth's direction falls outside the frame (the usual case), a small edge marker labeled "Earth" points toward it and the caption says how many degrees away it is; the marker is drawn and tagged `drawn`.
- **The rock** is drawn at its true radius times a viewing scale chosen only so that it fills about a third of the frame, tagged `drawn`: "The rock is drawn larger than life to be seen; Earth and the Moon are at their true apparent size" (`DRAWN_NOTE`).
- **Caption** in words, from `viewFromNeoSentence` in `copy.ts` ("From here Earth is 38 million km away (100 lunar distances) and looks about 1/27th as wide as the full Moon does from your backyard"), numbers tagged `NASA` or derived and noted "worked from NASA's Miss distance" (`WORKED_FROM_NOTE`); the viewing scale tagged `drawn`.
- **Step** between NEO views nearest to farthest with on-screen buttons and `[` and `]` (ticket 05 binds them to stops; at a NEO view they step NEOs); the camera moves continuously between views, through the Today stop's pose if they are far apart and direct if within a factor of 10 (your choice, tested for no jump). At the last NEO, the behavior is the one ticket 02's module states (`stepNeoView`): use it.
- **The pill** (`NeoViewHud.tsx`, the stub from ticket 05): Miss distance and speed tagged `NASA`, the line "View, shape and spin: `drawn`", and a "Back to Earth" button. Exits: `Esc` goes back to Today, a free drag of the camera, "Back to Earth". A key, tap or wheel stops an automatic move and acts on its own meaning (spec Slice 10, rule 1).
- Potentially hazardous NEOs get the same view as any other: the gold halo on the marker only, the existing in-place explanation in the panel, no red, no pulsing.
- **Reduced motion**: cuts between views, no spin. **Phone**: launched from the panel's bottom sheet, with "Back to Earth" in a top pill.
- New strings in a new `src/lib/scene/copy.view.ts` with its test, not in `copy.ts`.

**Blocked by:** 02, 05. (Ticket 01's sizes come through the adapter ticket 05 added.)

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser and a person's eye; the rock's look and the edge marker need it.

**Removes:** The old NEO view pose (looking at Earth with the rock off axis) in `track.ts`.

**Size:** M.

**Status:** ready-for-agent

Files you own: the NEO view layer file (the stub from ticket 04) and `NeoViewHud.tsx` (the stub from ticket 05), `copy.view.ts` and its test, `NeoPanel.tsx` and `NeoPanel.test.tsx` (the one button, and calling the shared Scene state's NEO view target setter: ticket 05's module, use it), and `track.ts` and `track.test.ts` (the NEO view pose only). Do not edit `NeoObject.tsx`, the canvas component, the Scene state module, `space.ts` or `copy.ts`. If the rock needs a different mesh scale, apply it from the NEO view layer, not from `NeoObject.tsx`.

- [ ] Tests first: in `track.test.ts`, "the rock is in frame at a NEO view" (projected center inside the viewport, projected diameter about a third of the shorter side, within the stated tolerance) at 1280 by 800 and 390 by 844 for the far and the close-pass fixture days, and "the camera's look direction keeps the rock in frame while Earth may be off axis", seen failing against the current pose first; plus the pure parts of the view (the viewing scale for a given NEO and viewport, the edge marker's angle and the caption's degrees), and `copy.view.ts` (non-empty, no alarm words, American spelling).
- [ ] The ticket 02 tests that stay, stay green; the report names any assertion changed because it encoded the old look-at direction.
- [ ] Runtime check, screenshots at a NEO view of the far day's nearest NEO and of the close-pass day's nearest NEO, desktop and phone width: the rock in frame at about a third of it, Earth where it truly is (a disc, a point of light or the edge marker), the caption, the pill; Back to Earth, `Esc` and a drag each leave; stepping to the next NEO is continuous; a Potentially hazardous NEO's view is calm. No z-fighting, clipping or jitter, or what you saw (the logarithmic depth buffer finding above). The builder says what was not seen.
- [ ] Reduced motion cuts and does not spin (how you checked).
- [ ] Every NEO is reachable in two actions from any camera position (the Today stop's stepper and the accessible list; a tap on its marker) (spec Slice 10, rule 2), checked and stated.
- [ ] `./wf check` passes.

## Comments

- Decided without the user (2026-12-06, at cutting): the edge marker for Earth outside the frame is added to the spec's Slice 5 because the 53 degree finding makes "looking home" otherwise unreadable. It is a drawn indicator and says so; the user can drop it without touching the true numbers. (confirmed by the user 2026-12-06)
- Carried from the post-landing review of ticket 02 (2026-12-06; `docs/agents/handoffs/briefs-2026-12-06/rereview-cs02-standards-findings.md`, blocking item 1, confirmed): the existing test "never clips the NEO at a NEO view" in `track.test.ts` cannot fail for the failure it names. It bounds `near` by `standOffDistance - neoRadius`, but along the view axis the rock's front is `0.6 * standOff - radius` deep (1.4 radii at the old pose), so a near fraction above about 0.35 clips the rock and still passes; the comment on `DEFAULT_NEO_NEAR_STANDOFF_FRACTION` ("strictly below 0.75") is wrong too. When this ticket rewrites the NEO view pose, rewrite that test to measure the rock's depth along the new forward axis (the nearest point of the rock to the camera, projected on the look direction) against `near`, and fix or derive the comment; it is the "seen failing first" companion of the in-frame test. Also fold in the same file's weak `requiresLogDepth` test (always true for real NEOs; give it a fixture with a large radius where it is false, or assert `true` for both fixture days) and the saturating 20x playback test (`track.test.ts:561-570`; use a 0.01 s step).
