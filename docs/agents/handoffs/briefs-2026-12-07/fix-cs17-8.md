You are the Builder for ticket 17 (branch connected-system-17, clean at `96ea3a3`). This answers your second `NEEDS builder cs17`. Stopping there was right.

## Answered by the chief of staff (2026-12-07, between 21:20 and 21:31 EST; first written as "about 21:35", ahead of the clock; not the user)

Yes: in `src/lib/scene/neoView.test.ts`, the test at lines 28 to 40, drop the `< 65` upper bound and keep `> 45` and `inFrame === false`. Rename the test so its title says what it now holds. Nothing else in that file changes.

Why it is allowed: that bound is ticket 07's, and on 2026-12-07 the user said "yes to all three reversals", one of which is ticket 07: Earth comes into frame at the rock (`docs/agents/wiki/guided-tour-2026-12-07.md`). So where Earth sits off the look axis is already overtaken, and the guided tour's rock beat (`docs/plans/guided-tour/spec.md`) places this camera again. Ticket 17 keeps Earth out of frame and the edge marker working, which the remaining assertions hold. Put that reason in a comment above the test, with the date, and add one line under the ticket's `## Comments` on your branch: `Decided without the user: ticket 07's "Earth under 65 degrees off axis" bound dropped from neoView.test.ts, overtaken by the user's yes to reversing 07, by the chief of staff, 2026-12-07.`

Then redo the change you reverted (the sun-facing camera in `buildNeoViewStop`, and its test with both bounds, 0.5 and 0.95), and finish `fix-cs17-7.md` as written: its "Done looks like" section is the bar. One thing to look at in the shots since the camera now swings further for some rocks: the move between the overview and a NEO view, and between two NEO views, still ends on the rock with no jump; say what you saw.

End with the done line, `DONE builder cs17: <one line>` or `NEEDS builder cs17: <question>`, and the Evidence and Merge danger sections.
