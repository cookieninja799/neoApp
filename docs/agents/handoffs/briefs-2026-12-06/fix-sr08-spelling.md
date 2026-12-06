Correction to your fix-round brief for ticket 08, from the user (2026-12-06): product text uses American spelling. So "kilometers", "center", "neighborhood" and the like in every explanation in src/lib/terms.ts, not the British forms the earlier brief told you to keep. Identifiers and NASA's own quoted words stay as they are.
In the ticket's Comments, write the line as `Decided by the user (2026-12-06): product text uses American spelling.` instead of the `Decided without the user:` line the earlier brief asked for.
Add a test case that fails on the British forms you had ("kilometres", "centre", "neighbourhood").
Everything else in the fix-round brief stands. Fold this into the same commit if you have not committed yet, otherwise one more commit.
