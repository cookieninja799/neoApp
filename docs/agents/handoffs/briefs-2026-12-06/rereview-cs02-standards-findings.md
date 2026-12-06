# Standards re-review: connected-system ticket 02 (track module)

Reviewed `src/lib/scene/track.ts` and `track.test.ts` as on master (landed in 9e59ca6 and d835442). I read the full diff 9e59ca6^..d835442 and the fix-only diff 9e59ca6..d835442. Standards sources: `docs/agents/standards.md` (the American-spelling rule, which found nothing in the two files) plus the smell baseline. I ran no check, build or server.

## Blocking

1. **The "never clips the NEO" test and the comment on `DEFAULT_NEO_NEAR_STANDOFF_FRACTION` measure the wrong distance, so the test cannot fail for the failure it names.**
   - Rule: the fix's own stated requirement ("near strictly below the NEO's front surface so the rock is never clipped"), and the baseline rule that a test whose name overstates what it asserts is a defect. The test is named "never clips the NEO at a NEO view".
   - Where: `track.test.ts:501-520` (asserts `near < standOff` and `near < standOff - neoRadius`); `track.ts:24-28` (comment: "Strictly below 0.75 ... so the NEO is never clipped").
   - Why it falls short: a near plane clips by depth along the view axis, not by straight-line distance. The camera sits at `0.6*standOff` outward and `0.8*standOff` sideways of the NEO (`track.ts:172-173, 242-252`) and looks at Earth's center (`lookAt: ORIGIN`). So the NEO's center is `0.6*standOff = 2.4r` deep along the view axis, and its nearest point is `1.4r` deep. The code's `near = 0.25*4r = 1r` clears that by only `0.4r`.
   - Failure case: any fraction above 0.35 clips part of the NEO, and 0.5 gives `near = 2r`, which is past the NEO's front. Both fractions pass the test (bound `3r`) and satisfy the comment's "below 0.75" claim. The comment is therefore false, and the test would stay green while the NEO is cut.
   - Checked: I computed the camera-to-NEO vector `-s(0.6·dir + 0.8·side)` against the forward vector `≈ -dir`. Their dot product is `0.6s` for every NEO, because the NEO's distance cancels out.
   - Fix: bound `near` by `0.6*standOff - radius`, or compute the depth from the pose, in the test. Either fix the 0.75 comment or derive the fraction from the stand-off and radius. Ticket 07 will change the look direction (known). When it does, this check changes again, and then it must be the depth along the new forward axis.

## Non-blocking

1. **The ticket's decided line is now false for NEO views, and no assertion covers them.**
   - Where: `docs/plans/connected-system/issues/02-track-module.md` line 41 says "`far / near <= 1e5` on every on-track and NEO-view pose". Line 42 narrows this, but line 41 is still there.
   - What changed: d835442 deleted the NEO-view `far > near` and `far/near <= MAX` assertions from the NEO-view test (old `track.test.ts` lines ~330-340). Only `far > neoDistance + 1` and a flag check remain. Nothing now asserts `far > near` or that a NEO-view pose is finite, and the new `neoStops` have no finiteness test at all.
   - Soundness of giving up the bound: yes, sound. Spec Slice 2 line 132 now says a NEO view needs the logarithmic depth buffer. My count agrees: the ratio is about 7e6 on the close fixture and 4e8 on the far fixture (`far ≈ 6262` over `near = 1.5e-5`). I checked this against the near and far formulas in `buildNeoViewStop`. The give-up is deliberate and correct. Only the leftover wording and the missing finite/`far > near` check are at fault.

2. **`requiresLogDepth` test (known) is a tautology; the cause is worse than described.**
   - Where: `track.test.ts:515-517`. It re-evaluates the same expression the module uses (`far / near > MAX`) and compares. It cannot fail.
   - Why it is worse: for any real NEO the flag is always `true`. True radii are about 1e-5 Earth radii, so the ratio is at least 1e6. The `false` branch is never exercised by any fixture, so the flag carries no information.
   - Fix: add a fixture with a large NEO radius so the flag is `false`, or assert `true` for the two fixtures.

3. **`NEO_VIEW_DEPTH_STRATEGY` is a dead export.**
   - Where: `track.ts:36`. It is not read by any code in `src/lib/scene`. The only reader is `track.test.ts:127`, which asserts the constant equals its own literal. That is a change-detector, not a behavior test.
   - Fix: remove it, or let the Scene (ticket 04) read it.

4. **Test for the Earth share is described wrongly.**
   - Where: `track.test.ts:245-265`, comment at `:261` ("allows floating-point rounding").
   - Why: `projectEarthShareOfShorterSide` projects the points `±R` along the axis perpendicular to the look direction. Those points are at depth `d`, so the result algebraically equals the module's own formula `R/(d·tanHalfShort)`. The actual deviation is about 1e-16, not 0.005. The ±0.005 band would hide a roughly 1.2% error.
   - The test is also the module's formula in a longer form, and the test is named "at least 40%" while accepting 0.395. A true sphere silhouette (tangent points at `R/sqrt(d²-R²)`) is about 1.4% larger at `d ≈ 6`, so "40% of the shorter side" holds for a flat disc, not for a sphere.
   - Fix: say "flat-disc share", or use the tangent-limb silhouette for a sphere. Make the tolerance honest in the comment.

5. **The ≤1-NEO rule contradicts ticket and spec wording, with no record of why.**
   - Where: `track.ts:511` and `:532`, and the test at `track.test.ts:399-420`.
   - Rule: ticket line 12 ("A day with zero or one NEO reduces to Earth and Moon") and spec line 280 ("the stops reduce to Earth, Moon").
   - What the code does: for a one-NEO far day (6500 ER) the track is Earth, Moon, Today, and the test asserts that. It may be a reasonable reading, since the Moon stop can't frame a NEO at 6500 ER, but the fix commit made the choice without a Comments line or a spec change.
   - Also: the priority numbers 4/3/2/1, and the swap of Moon and Today priority at `neos.length <= 1`, are unnamed magic numbers with no comment saying why. The merge test (`track.test.ts:329-366`) never covers the path where Moon wins over Today (the ≤1-NEO case), nor the one where Today replaces Moon.

6. **Silent error handling.**
   - `sortNeos` (`track.ts:398-413`) drops NEOs with a non-finite or non-positive distance, or a bad radius, without a signal. `neoStops.length` can then differ from the input, with no log and no returned list of dropped NEOs. It also keeps `radius === 0` (`>= 0`), which gives `standOff = 0`, a camera inside the NEO's center, and a ratio of about 1e11 via the `MIN_NEO_SAFE_NEAR` branch (`:257-260`). Nothing tests either path.
   - `stepStop` with an unknown id returns `stops[0]` (`:619-622`). `stepNeoView` with an unknown id returns `neoStops[0]` even for direction `"prev"` (`:650-652`). Both hide a caller bug behind a plausible-looking result.
   - Untested branches: `sanitizeFovDeg`, `sanitizePositive` fallbacks, the pole-aligned `perpendicularUnit` case (`|dir.y| > 0.99`) and the dead-looking `far <= near` fallback in `computeAdaptiveNearFar` (`:368-370`; for realistic inputs `far > near` always holds).

7. **Coupled constants whose comment hard-codes another constant.**
   - `DEFAULT_NEO_NEAR_STANDOFF_FRACTION`'s comment hard-codes "4 NEO radii" and the 0.75 figure. Changing `DEFAULT_NEO_STANDOFF_RADII` makes the comment false. The ticket asked that every default be a named constant, which is met, but these two must move together and nothing enforces it. (This is one cause of blocking finding 1.)
   - `NEO_STANDOFF_OUTWARD_WEIGHT` and `NEO_STANDOFF_SIDE_WEIGHT` set the camera 53° off axis. The code's comment says only "unit weights". It does not mention that the NEO ends up out of frame, which is the known issue fixed by ticket 07.

8. **Duplicated logic.**
   - The clamp-at-ends step logic is written out twice (`stepStop` and `stepNeoView`, `track.ts:614-657`).
   - The "earth stop or first stop" lookup is repeated in `getPullbackDurationSec` (`:698`) and `getFirstVisitLandingStop` (`:751`).
   - The half-FOV maths (`(fovDeg * Math.PI) / 360`) is repeated in `computeEarthStopDistance` and `computeFitDistance`, and in five places in the test.

9. **Test weakness (known): the pull-back-never-above-6-s assertion.**
   - Where: `track.test.ts:580`. `span` is at most 1 by construction, so `duration <= 6` cannot fail, and the d835442 rename dropped "keeps pull-back duration <= 6 seconds" from the test title while the assertion stays. The new proportional-scaling checks are real. I found nothing worse than described.

10. **Continuity test is loose.**
    - Where: `track.test.ts:221-238`. The 1% threshold at `eps = 1e-4` is about 10 times the log-mapping's natural step (about 0.1% for a distance span of ln(36000/2.75) ≈ 9.5). A jump of up to 10× the natural step would pass. The ticket asked for "no jump at a fine step", so this is acceptable, but it does not need to be that loose.
