You are the Standards review: read your card at docs/agents/roles/standards-review.md.

This is the **third standards review** of branch guided-tour-01, at commit e47b390 (code at 8f608b4, 68509d0, d2d8631; the runtime evidence at e47b390), against master (`git merge-base master guided-tour-01` is its base). Earlier findings, all on master in docs/agents/handoffs/briefs-2026-12-08/: review-gt01-standards-findings.md and review-gt01-spec-findings.md (first round, 9a3c93d), review-gt01-standards-2-findings.md and review-gt01-spec-2-findings.md (second round, 0544b2e). The builder's orders for the fix round are in fix-gt01-2.md beside them; the fix round alone is `git diff 0544b2e guided-tour-01`.

This is the third round. Rounds 1 and 2 each had a ticked Runtime check box for checks that were not made, and README lines the shots did not show. Say plainly whether that is fixed. If it is not, the ticket moves to another builder.

Ticket: docs/plans/guided-tour/issues/01-tour-frame-and-beat-1.md (read the branch's copy with `git show guided-tour-01:<path>`). Use the Standards axis of .agents/skills/code-review/SKILL.md, and read docs/agents/standards.md.

You are in a throwaway review worktree cut from master: read the branch only through git (`git diff master...guided-tour-01`, `git show guided-tour-01:<path>`). Edit no source, commit nothing, start no server, run no build. The builder reports, as it words it: "./wf check:plans (Plans OK), agents, npx tsc --noEmit -p ., npm run lint, npm test (50 test files / 559 tests passing ...), and npx next build --webpack all pass"; and the runtime check "43/44 passed, 27 settled PNGs inspected". Quote it, do not rerun it.

Do:

1. Go through your two earlier standards reviews' findings one by one, blocking and non-blocking (and the spec ones where they overlap): fixed, not fixed, or fixed in a way that breaks something else. A table at the end.
2. Go through fix-gt01-2.md order by order: met or not.
3. Read the fix round's diff as new code. Look for what a hurried fix leaves (a duplicated helper, dead code, a test written to pass, a constant tuned with no test, a listener not removed). Read the `stopImmediatePropagation` on the mount-once window listener, wheel absorption behind open panels, the `tourVisibility` module shared by `EarthPip` and the ruler ring labels, and timer ticks that do not re-render.
4. Check:
   - files edited outside the ticket's "Files you own" (the builder says none; check the diff);
   - any test in the diff loosened or removed, and whether each new test would fail without its code (the builder names real `<TourControls>` onClick tests and `applyTourTransition` Skip tests in TourHud.test.tsx);
   - every string a visitor reads, read as a visitor (a kid or a layman);
   - keyboard, reduced motion and the no-WebGL path, as far as code and tests show them;
   - the runtime-check script docs/plans/guided-tour/runtime-checks/2026-12-07-ticket-01/check.mjs: that it writes only inside its own folder and that each check checks something and would fail if the behaviour broke; open the PNGs in shots/ and check each README line against the shot it names; what the one failing check (43/44, output.txt L28) means;
   - the merge-danger section of the builder's report against docs/agents/merge-danger.md. The builder's report says: blast radius every visitor; only owned files touched. Name the blast radius yourself from the diff.

Write your findings in full to docs/agents/handoffs/briefs-2026-12-08/review-gt01-standards-3-findings.md (in this worktree; that one file only, uncommitted), blocking findings first and marked, then end with your done line: `DONE standards-review gt01-standards-3: passes` or `DONE standards-review gt01-standards-3: <findings, blocking first>`.
One shell command per call. Use `git --no-pager`.
