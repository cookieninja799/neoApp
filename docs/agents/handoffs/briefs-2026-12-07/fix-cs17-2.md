You are the Builder for ticket 17 (branch connected-system-17, worktree ../neoApp-connected-system-17). Fix round 2, then stop.

Read the findings in /home/cookieninja/projects/neoApp/docs/agents/handoffs/briefs-2026-12-06/: review-cs17-spec-findings.md, rereview-cs17-spec-findings.md and review-cs17-standards-findings.md.

Three things:
1. The Potentially hazardous rock at a NEO view must read as a rock: craters visible, not murky dark brown with a thin lit rim. The last desktop-close-hazardous.png still shows the murk, although your report said otherwise. Both sizes. Open each PNG yourself and report only what you see in it: say how many craters you can count.
2. Retake the ruler shots at the real Today stop (the camera 40 million km from Earth: check the readout in the shot says so), not at 12 s and 34 s of light travel. The pulse glow must be readable in them. Keep one mid-travel frame.
3. Rebase onto the local `master` branch (tickets 18 and 14 landed since; RulerLayer.tsx may conflict with 14: 14 owns the placement of the light-time labels, you own the pulse only). Keep 14's behavior. Then run `./wf check`.

Also correct the runtime-checks README where it claims craters or a wavefront that a shot does not show.

Tests first where a test applies. Commit on the branch; do not push, merge or land. Do not set the ticket Status or the spec row (the Coordinator records it). The coordinator starts the reviews: stop at your done line. One shell command per call.
