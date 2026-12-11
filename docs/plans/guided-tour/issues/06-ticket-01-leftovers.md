# 06: Ticket 01's small leftovers: silent beats, a flight Next cannot land, nits and cut-off labels

Parent spec: [../spec.md](../spec.md) ("Accessibility floor", "Phone"; `docs/VISION.md` principle 3, numbers are true or labeled). Filed from the items the fourth reviews of ticket 01 list as Left (`docs/agents/handoffs/briefs-2026-12-08/review-gt01-spec-4-findings.md` section 1, and `review-gt01-standards-4-findings.md` section 1; read them and ticket 01's last Comments for the detail, it is not retyped here). Ticket 01 landed on `master` as `b8743ff` with these open, all left on purpose by the takeover brief. Nothing here is a blocking finding.

## What to build

The audience is the next agent who builds a tour beat, and a visitor who uses a keyboard, a screen reader or a phone. Most items belong to a ticket that touches the same file; this ticket exists so that none is lost, and the user may split it or fold each item into that ticket.

1. **Beats 2, 3 and 5 say nothing in the live region.** Beat 1's text is read once. Ticket 02 already puts beat 2's captions in the polite live region (its own words, "each read once"), and ticket 04's beat 3 caption is to join that layer, so those two may be covered when 02 and 04 land; beat 5 (the return to all of Today's NEOs and the end) is in no ticket. Check after 02 and 04, then decide what beat 5 says.
2. **Next and Skip cannot land cleanly during beat 4's 1.4 s flight into the NEO view** (spec review non-blocking 2 of round 2, ticket 01's fix round 2 Comment). The fix is in `NeoViewLayer.tsx`, outside ticket 01's files. Ticket 05 owns that file's pose and ticket connected-system 20 its pointer and wheel effect: raise it in 05, or build it there.
3. **Two nits** (standards 3 non-blocking 9): the scroll `div` in beat 1's list has an `aria-label` without a `role`; `tourVisibility.test.ts` asserts beat 3's `showArrivalLabels` in a way that does not say why. Both in ticket 01's files.
4. **Words that are `master`'s, not the tour's.** "1/29th as wide as the full Moon" and "Distances compressed DRAWN" read oddly in the tour. Ticket 05 (the caption beside the rock) and ticket 03 (the compressed label) rewrite the places they show; check there first.
5. **Two layouts the runtime check saw and left.** The close fixture is drawn compressed at 1280 by 800; and on the far phone shots the thin Moon's-orbit line and the label "Moon · 1 LD" are cut at the right edge. Ticket 04 (the compressed view's labels) is the likely owner; see ticket 01's `runtime-checks/2026-12-07-ticket-01/shots/`.

Not in this ticket: the Potentially hazardous note stays at three sentences, ruled standing in `fix-gt01-2.md` and the takeover brief.

**Blocked by:** None. (Best taken after tickets 02 to 05, which may cover items 1, 2, 4 and 5 on the way.)

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Items 1, 2 and 5 need a browser.

**Removes:** Nothing.

**Size:** S.

**Status:** needs-triage

Files you own (if it is built): the files named per item above, only after the ticket that also owns them has landed. Do not edit a file another open ticket owns ([../split.md](../split.md)).

- [ ] Item 1: beat 5 and, if 02 and 04 did not cover them, beats 2 and 3 are read once in the polite live region (how you checked).
- [ ] Item 2: Next and Skip during beat 4's flight land the view without a jump, or the item is closed as folded into 05.
- [ ] Items 3 and 4: the nits fixed; the two phrases read plainly or are shown to be gone.
- [ ] Item 5: no label of the Moon's orbit is cut at a phone's edge on the far day; the close day's compressed layout at 1280 by 800 is judged by the user.
- [ ] `./wf check` passes.

## Comments

- 2026-12-11 (triage, for the chief of staff): Missing: it is five unrelated items (beat 5 live region, Next and Skip during beat 4's flight, two nits, two stray phrases, cut Moon-orbit labels), none rechecked against `master` after 02 to 05 landed; item 6 (duplicate `readDrawnCompressed`, still in `TourCaptions.tsx:42` and `TourHud.tsx:271`, and `NasaTag` in `TrackReadout.tsx:36` and `TourCaptions.tsx:51`) is the same as ticket 16 item 3. Split per item when one is picked up; not parity work.

- 2026-12-08 (filed by an agent for the chief of staff, after guided-tour 01 landed): from the two fourth reviews' Left rows, checked against `master` at `b8743ff` only by grepping the guided-tour and connected-system tickets: no ticket names items 1 (beat 5), 2, 3 or 5; tickets 02 (captions in the live region), 03 and 05 (the compressed label, the caption words) touch items 1, 4 and 5 in part. Nothing was run.
- 2026-12-08 (added by an agent for the twenty-seventh chief-of-staff session, from handoff e to-do 4, 02's standards review): item 6, duplicated code left because 03 owned the files: `readDrawnCompressed` and its threshold are copied between `TourCaptions.tsx` and `TourHud.tsx` (the only definition grep finds now is in `TourHud.tsx:251`, so check whether it was already folded), and `NasaTag` copies the badge in `TrackReadout.tsx`. Fold each into one, after 03 lands. Not run.
- Status is `needs-triage`: filed by an agent, not yet read by the user.
