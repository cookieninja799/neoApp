# 02: Beat 2: the 12-second pull-back, with words beside what they name

Parent spec: [../spec.md](../spec.md) (beat 2 under "What a visitor sees in each beat", "Reversal 3", "The HUD verdict, as part of the tour", "Phone", "Reduced motion"). Overtakes connected-system 15's "at most 6 seconds" and the connected-system spec's Slice 4 and Slice 10 rule 4 caps, for the tour's beat 2 only.

## What to build

The user, 2026-12-07 about 20:58 EST, to "Ticket 15: a 12-second pull-back with a replay": "yes to all three reversals". About 20:27 EST, on the HUD: information "needs to show up at the right time". The audience is a visitor who has just read beat 1: the camera pulls slowly back from Earth past the Moon's orbit to all of today's NEOs, and the words name each thing beside it as the camera reaches it, so the distance sinks in as a picture and a number.

**What is true after ticket 01.** Beat 2 plays the pull-back from the Earth stop to Today in 12 seconds through the track controller, with the NEO names shown as the beat's label exception, and no words of its own. `TourCaptions.tsx` is mounted and empty. The opening module's captions (`captionAt` in `src/lib/scene/opening.ts`: "Earth, 12,742 km across", the Moon's orbit, "Closest today") exist and are shown in the readout, which is hidden during the tour.

**Build:**

- **Captions beside things.** One caption at a time, placed beside the thing it names, appearing as the camera reaches it and fading as the camera moves on: Earth ("Earth, 12,742 km across"), the Moon's orbit ("The Moon's orbit: 384,400 km, 1 lunar distance"), then Today's NEOs with the closest named ("Closest today: <name>, 14.2 lunar distances"), each tagged as the opening module tags it (`NASA`; "worked from NASA's Miss distance" where derived). Reuse the opening module's caption words; only their place moves, from the readout to beside the thing. A caption never covers Earth's disc. The caption layer is the tour's (ticket 04 adds beat 3's caption to it); captions are real text in the tour's polite live region, each read once.
- **The distance line.** One quiet line on the bottom edge, beside Skip and Next, counting the distance from Earth to the view in kilometers and lunar distances, in ticket 16's words ("Distance from Earth to your view"). It shows during beat 2 only.
- **The ease.** Judge the pull-back's ease beside prototype A's (quadratic in and out, `INTRO_DURATION_SEC = 12.0`). If `master`'s ease reads differently over 12 seconds, give the tour's pull-back the prototype's ease in the track controller, for that move only; say which you chose.
- Beat 2 ends still at all of Today's NEOs (in the compressed view on a phone, labeled, as `master` does), waiting for the next step.

**Strings a visitor reads:** the three captions above (as the opening module words them), "Distance from Earth to your view" with its number in km and lunar distances, and their `NASA` tags. Any new string goes in a new `src/lib/scene/copy.tourPullback.ts` with its test, against ticket 01's banned-words list. No "Potentially hazardous" in this beat's own words; if a hazardous NEO's name shows as a label, its gold dot is the label layer's, as now.

**Phone (390 by 844):** captions sit in one line on the bottom edge, not beside the object (a caption beside an object covers much of a 390 px screen), above Skip and Next; nothing is a shrunk copy of the desktop part (ticket 16's phone rule). The beat ends in the compressed view, labeled.

**Reduced motion:** a step cuts to beat 2's final still frame (all of Today's NEOs), with the Earth and Moon captions shown as still lines, the closest NEO's caption, and the distance line at that view. Nothing fades in or out over time.

**Blocked by:** 01.

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser at both sizes and a person's eye beside prototype A.

**Removes:** The 6-second cap on the tour's pull-back (free exploration's moves keep theirs); the opening captions' place in the readout during the tour.

**Size:** M.

**Status:** ready-for-agent

Builder: the Assignment's `claude` `opus` builder row (the look of the captions is judgment; the user's standing rule for larger tickets). The chief of staff may move it to `sonnet` if it is cut down.

Files you own: `src/components/Scene/TourCaptions.tsx` (ticket 01's empty slot) and its test; a new pure `src/lib/scene/tourCaptions.ts` and its test (which caption shows at which camera distance or elapsed time, its anchor, one at a time, the reduced-motion lines, the phone placement); `copy.tourPullback.ts` and its test; `trackController.ts` and its test (the tour pull-back's ease only, if you change it). Do not edit `tourPlan.ts`, `tourVisibility.ts` (ticket 03's this wave), `SceneLabels.tsx`, `SceneHud.tsx`, `TourHud.tsx`, `opening.ts` (read its captions), `track.ts` or anything in the canvas.

- [ ] Tests first, seen failing: `tourCaptions.test.ts` (on both fixture days at both sizes: the Earth caption shows near the start of the pull-back and not at its end; the Moon's orbit caption around the ring's distance; the closest-NEO caption at the end; never two at once; under reduced motion all three still lines at the final frame; on the phone the placement is the bottom edge); a component test that each caption is read once in a polite live region and that the distance line names its heading; `copy.tourPullback.test.ts` if you add strings (calm, banned words, American spelling).
- [ ] Seen beside the prototype's `docs/research/2026-12-07-prototype-against-build/shots/full-proto-a-1280_01-t5.png` and `full-proto-a-1280_02-t15.png` (`prototype-scale` at `5b93cef`), as a visitor: the pull-back feels as slow and as large as prototype A's, and each word points at what it names. `master` at `7bc5a46` for the before: `full-master-open-1280_01-t5.png`, `full-master-open-1280_02-t15.png`. Phone: `full-proto-a-390_02-t15.png` and `full-master-390_02-t15.png` (`master`'s compressed phone overview is kept; A's true-proportion phone view with its outer NEO clipped is not copied). The check's lines: row 8 "holds" (12 s, quadratic ease, in code); moment 1 "holds in part" (the `_01-t5` frame is a small Earth at 0.75 lunar distances, not a dramatic frame); row 7 "wrong": in `_02-t15` A's pills overlap each other and the Earth label, not to copy. Prototype code (`git show prototype-scale:<path>`): `src/components/Scene/prototype-scale/VariantA.tsx`, `INTRO_DURATION_SEC` (line 35), the intro clock (line 403), the stretch labels (about lines 758 to 767).
- [ ] Runtime check, on both fixture days at 1280 by 800 and 390 by 844: frames at about 1, 4, 8 and 12 seconds into beat 2 (each caption beside its thing, none over Earth's disc, the distance line counting), the end still at all of Today's NEOs; a step during the pull-back moves on with no jump and the caption goes; a step back replays beat 2 from Earth. The pull-back measured at 12 seconds. Reduced motion once per size. The builder says what was not seen.
- [ ] Screen reader: each caption read once as it appears (how you checked).
- [ ] `./wf check` passes.

## Comments

- 2026-12-07: cut by a researcher for the chief of staff from the spec after the user's 21:18 answer. Not run in a browser. Beat 2's NEO names come from ticket 01's label exceptions, so this ticket does not touch the label layer or the visibility module; that is what lets it run beside ticket 03.
- 2026-12-08, builder gt02 (Opus), on branch `guided-tour-02`. Built:
  - `src/lib/scene/tourCaptions.ts` (pure): which caption shows by the camera's track position, not the clock (Earth until halfway to the Moon stop; the Moon's orbit from just before the Moon stop; the closest NEO from when it is in frame, held to the end; a quiet stretch between each), where it goes (desktop: right or left of Earth's disc, where the Moon's ring crosses Earth's height, diagonal from the closest NEO's marker; never over the disc or Earth's label; bottom edge on a phone, and as a fallback), the reduced-motion still lines, the distance line, the live region's text.
  - `TourCaptions.tsx`: reads the tour and the Scene store itself (`TourHud.tsx` mounts it with no props, and is not this ticket's file). A shown caption is `pointer-events-auto`, so the label layout's existing panel rule keeps the NEO name pills off it (the prototype's row 7 overlaps, not copied).
  - `trackController.ts`: `easeTourPullback`, prototype A's quadratic in and out, for the tour's pull-back only; every other move keeps the track's cubic.
  - `copy.tourPullback.ts`: two joining functions; no new words. The captions are `captionAt`'s and `closestTodayLine`'s, the heading is `READOUT_HEADING`.
- Removed: nothing left to remove. The tour's pull-back already passed 12 s as an explicit duration past the 6 s cap (ticket 01), and the readout that held the opening captions is already hidden during the tour.
- Decided without the user: the tour's pull-back eases as prototype A's (quadratic in and out), not `master`'s cubic. Over 12 s the cubic sits nearly still on Earth for about 3 s and then crosses the middle half again as fast; the quadratic leaves Earth at once. Closest pattern: the ticket's own instruction and prototype A.
- Decided without the user: captions follow the camera's place on the track, not the beat's clock, so a held panel, a resize or a replay show the caption for where the camera is; a replay from beat 3 shows none on its 0.8 s way back to Earth. Closest pattern: `captionAt`, which is also by track position.
- Decided without the user: while the picture is drawn compressed (a phone, from just after Earth), the distance line gives no number, as `TrackReadout` does not: a camera distance read off a picture that is not to scale would pose as real (Vision principle 3). So on the phone it counts only for the first second or so. The ticket asked for it "counting" at both sizes; this is the place where it does not.
- Decided without the user: (chief of staff) the phone's distance line does not count while the picture is compressed; accepted in fix round 1 on Vision principle 3.
- Decided without the user: under reduced motion the three still lines sit together on the bottom edge above Skip and Next at both sizes, not beside their things: at the final frame Earth and the Moon's ring are a few pixels across at the center and three captions there would pile up. Closest pattern: the phone rule.
- Built (fix round 1, replacing a "Decided without the user" line the chief of staff did not accept): once the visitor drags over the Scene during beat 2, the closest NEO's caption goes on the bottom edge, above Skip and Next, for the rest of that beat (the turned Scene moves the marker away from where the track's pose puts it). `TourCaptions` sees the drag as a pointer moved 6 px or more with a button down on the canvas. Earth's and the Moon's captions stay beside their things (a drag does not move them off).
- Left open: Earth's own label (`EarthPip`) shows during beat 2 under ticket 01's visibility rule, so Earth is named twice for its first seconds (label under the disc, caption beside it). `tourVisibility.ts` is ticket 03's this wave; for the chief of staff to route.
- 2026-12-08, fix round 1 (builder gt02, Opus), after the standards and spec reviews of 663d6a5:
  - The closest NEO's caption keeps out of every other NEO's name row (its marker's row, 14 px above and below, 250 px either side) and sits nearer its own marker than any other, trying diagonal places 10, 22 and 34 px from the marker. On the close-pass day it now sits up and left of (fixture close 1), clear of (fixture close 2)'s name; a unit test holds it on that day's geometry.
  - No caption covers Earth's disc at any size: the disc is tested as a circle, the Earth caption also tries the disc's shoulders, a caption with no place beside its thing slides along the bottom edge until clear of the disc, and with no clear place at all it is not drawn (the live region still reads it). Unit-tested at eleven window sizes from 640 by 360 to 1920 by 1080, both fixture days.
  - The phone's distance line is one row, heading and number side by side, and is not drawn while the picture is compressed (the Scene's "Distances compressed" label says so once).
  - A caption fading out is placed every frame too, so it stays with its thing as the camera moves on (the new in-page distance check found it 50 to 108 px adrift on slow desktop frames).
  - The runtime check was reworked: moments, the mid-flight step (both sizes, both days), the step back (both days) and a drag run on Playwright's driven clock; "no cut" bounds each 50 ms frame to a quarter of the move; the README says only what `check.mjs` asserts.
  - `data-placement` now says where a caption went (`beside`, `bottom-edge`, `hidden`), and the runtime check measures each desktop caption's distance to its thing in the page.
  - Removed as dead: `pullbackHasStarted`'s `started` argument, `moonWords`' fallbacks, `pullbackCaptionPlacementKind` (the phone's bottom stack is the component's), the `bottomEdgeBox` export.
- Decided without the user: on a window smaller than 800 by 600, where Earth's disc at the Earth stop leaves no place clear of it, the Earth caption waits until the pull-back has shrunk the disc (1.1 to 1.7 s into the beat; unit-tested at 2 s at most) rather than cover it. Closest pattern: the ticket's "a caption never covers Earth's disc".
- For the chief of staff to file (files in guided-tour 03's review, not touched here): `TourCaptions.tsx` repeats `readDrawnCompressed` and its 0.01 threshold (as `TrackReadout` and the tour's compressed label have them) and its own copy of the `NasaTag` chip.
