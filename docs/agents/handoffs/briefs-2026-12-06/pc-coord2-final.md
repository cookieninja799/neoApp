# pc-coord2 wrap-up, 2026-12-06 night

Landed: 18 (78def95, earlier), 14 (1763ce8, recorded 50dfd6d). Ticket 14 had one fix round (Moon-stop ring caption overlap).

Not landed: 17 (`connected-system-17`, worktree `../neoApp-connected-system-17`, builder pane wK:p2M, Neon).
- Branch tip 7ecf302 (build 10333a1 + fix round 1). `./wf check` green (404 tests). Baseline seen: 3 test files fail on master (7 tests); script `baseline17.sh` copies pulseProfile, rockGeometry and sceneLights tests.
- Standards review: 1 blocking ("leaves no crack" test empty), fixed in 7ecf302.
- Spec re-review (rereview-cs17-spec-findings.md): 1 blocking left. The pulse glow is not visible in the ruler shots it opened, and the "Today stop" shots are at 12 s and 34 s of light travel, not Today (40 million km). Retake the ruler shots at the real Today stop and make the glow readable. Not blocking: README claims craters and a visible wavefront that the shots do not show; no before and after pairs.
- Hazardous rock: weak pass. Warm brown, lit rim, no longer black, but murky with no readable craters; fill went from about 0.22 to 0.65. That is the user's call.
- Next: a second fix round to the Neon builder (clear its input with ctrl+u, then `./wf dispatch --resume cs17 builder <brief> --model gemini-4-neon-medium`), re-look at the shots, then `./wf land connected-system-17` and record as in 50dfd6d. Reviewers still open: wK:p2S (cs17-spec), wK:p2T (cs17-std), worktrees `../neoApp-cs17-review-{spec,std}`.

Open cleanup: cs14 panes and worktree (wK:p2J, wK:p2Q, wK:p2R, `../neoApp-connected-system-14`, `../neoApp-cs14-review-*`), cs18 (wK:p2H and its worktree), and the cs14 branch. Tracked ticket-14 leftovers: the close-pass NEO is not named or counted at Today; ticket 06's ring captions overlap on the real day's opening frame; phone Today shows no labels (panels cover the scene, 16 and 18).

Wait trick that worked: pane status flickers, so a polling script that greps `herdr pane read` for the done line costs one turn per wait.
