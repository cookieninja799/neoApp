# Spec re-review: connected-system ticket 02 (track module)

Reviewed `src/lib/scene/track.ts` and `track.test.ts` on master (commits 9e59ca6 and d835442), by reading the code and tests, against `docs/plans/connected-system/issues/02-track-module.md`, spec Slices 2, 3 and 5, and VISION. I ran nothing and edited nothing. I did the geometry and arithmetic by hand and give each number below.

## Blocking

no findings

Item by item, the code meets the ticket:
- **Log mapping** (`createCameraTrack` and `getPoseAtTrackPosition`, track.ts:455-604): the formula is `exp(logMin + (logMax-logMin)*u)`. The near end is `min(2.75, earthDistance)`. The far end is `max(2*min, 2.5*farthest, 3.8*Moon orbit, todayDistance)`. Both lower bounds hold by construction.
- **Stops**: Earth, Moon, Nearest and Today are merged by a ratio below 1.5 against the previous kept stop (track.ts:427-453). There is one NEO view per NEO. Zero and one NEO do not throw (tests at track.test.ts:368-420).
- **Pose**: every on-track pose has finite position, look-at, near and far. The depth bound is `DEFAULT_MAX_DEPTH_RATIO = 1e5` for on-track poses. I checked the clamp path in `computeAdaptiveNearFar` (track.ts:343-372) by hand and the ratio cannot exceed 1e5 for NEOs out to about 8e4 Earth radii.
- **NEO view**: the camera is 4 NEO radii from the NEO, because the weights 0.6 and 0.8 give `sqrt(0.36+0.64) = 1`. It looks at the origin (Earth). The test at track.test.ts:482-488 checks both.
- **Navigation**: `stepStop` and `stepNeoView` clamp at the ends. The last-NEO choice (stop, do not wrap) is stated in the doc comment at track.ts:629-633.
- **Playback and reduced motion**: `advanceTrackPosition` takes a rate multiple (track.ts:663-678). `easeTrackMove` is a cubic ease-in-out. `getReducedMotionPath` returns only the stops and lands on Today.
- **Constants**: every default the ticket names is a named exported constant. `track.ts` has no import lines at all, so there is no `three` import and no import of ticket 01's module. The test imports only `vitest` and `@/lib/scene/track`.

The fix commit's give-up of `far/near <= 1e5` at NEO views is sound:
- At a NEO view the near plane must be less than about 1.4 NEO radii (the nearest rock point along the view axis), while far must pass Earth at 18 to 14,500 Earth radii. That ratio is at least about 1e6 and cannot be bounded by any near/far choice.
- Spec Slice 2 (spec.md:132) now says a NEO view needs the logarithmic depth buffer. The module signals this with `requiresLogDepth` and `NEO_VIEW_DEPTH_STRATEGY`.
- The original (pre-fix) near, `max(0.25*standOff, far/1e5, 1e-9)`, would have been `far/1e5`, about 0.16 Earth radii on a far day. That is thousands of times the stand-off, so the rock was clipped.
- The new near, `0.25 * standOff`, is one NEO radius. The nearest rock point along the view axis is `0.6*4r - r = 1.4r` away, so the rock is not clipped. I checked this by hand.
- The fix test would have failed on the original code, because near was well above `standOffDistance`.

## Non-blocking

1. **The NEO-clipping fix test is weaker than its name and its constant's comment.**
   - Rule: the fix's goal is "near plane never clips the NEO". The test is "never clips the NEO at a NEO view (near < standOffDistance)" (track.test.ts:501-520).
   - Shortfall: the assertions are `near < standOff` and `near < standOff - neoRadius` (=3r), as if the front surface sat 3r from the camera. Along the view axis it is only 1.4r away, because the camera is placed 0.6*standOff behind the NEO and looks along the Earth line.
   - Effect: with `DEFAULT_NEO_NEAR_STANDOFF_FRACTION` anywhere from 0.35 up to 0.75 the rock is clipped, yet the test still passes. The doc comment at track.ts:24-28 ("Strictly below 0.75 ... so the NEO is never clipped") states the same wrong bound. The correct bound is below 0.35.
   - Checked: with fraction 0.7, near = 2.8r. The test passes (2.8r < 4r and 2.8r < 3r), but the front of the rock at 1.4r is inside near. The test would catch only the original far/1e5 bug, not a smaller regression.
   - Also, the last assertion in that test (`requiresLogDepth` equals the same ratio test) is the known tautology.

2. **The "20 times baseline" playback test saturates, so it does not check the multiple.**
   - Rule: "rate as a multiple (1 is baseline, 20 is twenty times it)".
   - Shortfall: the test (track.test.ts:561-570) starts at u=0.1 with a 0.5 s step. At 20x the move is 0.5*20/6 = 1.67, which clamps to 1, so `u20x` is 1 for any rate of about 11 or more.
   - Effect: the assertion `u20x - u0 ~ min(1-u0, (u1x-u0)*20)` becomes `0.9 ~ 0.9`, and a rate bug such as 10x or 15x would pass. The 20x check on `getPullbackDurationSec` tests a different function.
   - Fix: use a small step, for example 0.01 s.

3. **The Moon stop and the Nearest stop are never tested, and the stop order differs from the ticket's list.**
   - Rule: stops are Earth, Moon (the orbit fills the view), Nearest (Earth and the nearest NEO both in frame), Today.
   - Shortfall: no test asserts the stop list on an ordinary day. `CLOSE_PASS_NEOS` and `FAR_DAY_NEOS` are used for Earth share and Today fit only. No test checks that Nearest frames Earth and the nearest NEO, or that Moon frames the orbit.
   - Effect: stops are sorted by camera distance, so on a close-pass day the order is Earth, Nearest (about 54), Moon (about 181), Today. That is sensible for a monotone track, but it is untested. Ticket 05's caption and step order depends on it, so it should be pinned.

4. **On a day with two or more NEOs inside the Moon's orbit, the Moon stop disappears.**
   - Rule: "Today ... merged under 1.5" and "A day with zero or one NEO reduces to Earth and Moon".
   - Shortfall: with two or more NEOs inside the orbit, `todayDistance` equals `moonDistance`. Today (priority 3) beats Moon (priority 2), so the named Moon stop and its caption id are lost (track.ts:506-512, 532).
   - Effect: it is only one view, but there is no test for this case. For one NEO the code does keep Moon. The same rule makes a one-NEO far day yield Earth, Moon and Today, not "Earth and Moon" as the ticket's summary says. That is correct for "every NEO in frame", and the test at track.test.ts:399-420 pins it.

5. **The far end of the track is not "about 2.5 times the farthest NEO" on portrait.**
   - Rule: "about 2.5 times the farthest NEO".
   - Shortfall: `maxDistance` is also raised to `todayDistance` (track.ts:488-493). I computed 3.0x at 1280x800 and about 6.1x at 390x844. For example, a far day at 390x844 gives about 89,000 against 14,500.
   - Effect: this follows from the ticket's own requirement that Today be in frame on a phone, so I do not call it wrong. But it makes the slider range and each stop's `trackPosition` depend on aspect. The test (track.test.ts:172) asserts only the lower bound, so it would never notice the multiple drifting.

6. **`earthRadius` mixes units.**
   - Rule: the input has "the Earth radius (1)". `TrackNeoInput.distance` is in Earth radii, while `earthRadius` is documented as "Scene units" (track.ts:102).
   - Shortfall: the module uses NEO distances and the Moon orbit as scene units directly. Any `earthRadius` other than 1 puts Earth and the NEOs in different units.
   - Effect: latent only, since the ticket fixes it at 1. It would be safer to drop the parameter or normalize by it.

7. **`sortNeos` silently drops NEOs with a non-finite or negative distance or radius** (track.ts:398-413).
   - Rule: "one NEO view per NEO".
   - Shortfall: a NEO with a missing or NaN radius vanishes from Today framing and from the NEO views, with no signal. The ticket does not say how to treat bad input.
   - Effect: ticket 05's adapter should guarantee valid numbers, or the drop should be stated.
