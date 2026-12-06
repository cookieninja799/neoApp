# 02: Track module (pure)

Parent spec: [../spec.md](../spec.md) (Slice 3, Slice 4's numbers, "Testing Decisions", Seam 2).

## What to build

One pure module for the camera track: the one path the camera travels through the Scene, from a large Earth out to all of Today's NEOs, with named stops on it and a side branch to stand beside each NEO. It has no `three` import and no GPU, so where the camera is, and whether every NEO is in frame, is decided and tested in numbers. It lives in a new `src/lib/scene/track.ts`.

It takes its input as plain data and does **not** import ticket 01's module (the two are built at the same time): define the input type here as, for each NEO, an id, a distance from Earth in Earth radii and a true radius in Earth radii (ordered nearest first), plus the Earth radius (1), the Moon's orbit radius in Earth radii (60.336), the camera's field of view (default 45 degrees) and the viewport's aspect. A later ticket adapts ticket 01's output to this input.

- **Track position** is one number from 0 to 1. It maps to the camera's distance from Earth by a logarithm (`exp(logMin + (logMax - logMin) * u)`), from about 2.75 Earth radii out to about 2.5 times the farthest NEO, and never less than 3.8 times the Moon's orbit radius at the far end, so each doubling takes the same scroll or the same time.
- **Stops**, each with a name, a caption id and a pose: **Earth** (the opening frame, Earth about 40% of the shorter side of the viewport), **Moon** (the Moon's orbit fills the view), **Nearest** (Earth and the nearest NEO both in frame), **Today** (every NEO and the Moon's orbit in frame), and one **NEO view** per NEO. Stops closer together than a factor of 1.5 in camera distance are merged. A day with zero or one NEO reduces to Earth and Moon (and the one NEO's view); this must not throw.
- **Pose** at a track position: position, look-at, near and far, all finite. Near and far are chosen so the depth ratio per pose is bounded (the adaptive option for the depth buffer in spec Slice 2); say what bound you used.
- **A NEO view** is off the track: the camera stands beside the NEO at a stand-off distance of a few NEO radii (default 4, a named constant), looking toward Earth. The pose and the Earth angular size seen from there are computed here (use the plain formula `2 * atan(radius / distance)` and say it is meant to equal ticket 01's helper).
- **Navigation**: next and previous stop from a stop and a direction (one step at the ends does nothing and is not an error); stepping between NEO views nearest to farthest; at the last NEO, the builder picks stop or wrap and states which in the report and a comment. Advance a position by a playback rate and a time step, with the rate as a multiple (1 is the baseline pace, 20 is twenty times it); an easing function for moves between stops.
- **Reduced motion**: a function that returns only the stop poses with no in-between poses (cuts), and the first-visit landing that is the Today stop.
- **Playback**: the maximum duration of the opening pull-back from the Earth stop to the Today stop is a named constant, 6 seconds by default (spec defaults, to be tuned by eye; keep every such default a named constant, easy to change).

**Blocked by:** None.

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Built on the main PC; the `Where` is local, not `routine`, so a scheduled run does not pick it while a pane is on it.

**Removes:** Nothing.

**Status:** done (2026-12-06, merged to master as d835442; both Open questions (user) answered below)

Files you own: new `src/lib/scene/track.ts` and `track.test.ts`. Do not edit any other file: not `values.ts`, not `space.ts` (ticket 01's lane), not any component, not `src/lib/terms*` or `GLOSSARY.md` (ticket 03's lane).

- [x] Tests first: `track.test.ts`, seen failing before any code exists, with these properties: for any track position in 0 to 1 the pose is finite; camera distance rises monotonically with track position; at each stop's position the pose equals that stop's pose; no jump across a stop boundary (continuity at a fine step); stops closer than a factor of 1.5 are merged; for a far-day input (every NEO beyond 6,000 Earth radii) and a close-pass input (nearest about 18, farthest about 480 Earth radii) the Today stop has every NEO and the Moon's orbit in frame at 1280 by 800 and at 390 by 844; Earth's diameter share at the Earth stop is at least 40% of the shorter side (within a stated tolerance); at a NEO view the look direction points at Earth; a day with zero NEOs and a day with one NEO give valid stops and no error; the reduced-motion path returns only the stop poses; stepping past the ends does nothing; pull-back duration never exceeds 6 seconds at the baseline rate.
- [x] No `three` import in the module or its test; `./wf check` passes.
- [x] Every default (stand-off distance 4, Earth share 40%, pull-back 6 s, depth bound) is a named exported constant.
- [x] The report states the exported names and input type that ticket 05 will use, the depth bound, and the at-the-last-NEO choice.

## Comments

- Answered (user, 2026-12-06): "Large Earth, then pull back" (spec question 2); the recommendation stands. Question as asked: (2026-12-06, from cutting 02) Where should the page open: on a large Earth that pulls back by itself in at most 6 seconds to all of Today's NEOs (skippable by any touch, key or scroll, once per session), or straight on all of Today's NEOs? Recommended: the pull-back from a large Earth. (Spec question 2.) This ticket builds the Earth stop and the Today stop and the move between them either way; the choice only decides which one the page lands on, which is a later ticket's wiring. Keep Earth's share (40%) and the 6 seconds as named constants, easy to change.
- Answered (user, 2026-12-06): "Yes, with a labeled pip" (spec question 3); the recommendation stands. Question as asked: (2026-12-06, from cutting 02) On a day when every NEO is more than 100 lunar distances away, is it right that the picture of the whole day shows Earth smaller than a pixel, marked by a label? Recommended: yes, since that is the true proportion. The alternative is to end the pull-back on the nearest NEO instead of on the whole day. (Spec question 3.) Build the Today stop as "every NEO in frame" and keep that a single named choice that is easy to change.
- Decided without the user: (2026-12-06, from building 02) Stepping past the last (or first) NEO view in `stepNeoView` stops/clamps at the end rather than wrapping, matching the Slice 3 rule that stepping past an end does nothing and says nothing.
- Decided without the user: (2026-12-06, from building 02) Adaptive near/far depth ratio bound set to `DEFAULT_MAX_DEPTH_RATIO = 1e5` (spec Slice 2), keeping `near > 0`, `far > near`, and `far / near <= 1e5` on every on-track and NEO-view pose while clamping `near` below half the distance to Earth's surface on-track.
- Review record (2026-12-06, from landing): Claude Sonnet spec and standards reviews of a34c987 found one blocking item (a NEO view's near plane was nearer than the NEO, so it was clipped) plus weak tests; the fix round `9a688bc` set near to a named fraction of the stand-off, added `requiresLogDepth` and `NEO_VIEW_DEPTH_STRATEGY`, and a Claude Sonnet spec re-review of the fix passed with no blocking finding. The Decided line below about `far / near <= 1e5` now holds for on-track poses only; at NEO views the bound is given up on purpose (Earth and a NEO cannot share a 1e5 range on a far day). The earlier coordinator did not keep the review output; this line is the record.
- Left for ticket 05 (2026-12-06, from landing; not blocking): at a NEO view the camera looks at Earth, so the NEO sits about 53 degrees off axis and out of frame, while spec Slice 5 wants the rock to fill about a third of the frame; and two tests are weak (pull-back never above 6 s, `requiresLogDepth`).
- Implementation notes (2026-12-06): Added pure `src/lib/scene/track.ts` and `src/lib/scene/track.test.ts` (15 tests, no `three` or `space.ts` imports). `TrackNeoInput` accepts plain `{ id, distance, radius, direction? }` (direction optional, defaulting to +X). `maxDistance` ensures `>= 2.5 * farthestNeo`, `>= 3.8 * moonOrbitRadius`, and `>= todayStopDistance` so narrow portrait aspects (390x844) keep the Today stop inside `[0, 1]` with every NEO and the Moon's orbit strictly in frame.
