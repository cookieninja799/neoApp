You are the Standards review: read your card at docs/agents/roles/standards-review.md.

This is the **second standards review** of branch guided-tour-01, at commit 0544b2e (code fixes at 205645b, then the runtime evidence), against master (`git merge-base master guided-tour-01` is its base). The first review failed it at 9a3c93d with 5 blocking findings: docs/agents/handoffs/briefs-2026-12-08/review-gt01-standards-findings.md (on master). The builder's orders for the fix round: docs/agents/handoffs/briefs-2026-12-08/fix-gt01-1.md.

Ticket: docs/plans/guided-tour/issues/01-tour-frame-and-beat-1.md (read the branch's copy with `git show guided-tour-01:<path>`). Use the Standards axis of .agents/skills/code-review/SKILL.md, and read docs/agents/standards.md.

You are in a throwaway review worktree cut from master: read the branch only through git (`git diff master...guided-tour-01`, `git show guided-tour-01:<path>`; the fix round alone is `git diff 9a3c93d guided-tour-01`). Edit no source, commit nothing, start no server, run no build. The builder reports ./wf check green on plans, agents, typecheck, lint and test (49 test files, 539 tests) and `npx next build --webpack` passing: quote it, do not rerun it.

Do:

1. Go through your first review's findings one by one, blocking and non-blocking: fixed, not fixed, or fixed in a way that breaks something else. A table at the end.
2. Read the fix round's diff as new code: 13 files edited in one pass. Look for what a hurried fix leaves (a duplicated helper, dead code, a test written to pass, a constant tuned with no test, a listener not removed). The builder names `stopImmediatePropagation` on a mount-once window listener, wheel absorption behind open panels, a `tourVisibility` module shared by `EarthPip` and the ruler ring labels, and timer ticks that do not re-render: read each.
3. Check:
   - files edited outside the ticket's "Files you own" (the builder was told to stop with `NEEDS` if a fix needed `NeoViewLayer.tsx` or `EarthPip.tsx`);
   - any test in the diff loosened or removed, and whether each of the 8 new tests would fail without its code;
   - every string a visitor reads, read as a visitor (a kid or a layman);
   - keyboard, reduced motion and the no-WebGL path, as far as code and tests show them;
   - the runtime-check script docs/plans/guided-tour/runtime-checks/2026-12-07-ticket-01/check.mjs: that it writes only inside its own folder and that each of its 34 checks checks something;
   - the merge-danger section of the builder's report against docs/agents/merge-danger.md. The builder's report says: no one-way door; blast radius every visitor. Name the blast radius yourself from the diff.

Write your findings in full to docs/agents/handoffs/briefs-2026-12-08/review-gt01-standards-2-findings.md (in this worktree; that one file only, uncommitted), blocking findings first and marked, then end with your done line: `DONE standards-review gt01-standards-2: passes` or `DONE standards-review gt01-standards-2: <findings, blocking first>`.
One shell command per call. Use `git --no-pager`.
