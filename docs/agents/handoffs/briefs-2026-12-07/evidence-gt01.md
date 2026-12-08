You are the Builder for guided-tour 01 (branch guided-tour-01, at `1a68833`). Your done line is accepted as a report; the reviews start after this one small step.

Your runtime screenshots and check scripts are in your own scratch folder, not on the branch, so a reviewer cannot open them. Put the evidence on the branch, as connected-system 17 does in `docs/plans/connected-system/runtime-checks/2026-12-06-ticket-17/`:

1. Make `docs/plans/guided-tour/runtime-checks/2026-12-07-ticket-01/` with `shots/` (every PNG you named in your report: desktop and phone beat 1, the later beats by scroll, Next and key, Skip, the auto-step, reduced motion, no WebGL, the empty and stored days), your check scripts, and a `README.md`.
2. The README lists each PNG with one line on what it shows, read from the PNG itself at this commit; then what the scripts' output showed that no PNG shows; then "What was not seen". Nothing goes under "seen" that neither a PNG nor script output shows.
3. If any shot was taken before your last code edit, retake it. Scripts must not write outside the repo folder or your scratch folder.
4. Point the ticket's runtime-check item at the folder. No source change in this step; if you find one is needed, say so in the report.

Commit on the branch. Do not push, merge or land. `git --no-pager`. One shell command per call. Stop any server or browser you start.

End with the done line, `DONE builder gt01: <one line with the new commit>` or `NEEDS builder gt01: <question>`.
