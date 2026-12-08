# The app opens as a guided tour (the user, 2026-12-07)

## What the user said

On 2026-12-07 at about 20:57 EST, in the sixteenth chief-of-staff session, after the prototype audit ([prototype-audit-2026-12-07](prototype-audit-2026-12-07.md)) had been relayed, the user wrote (dictated, as written):

> When the app loads, it should function almost like a guided tour of the Neos and shows you teaches you what a Neo is, teaches you about the expansiveness of how far they are and like teaching them that they're not anything to be worried about, and people think that we're destined to be hit by an asteroid any minute now, but like trying to alleviate some of that, and that's part of what the design thing said, like where nothing's never dangerous or whatever, but it should be more like a guided tour, and that incorporates basically all of our things in our prototype and all of our design and stuff, and then at the end of the tour, you could go back, start over the tour, or you can use our controls or our control panel thing that we have, bar or whatever, or you can just click different Neos that you want to revisit and different points of the roller that you want to come at, and scroll in, scroll out, you know, all the stuff we already have. But it initially is a guided tour. Does that make sense?

## The same message: three earlier decisions reversed

Asked whether the prototype as the reference means yes to reversing three decided tickets, the user: "yes to all three reversals". As asked, the three were:

1. Ticket 06: the camera stays still during the light run, with arrival times always on.
2. Ticket 07: Earth in frame at the rock (a NEO view).
3. Ticket 15: a 12-second pull-back with a replay.

These answer two of the three "Open question (user)" lines in `docs/research/2026-12-07-prototype-against-build/findings.md` (Earth in frame; arrival times and the still camera). The third (the wheel at a NEO view) was not asked again.

## Readings, the chief of staff's, not confirmed by the user

- The tour is the order the prototype's three moments are met in: the pull-back from Earth, light crossing the rings, standing beside a rock. Each teaches one thing the user names: what a NEO is, how far they are, that they are not a thing to fear.
- "the design thing ... nothing's never dangerous": probably the Vision's principle on not alarming the visitor. Not checked against `docs/VISION.md` in that session.
- After the tour: start over, the controls ("control panel thing ... bar": read as the captioned variant's one dim line from the HUD verdict, [hud-at-the-right-moment-2026-12-07](hud-at-the-right-moment-2026-12-07.md)), clicking NEOs, "points of the roller" (read as the ruler's rings or the track's stops), and the wheel. So free exploration is what `master` already has, reached at the tour's end.
- It fits the HUD verdict: during the tour, information shows at the moment it is about; the controls come after.

## Open when this was written

- Whether a visitor can skip or leave the tour midway, and what a returning visitor gets. Not asked.
- How the tour advances (by itself, by a tap, by scroll). Not asked.
- On a phone, how a hidden label shows: asked twice in the session, not answered.

## The user's answers, 2026-12-07 21:06 EST (seventeenth session)

The three questions above, and a fourth (the Vision says a visitor "sees in ten seconds what is passing Earth today"; should the first beat show the day's NEOs inside that, or does the line change), were put to the user at about 21:01 EST. The user, whole:

> they can skip yeah everytime you you refersh the app it restarts but obvs the neos are different for different days scroll should progress the tour phone i leave to you for judgement call and the first beat should be like what are neos then the description and below names the daily neos then the tour contiunes

This overtakes the first three lines of "Open when this was written".

- Skip: yes. A refresh starts the tour again; the day's NEOs make it differ by day. Reading: nothing is remembered between visits.
- Advance: scroll.
- First beat: what NEOs are, the description, and below it the names of the day's NEOs. Reading: this is how the tour meets the Vision's ten seconds; the user did not say the Vision line changes.
- Phone labels: "i leave to you for judgement call". Decided by the chief of staff at 21:06 EST: during the tour the label of the object a beat is about shows by itself; in free exploration a tap on an object shows its label and a tap elsewhere hides it.
- Not asked: how scroll advancing the tour sits with the wheel zooming in free exploration; the wheel at a NEO view.

At about 21:08 EST the user asked "hmm what would be better here then if not scroll to progress?". The chief of staff recommended keeping scroll, as steps and not as a scrub: one scroll or swipe moves to the next beat, which then plays at its own pace; a "Next" cue, the arrow keys and space do the same; Skip is always visible; the tour owns scroll until it ends or is skipped, then scroll zooms. The user, at about 21:10 EST: "ok recs are good then". This overtakes the first half of the "Not asked" line above. Ruled out with it: scroll that scrubs the animation, a Next button alone, a tour that plays with no input.

## The spec's open questions, decided 2026-12-07 21:18 EST

The spec (`docs/plans/guided-tour/spec.md`, first on `master` at `3d288f8`) left three questions for the user, each with an assumption, and named four places the tour goes against the Vision. The chief of staff relayed them at about 21:15 EST with two recommendations on the Vision's ten seconds: "putting sizes in beat 1 and having the tour take its first step by itself after a few seconds of no input". The user, whole: "assumptions are fine, go with your recs".

- The wheel at a NEO view after the tour pulls back and returns around the same rock and never leaves the view. This overtakes the rest of the "Not asked" line above.
- On a day when every NEO is beyond 100 lunar distances, the light beat uses the compressed view, labeled; true proportion on a close-pass day.
- Arrival times show on every NEO during the light beat and whenever the light run plays or is paused, and otherwise hide with the name until hover or focus.
- Beat 1 shows each NEO's size, and the tour takes its first step by itself after a few seconds with no input. The number of seconds was not put to the user.
- Not put to the user as questions, only reported: the "nothing to fear" lesson held to true numbers with no prediction words, and beat 1 kept to one short description with links out.

## What it changed

- The next spec is the tour, not a list of separate gap tickets: the audit's rows and the HUD tickets become parts of it.
- Connected-system 17's pulse (review finding B1, `docs/agents/handoffs/briefs-2026-12-07/review-cs17-spec-findings.md`) belongs to the tour's light moment with a still camera.

## Earth wins over a sunlit rock, 2026-12-07 23:11 EST (eighteenth session)

- On 2026-12-07 at about 21:22 EST the seventeenth chief of staff, without the user, had ordered connected-system 17's NEO-view camera onto each rock's sun-facing side (`docs/agents/handoffs/briefs-2026-12-07/fix-cs17-7.md`), and then dropped ticket 07's "Earth under 65 degrees off axis" bound from `neoView.test.ts` (`fix-cs17-8.md`), reading the user's "yes to all three reversals" as cover. Built at `connected-system-17@f7b63f3`.
- The second spec review at `f7b63f3` (`review-cs17-spec-r2-findings.md`, finding B2) said both calls were the user's: 7 of 8 fixture rocks seen from one direction, Earth up to 133 degrees off the look axis, guided-tour 05 probably unable to get Earth and the Moon in frame for some rocks, and the reversal's yes asked for Earth in frame, not for Earth free to move away. Both calls are superseded by the next line.
- Put to the user as "when a sunlit rock and Earth in the sky can't both be had at a rock view, which wins?", with the recommendation that Earth wins, the camera change and the dropped test come back out of 17, and guided-tour 05 places the rock camera once with Earth and the lighting both in view. The user, 2026-12-07 23:11 EST: "earth wins, go with your rec."
- What it changed: `fix-cs17-9.md` takes the camera and the test back to `master`'s; some rocks stay partly backlit until guided-tour 05 lands.
- Lesson for a chief of staff: "easy to change later" did not make where the camera sits a staffing call. A visitor notices it and a later ticket builds on it, so it passed the product-question test.
