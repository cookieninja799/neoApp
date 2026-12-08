# 22: The rock may pop into view on the last frame of the move to a NEO view

Parent spec: [../spec.md](../spec.md) (Slice 10 rule 1; `docs/VISION.md` principles 1 and 5). Filed from finding B1 of the second spec review of ticket 17 (`docs/agents/handoffs/briefs-2026-12-07/review-cs17-spec-r2-findings.md`). Ticket 07 ("The view from a NEO") owns the code this is about and is done.

## What to build

The audience is a visitor who picks a rock from the overview, or steps from one rock to the next, and expects the camera to glide to it and arrive with the rock in view. A rock that is off screen for the whole move and then appears on the last frame reads as a cut (VISION principle 5: the move is spectacle, so it has to read as a move).

**What the reviewer found (computed, not seen in a browser).** The spec reviewer ran `blendPoses` and `easeTrackMove` frame by frame at 60 fps, as `NeoViewLayer.tsx` applies them, on the eight fixture NEOs at 1280 by 800, using `master`'s pure functions:

- From the overview to a rock, on `master`: the view turns 51 to 56 degrees in the final frame (frame 84 of 84), and the rock is 51 to 53 degrees off the look axis one frame before arrival, so it is off screen for the whole 1.4 s move and then appears at once.
- From one rock to the next, on `master`: 49 to 140 degrees of turn at the end (connected-system 17's branch measured 71 to 132; it is not clearly worse there).
- Cause, as the reviewer reads it: `blendPoses` in `src/lib/scene/neoView.ts` moves the look-at point in a straight line while the camera's distance shrinks geometrically, so the look direction swings at the end. That is ticket 07's code and the jump is on `master` today. It is not caused by ticket 17.
- Why no check caught it: the existing "no jump" test on `blendPoses` measures the camera's position only, not its look direction. Ticket 17's runtime script (`rc.mjs`) waits 3.8 s and then takes the shot, so no still shows a move. Nobody has recorded one.
- Ticket 17's camera change made the final turn larger (51 to 133 degrees); the user's answer of 2026-12-07 23:11 EST ("earth wins, go with your rec.") takes that change back out, so the `master` numbers above are the ones that stand.

**Step one is to look, in a browser, and say what a visitor sees.** The reviewer did not run a server. Before changing code: on `master`, at 1280 by 800 and 390 by 844, on both fixture days, pick a NEO from the overview and press Next NEO from a rock, and record the move (a screen recording or a frame every 100 ms from a script; say which). Write down whether the rock glides in or appears, and how long it is off screen. If a visitor does not see a pop (for example because Earth or the trail holds the eye), say so, set this ticket to `wontfix` with what you saw, and stop.

**If it pops, the fix** is in `blendPoses` (and its callers in `NeoViewLayer.tsx` if needed): the look direction turns smoothly toward the rock over the whole move, so the rock is in frame before the last frames and arrives centered, with no jump or clipping. Keep the overview-to-rock and rock-to-rock moves continuous, and keep the end pose exactly as `computeViewLookAt` and `track.ts` give it (guided-tour 05 places that pose, so this ticket does not change where the camera ends, only how it gets there).

**Blocked by:** guided-tour 05. (05 owns `neoView.ts` and the NEO view pose this wave; changing the end pose changes the size of the final turn, so measure and fix after it lands. Step one can be done earlier; if the triager wants the look-only part now, it may be split off.)

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser to watch the move; a still cannot show it.

**Removes:** Nothing. (The old straight-line look-at blend is replaced, not added to.)

**Size:** S to M, after step one.

**Status:** needs-triage

Files you own (if it is built): `src/lib/scene/neoView.ts` and `neoView.test.ts` (`blendPoses` only), `src/components/Scene/NeoViewLayer.tsx` (how the blend is applied, not the lights, the pointer and wheel effect or the pose). Do not edit `track.ts`'s pose, `NeoViewHud.tsx` or the rock files.

- [ ] Looked at first, on `master`, both sizes, both fixture days: the move from the overview to a rock and from one rock to the next watched and recorded; the builder says whether the rock is visible before the last frames and how long it is off screen, and says what was not seen. If no visitor would see a pop, the ticket is closed `wontfix` with that evidence.
- [ ] Tests first, seen failing (if it pops): a frame-by-frame test of `blendPoses` and `easeTrackMove` at 60 fps over the eight fixture NEOs (both fixture days) at 1280 by 800 and 390 by 844 that measures the look direction, not only the position: the rock stays inside the field of view for the last N frames of the overview-to-rock move (N and the tolerance stated), and the turn in any single frame stays under a stated number of degrees, including the final frame; the same for rock to rock. Ticket 07's position test stays green.
- [ ] Runtime check after the fix: the same recording as step one, at both sizes, showing the rock gliding in; reduced motion still cuts to the rock with no move. The builder says what was not seen.
- [ ] Any claim in a runtime README that the moves "land centered on the rock with no jump or clipping" (ticket 17's `runtime-checks/2026-12-06-ticket-17/README.md`) is true after this, or is not made.
- [ ] `./wf check` passes.

## Comments

- 2026-12-07 (filed by an agent for the chief of staff, from finding B1 of `review-cs17-spec-r2-findings.md` at `connected-system-17@f7b63f3`): read the finding, `docs/agents/wiki/guided-tour-2026-12-07.md` ("Earth wins over a sunlit rock") and guided-tour's spec, split, overtakes and tickets 01 to 05. No guided-tour ticket owns how the camera moves to a rock: 01 only asks that a step "eases from where it is, never cuts or jumps" (the tour's own steps), 05 places the end pose and owns `neoView.ts` but does not mention `blendPoses`, and connected-system 20 only asks that a drag during the move cancels it without a snap. So this is a new ticket here, not a comment on one of them. Not run, not seen: the numbers above are the reviewer's own computation with node. Note for guided-tour 01 and 05: beat 4 enters through this same move, so a tour visitor sees it too.
- Status is `needs-triage`: filed by an agent, not yet read by the user.
