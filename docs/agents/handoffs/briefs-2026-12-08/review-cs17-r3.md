You are the Spec review: read your card at docs/agents/roles/spec-review.md.
Review branch connected-system-17 at commit 0024551 against master (`git merge-base master connected-system-17` is its base). Ticket: docs/plans/connected-system/issues/17-rocks-light-and-pulse.md (read the branch's copy with `git show connected-system-17:<path>`).
Use both axes of .agents/skills/code-review/SKILL.md, and read docs/VISION.md and docs/agents/standards.md.
You are in a throwaway review worktree cut from master: read the branch only through git. Edit no source, commit nothing, start no server, run no build. The builder reports ./wf check green (44 test files, 502 tests) at 0024551: quote it, do not rerun it.

This is the third review. The second, at f7b63f3, is on master: docs/agents/handoffs/briefs-2026-12-07/review-cs17-spec-r2-findings.md (3 blocking) and review-cs17-standards-r2-findings.md (1 blocking). Since then the builder ran one round (`git --no-pager log f7b63f3..connected-system-17`), briefed by docs/agents/handoffs/briefs-2026-12-07/fix-cs17-9.md and docs/agents/handoffs/briefs-2026-12-08/answer-cs17-10.md (both on master). Say for each finding of the second reviews whether it is fixed at 0024551, by your own reading, and check each numbered order of those two briefs.

What the user decided (2026-12-07): "earth wins, go with your rec." The NEO-view camera is master's again and guided-tour 05 places it. So:
- `git --no-pager diff master connected-system-17 -- src/lib/scene/track.ts src/lib/scene/track.test.ts src/lib/scene/neoView.test.ts` must be empty. Run it.
- Hazardous rocks backlit from master's camera are accepted until guided-tour 05: not a finding. A README that hides it would be.

One call was the chief of staff's, not the user's: with no hazardous fixture lit from master's camera, the hazardous-shot bar (fix-cs17-5.md: 3 craters wholly inside the outline with a visible rim, no spikes or tears, a lit and a dark side) is judged on four shots kept from f7b63f3 in `shots/f7b63f3-sun-side-camera/`, a camera not shipped. Judge it as a decision: check the mesh and lights at 0024551 are those the four shots were taken with (`git --no-pager diff f7b63f3 connected-system-17 -- src/components/Scene src/lib/scene`), and say whether it should have gone to the user.

Open every PNG the README names (docs/plans/connected-system/runtime-checks/2026-12-06-ticket-17/, write each out with `git show connected-system-17:<path> > <file>`), the before-and-after pairs in `shots/before-master/` beside their branch shots, and check each README line against its shot. Look at what the round changed in code (the cached geodesic mesh, `ROCK_VIEW_REACH_CLAMP`, `rockFaceCount`, `rc.mjs`): a test loosened, dead code, a cache that can serve one rock's mesh to another.

Do not judge the rock's look against the prototype: the user will, by eye. Do say in one paragraph what a visitor sees in the shipped hazardous shots.

Write your findings in full to docs/agents/handoffs/briefs-2026-12-08/review-cs17-r3-findings.md (in this worktree; that one file only, uncommitted; make the folder if it is missing), blocking findings first and marked, then end with your done line: `DONE spec-review cs17-r3: passes` or `DONE spec-review cs17-r3: <findings, blocking first>`.
One shell command per call. Use `git --no-pager`.
