# Ticket split for the guided tour

Companion to [spec.md](spec.md), cut 2026-12-07 after the user's 21:18 answer ("assumptions are fine, go with your recs"). Five tickets, all `ready-for-agent`, all `local (desktop-2o35kmv)`. "Owns" means the only ticket in its wave allowed to edit the file; a builder that needs a file it does not own stops and says so in a Comment.

## The tickets

| # | Title | One-line scope | Blocked by | Size |
|---|---|---|---|---|
| 01 | The tour's frame and beat 1 | The pure tour module (plan of all five beats, controller, input ownership, visibility), beat 1's words with names, distances and sizes, Skip, Next, keys, scroll and swipe steps, the first step by itself, restart on every load, each later beat in a plain first form with what `master` has | None | L |
| 02 | Beat 2: the pull-back with words beside things | The caption layer (beside things; bottom edge on a phone), the distance line, the 12 s pull-back judged beside prototype A | 01 | M |
| 03 | Free exploration as the HUD verdict asks | Pills hidden until hover, focus or tap; one dim line of controls; numbers summoned; folds connected-system 19 | 01 | M to L |
| 04 | Beat 3: light crosses the rings | Still camera, prototype B's glowing pulse at the light's distance, countdowns, clock, jet caption, the compressed view's labels, the free-exploration light run | 01, 02, 03, connected-system 17 | L |
| 05 | Beat 4: beside a rock | NEO view pose with Earth and the Moon in frame and the rock at half the frame, the caption and two discs beside the rock, the not-to-fear lines | 01, 03, connected-system 17 | M to L |

## Waves

| Wave | Lane A | Lane B | Starts when |
|---|---|---|---|
| 1 | 01 | | now (blocked by nothing on `master`; edits none of connected-system 17's files) |
| 2 | 02 | 03 | 01 has landed |
| 3 | 04 | 05 | 02 and 03 have landed (03 only, for 05), and connected-system 17 has landed |

Two builders can run side by side in waves 2 and 3. Connected-system 20 is not in this plan, but it shares 05's files (`track.ts`'s NEO view pose, `NeoViewLayer.tsx`): it runs after 05, not beside it. Connected-system 21 (an audit, no code) can run beside anything.

The user sees the tour from wave 1 on: 01 gives the whole tour in plain forms with beat 1 at the prototype's standard; each later ticket brings one part to the prototype.

## File ownership per ticket

| Ticket | Owns (may edit) | Must not edit |
|---|---|---|
| 01 | new `tourPlan.ts`, `tourController.ts`, `tourInput.ts`, `tourVisibility.ts`, `copy.tour.ts` and their tests (in `src/lib/scene/`); new `TourHud.tsx` and its test, new empty `TourCaptions.tsx` (in `src/components/Scene/`); `opening.ts`, `trackController.ts` and their tests; `SceneLoader.tsx` (mount, panel open and close, no-WebGL description); `SceneHud.tsx`, `SceneLabels.tsx`, `NeoViewHud.tsx`, `RulerHud.tsx` (visibility during the tour and key gates only) | `track.ts`, `TrackLayer.tsx`, `RulerLayer.tsx`, `NeoViewLayer.tsx`, `SceneCanvas.tsx`, `rulerController.ts`, `space.ts`, `copy.ts`, the rock files (connected-system 17 is in a fix round on several of these) |
| 02 | `TourCaptions.tsx` and its test, new `tourCaptions.ts` and its test, new `copy.tourPullback.ts` and its test, `trackController.ts` (the tour pull-back's ease only) | `tourPlan.ts`, `tourVisibility.ts`, `SceneLabels.tsx`, `SceneHud.tsx`, `TourHud.tsx`, `opening.ts`, `track.ts`, the canvas |
| 03 | `tourVisibility.ts` and its test (the `ended` branch), `SceneLabels.tsx` (when a label shows), new `DimLine.tsx` and its test, `SceneHud.tsx`, `TrackReadout.tsx`, `SceneLegend.tsx` and their tests, `RulerHud.tsx` and `DistanceModeControl.tsx` (place and when shown), `NeoViewHud.tsx` (the picker only), `TourHud.tsx` ("Start the tour again" only), `readout.ts`, `EarthPip.tsx` (Earth's label on hover, focus or tap only), new `copy.dimLine.ts` and its test | `TourCaptions.tsx`, `tourCaptions.ts`, `trackController.ts` (02's), `tourPlan.ts`, `tourController.ts`, `labelLayout.ts`, `track.ts`, `RulerLayer.tsx`, `NeoViewLayer.tsx`, the canvas |
| 04 | `ruler.ts`, `rulerController.ts` and their tests, `useRulerState.ts`, `RulerLayer.tsx`, `RulerHud.tsx` (what Play does), `tourCaptions.ts`, `TourCaptions.tsx` and tests (beat 3's caption and clock only), `TourHud.tsx` (how beat 3 is applied only), new `copy.tourLight.ts` (or `copy.ruler.ts`) and its test | `track.ts`, `neoView.ts`, `NeoViewLayer.tsx`, `NeoViewHud.tsx` (05's), `tourPlan.ts`, `tourVisibility.ts`, `SceneLabels.tsx`, `DimLine.tsx`, `SceneCanvas.tsx`, the rock files |
| 05 | `track.ts` and `track.test.ts` (the NEO view pose and the card budget constants), `neoView.ts` and its test, `NeoViewLayer.tsx` (the pose, the Earth and Moon labels, the edge marker; not the lights or the pointer and wheel effect), `NeoViewHud.tsx` (the card and caption; not the picker), `copy.view.ts` or new `copy.tourRock.ts` and its test | `RulerLayer.tsx`, `ruler.ts`, `rulerController.ts`, `tourCaptions.ts`, `TourCaptions.tsx`, `TourHud.tsx` (04's), `tourPlan.ts`, `tourVisibility.ts`, `SceneLabels.tsx`, the rock files, `SceneLights.tsx` |

Shared on purpose, never in the same wave: `TourHud.tsx` (01 creates it; 03 moves one button out; 04 changes how beat 3 is applied), `tourVisibility.ts` (01's tour branch, 03's `ended` branch), `SceneLabels.tsx` (01, then 03), `RulerHud.tsx` (01's gate, 03's place, 04's behavior), `NeoViewHud.tsx` (01's gate, 03's picker, 05's card), `tourCaptions.ts` and `TourCaptions.tsx` (02, then 04), `trackController.ts` (01, then 02).

## The three answered questions and the two additions, by ticket

- The light beat's framing (compressed and labeled on a far day): the rule is built in 01's plan; 04 draws it and carries Vision tension 4.
- Arrival times after the tour (on while the run plays or is paused, otherwise hidden with the name until hover or focus): 03 reports the revealed object; 04 shows the arrival time with it.
- The wheel at a NEO view (pull back and return around the same rock, never leave): connected-system 20 builds it; 05 notes it and does not touch it.
- Sizes in beat 1, and the first step by itself: 01.

## Vision tensions, by ticket (each a reviewer's checkbox there)

1. "sees in ten seconds" (answered at 21:18): 01.
2. Not doing: impact prediction: 05 (and every ticket's copy test, through 01's banned-words list).
3. Not doing: an educational library: 01.
4. Principle 2, the compressed view on the desktop's default: 04.
