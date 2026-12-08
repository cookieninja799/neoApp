# 20: A drag at a NEO view orbits the rock

Parent spec: [../spec.md](../spec.md) (Slice 10 rule 1; `docs/VISION.md` principles 1 and 5). Inherits and corrects the exit list of [07](07-view-from-a-neo.md) ("The pill" bullet), which took "a free drag of the camera" as an exit from [`scene-rebuild` 13](../../scene-rebuild/issues/13-addition-1-ride-along-camera.md).

## What to build

The user, 2026-12-06 about 22:15 EST: "while im in the rock wiew when i click somewhere in space to rotate around the neo it just take me back to the orbit view again is that supposed to happen or is that address in later tickets?" And at about 22:24 EST: "yes file the ticket for the neo view drag. this is part of what i mean when i said some of this feels like a minor regression from the prototype." The audience is a visitor who wants to look at the rock from another side: a drag is how anyone expects to do that, and being thrown back out of the view is the opposite of the spectacle (VISION principle 5).

**What `master` does (at `78def95`).** `src/components/Scene/NeoViewLayer.tsx`, the effect that begins "A drag or a wheel turn on the Scene leaves the view" (about lines 237 to 243): once the pointer has moved more than `DRAG_PX` (8) from where it went down, `neoViewControl.exit()` runs. About lines 284 to 286: any wheel turn at a NEO view exits. Ticket 07 specified both as exits ("Exits: `Esc` goes back to Today, a free drag of the camera, 'Back to Earth'"), taken from `scene-rebuild` 13. The user did not ask for that exit and reads it as a regression.

**What the prototype did** (read with `git show prototype-scale:src/components/Scene/prototype-scale/VariantA.tsx`, not checked out; ticket 21 will read the other variants):

- Drag orbits. `handlePointerMove` (about lines 737 to 748): `yaw -= dx * 0.0055`, `pitch` plus `dy * 0.0045` clamped to plus or minus 0.8 rad. The camera is built around the focus point (about lines 424 to 438: the look-at target eases to the focused NEO, the camera sits at distance `dist` from it, at the yaw and the pitch). A drag never changed which NEO was focused.
- Wheel. `handleWheel` (about lines 725 to 729) stops the intro and moves along the log-distance track (`trackRef += deltaY * 0.00055`). While a NEO is focused the camera's distance is measured from the focus, so at a focused NEO the wheel zoomed in and out around the rock and stayed focused.
- `onPointerMissed` (about line 789) calls `onClearSelection()`, which clears the selected NEO's panel in the parent. It did not touch the camera or the focus, so a tap in empty space never left the focused view.
- The way out was the "Back to Earth" button (about lines 851 to 858); in the prototype `Esc` only skipped the intro.

**Wanted.**

- A drag at a NEO view turns the camera around the rock and stays in the view. Left and right turn it about the rock, up and down tilt it, with a pitch limit near the prototype's plus or minus 0.8 rad. The rock stays the one focused NEO, centered where ticket 18 put it.
- `Esc` and "Back to Earth" leave, as now. Previous NEO and Next NEO still work, and a step to the next NEO keeps the move continuous (the turned angle is kept or eased back to the default; the builder picks the closest existing pattern and logs it).
- The rock stays clear of the card while orbiting (ticket 18's budget, `NEO_VIEW_CARD_BUDGET_PX` and `NEO_VIEW_ROCK_REACH` in `track.ts`): at every yaw and pitch the whole rock stays above the card's top edge on both fixture days at 1280 by 800 and 390 by 844. If a tilt would push it under the card, the pitch limit follows the budget, not the other way round.
- Reduced motion: a drag still turns the view (the visitor is moving it, nothing plays by itself), with no easing after release and no inertia; the automatic spin stays off as ticket 07 has it.
- Keyboard equivalents: the arrow keys turn the view at a NEO view in small steps (and the screen-reader hint `NEO_VIEW_KEYS_HINT` says so), so the turn is not pointer-only. Check the keys do not collide with the keys the Scene already uses for the track at a NEO view.
- Spec Slice 10 rule 1 holds: a key, tap or wheel stops an automatic move and acts on its own meaning. A drag or arrow key during the move into a NEO view cancels that move and begins turning from where the camera is, never snaps.
- A double tap on a NEO still enters its view and swallows the click that follows, as 07 landed it. A tap in empty space at a NEO view does nothing to the view (it does not leave, as in the prototype).

**What the wheel does at a NEO view: not decided by the user.**

- Decided without the user: (2026-12-06, at cutting) the wheel at a NEO view no longer leaves the view; it pulls the camera back from the rock and returns, around the same rock, as the prototype's did, clamped so the rock never gets closer than ticket 18's default distance (closer would push the rock under the card) and no farther than about twice that, so the rock is still the point of the view. One wheel turn on the track at the Today stop and beyond is unchanged. This is the closest existing pattern (the prototype's wheel at a focused NEO). Alternatives if the user prefers: the wheel does nothing at a NEO view (the page does not scroll and the view stays), which is the simplest and keeps ticket 18's budget exact; or the wheel leaves the view as 07 landed it, which is the behavior the user is unhappy with for the drag and may also want changed.

**Blocked by:** 17. (17 owns `NeoViewLayer.tsx`, the file this ticket changes; 18 is landed and this reads its budget. 16 re-lays the card and may move the budget constants: if 16 lands first this ticket reads them as 16 leaves them.)

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser at both sizes and a person's eye (a drag cannot be judged from output).

**Removes:** The drag and the wheel as exits from a NEO view (the pointer-distance exit and the wheel exit in `NeoViewLayer.tsx`), and ticket 07's "a free drag of the camera" as an exit.

**Size:** M. (A new orbit state and its limits, the wheel's clamp, the arrow keys and the budget check at every angle; each part is small.)

**Status:** ready-for-agent

Builder: the Assignment's `claude` `opus` builder row for a ticket of this size, as the user's standing rule sends larger tickets to Opus; the chief of staff may move it to the `sonnet` row if the wheel is cut to "does nothing".

Files you own: `src/components/Scene/NeoViewLayer.tsx` (the pointer and wheel effect and the pose it applies; not the lights, ticket 17's), `src/lib/scene/track.ts` and `track.test.ts` (only a new pure orbit function and its limits beside `computeViewLookAt`; not the budget constants' values), `src/lib/scene/neoViewControl.ts` if the turn state must live there, `src/lib/scene/copy.view.ts` and its test (the keys hint only), and a new `neoViewOrbit.ts` pure module with `neoViewOrbit.test.ts` if the builder splits the orbit math out. Do not edit `NeoViewHud.tsx`, `SceneHud.tsx` or anything ticket 16 lays out.

- [ ] Tests first, seen failing on `master`: `neoViewOrbit.test.ts` (or the new cases in `track.test.ts`) pins the pure orbit: a horizontal drag of N px turns yaw by about N * 0.0055 rad and a vertical drag changes pitch by about N * 0.0045 rad within plus or minus 0.8 rad; a drag past the limit stops at the limit; the rock's lowest projected point is above the card's budget at the limit pitch and at every yaw, for every NEO of both fixture days at 1280 by 800 and 390 by 844; the wheel's clamp (never closer than the default, never farther than the cap). A component or unit test of the pointer handler that a move past `DRAG_PX` at a NEO view does not call `neoViewControl.exit()`, and that `Esc` and `neoViewControl.exit()` from "Back to Earth" still do.
- [ ] Runtime check, looked at, on both fixture days at 1280 by 800 and 390 by 844: drag left, right, up and down at a NEO view and stay in the view; the whole rock clear of the card at the pitch limits (rock's lowest pixel row and the card's top edge row measured, in a README beside the screenshots in `docs/plans/connected-system/runtime-checks/2026-12-06-ticket-20/`); `Esc` and "Back to Earth" leave; Previous and Next NEO step continuously after a turn; a tap in empty space leaves the view as it is; the wheel does what the Decided line says. Reduced motion once. The builder says what was not seen.
- [ ] Keyboard and screen reader: the arrow keys turn the view, `Esc` leaves, and Tab still reaches Previous NEO, Next NEO and Back to Earth; how you checked. A touch drag on a phone-sized viewport (a real phone is not required, say what was used).
- [ ] A drag or key during the automatic move into a NEO view cancels it and turns from the current pose without a snap (Slice 10 rule 1), tested or shown.
- [ ] `./wf check` passes.

## Comments

- 2026-12-06 (about 22:15 EST, the user): "while im in the rock wiew when i click somewhere in space to rotate around the neo it just take me back to the orbit view again is that supposed to happen or is that address in later tickets?"
- 2026-12-06 (about 22:24 EST, the user): "yes file the ticket for the neo view drag. this is part of what i mean when i said some of this feels like a minor regression from the prototype." Answer to the first question: it was specified that way in 07, and no later ticket changes it; this ticket does.
- 2026-12-06 (at cutting, by a subagent of the chief of staff): read `NeoViewLayer.tsx` at `78def95` and the prototype's `VariantA.tsx` for the lines above (all of the line numbers are approximate and from the file as read); did not run either in a browser. Not checked: whether `Esc` is wired at a NEO view in `NeoViewLayer.tsx` or in a key handler elsewhere (it works today per 07's runtime check), and whether the arrow keys are free at a NEO view.
- Ticket 21 is the wider look at what else the build lost from the prototype.
- 2026-12-07 (about 19:24 EST, the user, after a preview of 15, 16 and 17 merged): "I don't think, when you're viewing from a rock's perspective, you can even pan over to see where the Earth actually is without it completely escaping the view and just going back to the outer distance view." The user's goal: pan over from the rock and find Earth. See [the wiki page](../../../agents/wiki/hud-at-the-right-moment-2026-12-07.md).
- 2026-12-07 (guided-tour overtakes, decided by the chief of staff): the wheel line is now decided by the user: "assumptions are fine, go with your recs" (`docs/agents/wiki/guided-tour-2026-12-07.md`, 21:18 EST). This ticket runs after guided-tour 05, which changes the NEO view pose its budget check measures (same files: `track.ts`'s NEO view pose, `NeoViewLayer.tsx`). Status unchanged.
