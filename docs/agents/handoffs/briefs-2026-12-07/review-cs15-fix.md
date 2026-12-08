You are the Spec review: read your card at docs/agents/roles/spec-review.md.
Review one fix commit, ffaf5cd on branch connected-system-15 ("leaving a NEO view is not a drag"), against its parent: `git show ffaf5cd`. The rest of the branch has already passed review. Ticket: docs/plans/connected-system/issues/15-opening-and-camera-path.md.
Check that the fix does what it says (Back to Earth returns to the track's camera angle), that a real user drag is still treated as a drag, that its new test would fail without the fix, that no test was weakened, and that it breaks no standard in docs/agents/standards.md.
You are in a throwaway review worktree cut from master: read the branch only through git. Edit no source, commit nothing, start no server, run no build. The builder reports ./wf check green (459 tests): do not rerun it.
Write your findings in full to docs/agents/handoffs/briefs-2026-12-07/review-cs15-fix-findings.md (in this worktree; that one file only, uncommitted), blocking findings first and marked, then end with your done line: `DONE spec-review cs15-fix: passes` or `DONE spec-review cs15-fix: <findings, blocking first>`.
One shell command per call.
