# 13: The opening pull-back plays on every page load

Parent spec: [../spec.md](../spec.md) (Slice 4, Slice 10 rules 1 and 4; `docs/VISION.md` principle 1 and "in ten seconds"). Changes one rule of ticket 05 ([05](05-camera-track-in-the-scene.md): "once per session").

## What to build

The user's words, 2026-12-06, about 20:22 EST, looking at the dev build at `http://localhost:3000`: "we should start at earth scale then zoom out on app launch ya feel". The page should open on a large Earth and pull back to Today's NEOs every time it loads, not once per browser-tab session.

**What is true now (read from the code on 2026-12-06; no browser was driven for this ticket).** The behavior the user asks for is specified (spec Slice 4) and built (ticket 05, landed at `7d87250`), and it is on by default:

- **Where the camera starts.** `DEFAULT_FIRST_VISIT_STOP` in `src/lib/scene/track.ts` is `"earth"`. On a first visit `planOpening` (`src/lib/scene/opening.ts`) puts the camera on the Earth stop: about 6 Earth radii from Earth's center at 1280 by 800 (about 13 at 390 by 844, where the shorter side is the width), Earth about 40% of the shorter side (`computeEarthStopDistance` in `track.ts`: Earth's radius over `DEFAULT_EARTH_SHARE` times the tangent of half the shorter field of view). `TrackLayer.tsx` calls `sceneController.open(...)` once the track exists, and the controller then eases to the Today stop over at most 6 seconds (`DEFAULT_PULLBACK_DURATION_SEC`; 4.7 to 5.4 s measured in ticket 05), with a visible Skip. The camera ends on Today: every NEO in frame.
- **When it is skipped.** In exactly two cases (`planOpening`): reduced motion (`prefers-reduced-motion: reduce`, read in `useSceneTier.ts`), and `seenThisSession`. It is not skipped by a query parameter (there is none; `?fixture=` only swaps the day's data in development), by a returning visit across sessions (the flag is in `sessionStorage`, so a new tab or window plays it again), or by the phone size (the phone plays it too). Any touch, key or wheel stops it, by design (spec Slice 10 rule 1).
- **Why the user may not have seen it.** `TrackLayer.tsx` writes the flag `neoapp.scene.pullback-seen` (`markPullbackSeen`) the moment the pull-back starts, and `sessionStorage` lasts for the life of the tab and survives a reload (a duplicated tab copies it). So someone working on the dev build in one tab sees the pull-back once, on the first load, and every reload after opens on the Today stop, still. That matches the user's report. Two more causes could add to it, neither checked: the OS reduced-motion setting on this machine (it also opens on Today, still), and a slow first frame (shader compile and the Earth texture in the development server) eating the first seconds of the 5 s move, which is timed by the wall clock and not by frames.

So this is not a missing feature and not a defect in the code: it is ticket 05's once-per-session rule (spec Slice 4: "It plays once per session; a reload within the session opens on the Today stop"), which the user's words now overrule for "app launch". The difference from 05: **05 plays the pull-back on the first load of a tab session only; this ticket plays it on every page load.**

**What to build.**

- Remove the session flag. A page load always opens on the Earth stop and pulls back to Today, unless reduced motion is set (then it opens on Today, still, as now). `planOpening` no longer takes `seenThisSession`; `hasSeenPullback`, `markPullbackSeen`, `browserSessionStorage`, `FlagStorage` and `PULLBACK_SEEN_KEY` are deleted from `opening.ts`; `TrackLayer.tsx` stops reading and writing `sessionStorage`.
- Everything else of 05's opening stays: at most 6 seconds, Skip visible while it runs, any input stops it and acts on its own meaning, the one-line captions, a resize keeps the camera, and the visitor can reach every NEO with nothing but the Today stop (Slice 10 rule 3). Nothing about the track, the stops or the captions changes.
- A pull-back that has not finished when the visitor scrolls or presses a key is left where the input put it, as now; it does not restart on the next input.
- Not in this ticket: a "replay the opening" control (the Earth stop button already goes there), a longer opening, or any change to the 6 second cap.

- Confirmed by the user, 2026-12-06 20:33 EST, asked by the chief of staff whether the pull-back plays on every page load or stays once per tab: "every page load, send 13 out". The line below was written before that answer.
- Decided without the user: (2026-12-06, from the user's words "on app launch") every page load, not once per session. The user's earlier answer (spec question 2, "Large Earth, then pull back") carried the recommendation's "once per session" with it, so this changes a rule they accepted; the vision's "sees in ten seconds" still holds because Today's NEOs are on screen within about 5 seconds, Skip is visible throughout and nothing is blocked. If the user would rather have a reload open on Today, the alternative is to keep the flag and clear it when the tab is new (what 05 built); say so and revert this ticket's change.

**Blocked by:** None. (Tickets 06, 07 and 10, being built on another machine, do not edit the files below: 06 owns the ruler layer, `RulerHud.tsx`, `copy.ruler.ts` and new ruler helpers; 07 owns the NEO view layer, `NeoViewHud.tsx`, `copy.view.ts`, `NeoPanel.tsx` and the NEO view pose in `track.ts`; 10 owns the distance mode files, `SceneLegend.tsx` and `copy.mode.ts`, and its card forbids editing the track layer file. This ticket must not edit `track.ts`: leave `DEFAULT_FIRST_VISIT_STOP` as it is.)

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser to watch the opening, and a reload.

**Removes:** The once-per-session rule: `hasSeenPullback`, `markPullbackSeen`, `browserSessionStorage`, `FlagStorage`, `PULLBACK_SEEN_KEY`, the `seenThisSession` input, and the `sessionStorage` reads in `TrackLayer.tsx`.

**Size:** S.

**Status:** done (2026-12-06, landed on master at 94b26ae)

Files you own: `src/lib/scene/opening.ts` and `opening.test.ts`, `src/components/Scene/TrackLayer.tsx` (the opening effect only), and a one-line note in the spec's Slice 4 (`docs/plans/connected-system/spec.md`, "It plays once per session; a reload within the session opens on the Today stop") saying that ticket 13 changed it to every page load. Do not edit `track.ts`, `trackController.ts`, `sceneState.ts`, `copy.opening.ts`, `SceneHud.tsx` or any other component. If `trackController.test.ts` or another test names `seenThisSession`, change only that argument.

- [x] Tests first: `opening.test.ts` expects `planOpening` to start on the Earth stop and play the pull-back on every call when reduced motion is off (there is no "seen" input), and to start on the Today stop, still, when it is on; the old session-flag tests are removed with the code. Seen failing first.
- [x] Runtime check in a browser, screenshots on the far and close-pass fixture days (`?fixture=far`, `?fixture=close`) at 1280 by 800 and 390 by 844: load the page, watch the opening frame (Earth large), the pull-back and Today; reload the same tab and see it play again; Skip, a wheel turn and a key each stop it; with reduced motion set the page opens on Today, still. The builder says what was not seen.
- [x] The pull-back still takes at most 6 seconds, measured as ticket 05 measured it.
- [x] `./wf check` passes.

## Comments

- 2026-12-06 (builder, Sonnet 5.5): built. Runtime evidence: [runtime-checks/2026-12-06-ticket-13/README.md](../runtime-checks/2026-12-06-ticket-13/README.md). Pull-back 4.6 to 5.5 s on load and reload, under the 6 s cap.
- "Seen failing first": `vitest` does not type-check, and a missing `seenThisSession` reads as false, so the new `planOpening` tests passed at runtime against the old code. They failed under `tsc --noEmit` (`seenThisSession` is required by the old `OpeningInput`), which is what I saw.
- Decided without the user: in `trackController.test.ts` I deleted the one test "a reload in the session opens on Today, still" (it tested the removed rule) and dropped the `seenThisSession` argument from the other calls. The ticket allowed only the argument change; the deleted test has no meaning without the flag. Reviewer: check that.
- Not done: a slow first frame in the development server can still shorten the visible pull-back (wall-clock timing, unchanged from 05). Not seen on a real GPU.

- 2026-12-06 (about 20:35 EST): cut by a subagent of the chief of staff from the user's words above, after reading ticket 05, its RUNS.md entry, `opening.ts`, `trackController.ts`, `TrackLayer.tsx` and `track.ts`. Not checked: what the user's browser had in `sessionStorage`, the machine's reduced-motion setting, and whether a slow first frame in the development server cut the opening short (a real GPU and the dev build would show it). If the pull-back still seems missing on a fresh tab after this lands, check those two before filing a defect.
- 2026-12-06 (20:47 EST): a subagent of the chief of staff corrected one sentence under "What is true now": the Earth stop is about 6 Earth radii from Earth's center at 1280 by 800 (about 13 at 390 by 844), not "about 3", worked from `computeEarthStopDistance` and `DEFAULT_EARTH_SHARE = 0.4` in `track.ts`. Nothing this ticket builds changes. Ticket 15 raises the share to 0.8, which puts the stop at about 3 Earth radii on desktop.
- 2026-12-07 (guided-tour overtakes): see guided-tour 01 for the overtaken parts: every load opens at beat 1, the pull-back waits for the tour's step, and reduced motion opens on beat 1.
