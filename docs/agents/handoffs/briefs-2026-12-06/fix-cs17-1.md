You are the Builder for ticket 17 (branch connected-system-17, worktree ../neoApp-connected-system-17). One fix round, then stop.

Read both review findings in full: /home/cookieninja/projects/neoApp/docs/agents/handoffs/briefs-2026-12-06/review-cs17-spec-findings.md and review-cs17-standards-findings.md.

Blocking, fix these:
1. Spec: the hazardous rock renders as a near-black silhouette at the NEO view (desktop-close-hazardous.png, phone-close-hazardous.png): no craters, ridges or warm colour show. Make the hazardous rock read as a lit, cratered rock at the NEO view on both sizes. Retake the shots.
2. Spec: no ruler shot shows the pulse glow at the Today stop or mid-travel. Make the glow visible and retake the ruler shots so at least the Today stop and one mid-travel frame show it. Look at your own shots before reporting.
3. Standards: the "leaves no crack" test in rockGeometry.test.ts is empty and its comment was deleted. Assert that coincident vertices (UV seam, poles) land at the same displaced position, or delete the test with a reason.

Also, cheap and in scope: add the missing README.md in the ticket-17 runtime-checks folder (what was checked, sizes, what was not seen: GPU, touch device, live data), fix the stale "thin pulse" comment in RulerLayer.tsx, make the crater-bowl test fail with craters off, and list the overview emissive-floor change under "Decided without the user". Do not set the ticket Status or spec.md row (the Coordinator records it). Leave the other non-blocking notes alone.

Tests first where a test applies. ./wf check must pass. Commit on the branch. End with your done line.
