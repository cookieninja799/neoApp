You are the Spec review: read your card at docs/agents/roles/spec-review.md.
Review the fix commit 9a688bc on branch connected-system-02 (after a34c987, from master 69f3dcd). Ticket: docs/plans/connected-system/issues/02-track-module.md.
Use the Spec axis of .agents/skills/code-review/SKILL.md, over `git diff a34c987..9a688bc` (and `git show connected-system-02:src/lib/scene/track.ts` for the whole file). You are in a fresh worktree of master: check nothing out, edit nothing, start no server. The builder's working copy is at ~/projects/neoApp-connected-system-02 if a file must be read in place. The Coordinator ran ./wf check on 9a688bc: green, 102 tests.
The fix round answered this earlier review (Claude Sonnet) of a34c987. Check each item was fixed, in the code and in a test that can fail:
1 (blocking) A NEO view's near plane was nearer than the NEO (near = max(standOff*0.25, far/1e5, 1e-9)), so the NEO was clipped. Now: is near below the stand-off for every NEO in the far-day and close-pass inputs, is the choice of what a NEO view gives up (Earth beyond far, or a log-depth path) stated in a comment and exported as a named constant or flag, and does a test assert near < standOffDistance?
2 NEO-view test measures the camera-to-NEO distance (4 radii) and the look direction toward Earth.
3 Continuity across stop boundaries on both fixtures and both viewports, comparing near and far; a stop-pose check that can fail.
4 Earth share measured by a projection written in the test, with a commented tolerance.
5 A pull-back duration assertion that can fail.
6 Tests for todayStopMode "nearest-neo" and for a one-NEO far day.
7 The near/far factors, the 16/9 aspect fallback and the FOV clamp bounds are named constants.
Then say whether the fix commit broke anything the first review passed (the 1e5 on-track depth bound, the stops, reduced motion, the first-visit landing), and whether any test was weakened. Be sceptical: the builder's tests were circular the first time.
One shell command per call: a hook may refuse chained commands. End with your done line: passes, or the findings, blocking ones first.
