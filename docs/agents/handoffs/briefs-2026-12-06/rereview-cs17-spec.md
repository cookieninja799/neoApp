Re-review as the Spec review of ticket 17, same worktree and rules as before (read the branch only through git; edit no source; commit nothing). The builder's fix round is commit 7ecf302 on connected-system-17 (`git diff 10333a1..connected-system-17`); ./wf check passed (404 tests): quote it, do not rerun.

Check your two blocking findings only, by opening the retaken PNGs by path in /home/cookieninja/projects/neoApp-connected-system-17/docs/plans/connected-system/runtime-checks/2026-12-06-ticket-17/ (desktop and phone hazardous NEO-view shots; the ruler shots at the Today stop and mid-travel, desktop and phone):
1. Does the hazardous rock now read as a lit rock with visible craters or ridges at the NEO view on both sizes, or is it still dark and murky? Judge against the ticket's wording; say plainly if the rock is acceptable, a weak pass, or a fail.
2. Is the pulse glow visible at the Today stop and mid-travel on both sizes?
Also confirm the empty "leaves no crack" test was fixed, and the README exists.

Write findings to docs/agents/handoffs/briefs-2026-12-06/rereview-cs17-spec-findings.md in your worktree (that one file, uncommitted), then end with exactly one done line: `DONE spec-review cs17-spec: passes` or `DONE spec-review cs17-spec: <blocking findings>`.
