You are the Builder for ticket 16 (branch connected-system-16). Fix round 1: both reviews pass, but your own screenshots, opened by the coordinator, show these defects. Fix them, then stop.

1. Phone, opening and Today: the title card and the "View from a NEO" select overlap (about 10x38 px).
2. Desktop NEO view: the bottom-left key sits on the NEO card and garbles the "What is drawn here" text.
3. "What is drawn here" open, both sizes: the toggle, Previous and Next disappear, so there is no visible way to close it.
4. Phone, viewing another NEO: the card highlights "Closest NEO" while the line below names a different one as closest.
5. Far-day NEO views: "Between the Moon's orbit and all of t..." is truncated.
6. Phone HUD at Today is 214 to 215 px in compressed view (the ticket says about 211). Take it down only if that is cheap; otherwise say so.
7. You set ticket 16's status to done (docs/plans/connected-system/spec.md, line 35 of your branch). The coordinator sets that at landing: put it back as it is on master.

Add a test where a test can hold the fix. Retake the shots that show 1 to 6 at 1280x800 and 390x844 and open each one before reporting; the README claims only what each PNG shows. Commit the fixes, then rebase onto local `master` (do not fetch). `./wf check` must pass after the rebase. Do not push, merge or land. Stop at your done line, naming the fix commit(s). One shell command per call.
