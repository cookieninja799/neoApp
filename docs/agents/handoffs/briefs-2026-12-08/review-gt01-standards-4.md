You are the Standards review: read your card at docs/agents/roles/standards-review.md.

This is the **fourth standards review** of branch guided-tour-01, at commit 0197512 (code at 0eee961, 4673431, dc68d04, 96e356c; the runtime evidence at 0197512), against master (`git merge-base master guided-tour-01` is its base). After three failed rounds by one builder, the ticket moved to another builder on 2026-12-08: the takeover alone is `git diff e47b390 guided-tour-01`, and its orders are takeover-gt01-opus.md. Earlier findings, all on master in docs/agents/handoffs/briefs-2026-12-08/: review-gt01-standards-findings.md and review-gt01-spec-findings.md (first round, 9a3c93d), review-gt01-standards-2-findings.md and review-gt01-spec-2-findings.md (second round, 0544b2e), review-gt01-standards-3-findings.md and review-gt01-spec-3-findings.md (third round, e47b390).

Rounds 1, 2 and 3 each had a ticked Runtime check box for checks that were not made, and README lines the shots did not show. The new builder says it rewrote the runtime check from nothing and broke each check once on purpose. Say plainly whether the evidence now holds. Do not take the builder's word for it, and do not fail it for the earlier builder's record either: judge what is on the branch.

Ticket: docs/plans/guided-tour/issues/01-tour-frame-and-beat-1.md (read the branch's copy with `git show guided-tour-01:<path>`). Use the Standards axis of .agents/skills/code-review/SKILL.md, and read docs/agents/standards.md.

You are in a throwaway review worktree cut from master: read the branch only through git (`git diff master...guided-tour-01`, `git show guided-tour-01:<path>`). Edit no source, commit nothing, start no server, run no build. The builder reports, as it words it: "Tests: 54 files, 602 passing. Runtime check at 96e356c: 249 passed, 0 failed, 1 not applicable (no marker is on screen at beat 1). Not run at runtime: a screen reader, a double tap, a real device, GPU or trackpad, and a marker at beat 1 on the close day." And: "./wf check: plans, agents, typecheck, lint and test pass. The build step (npm run build, Turbopack) fails here only because node_modules in this worktree is a symlink to a folder outside it. npx next build --webpack passes." Quote it, do not rerun it.

Do:

1. Go through the third standards review's findings one by one, blocking and non-blocking (and the third spec review's where they overlap, and any earlier finding those files list as still open): fixed, not fixed, or fixed in a way that breaks something else. A table at the end.
2. Go through takeover-gt01-opus.md order by order: met or not.
3. Read the takeover's diff as new code. Look for what a hurried fix leaves (a duplicated helper, dead code, a test written to pass, a constant tuned with no test, a listener not removed). Read with care: the timing of a scroll or swipe step by when its event was made (dc68d04), the marker pill that flips left at the right edge (96e356c), markers off screen leaving the tab order and the lunar-distance line that moves on a phone's stored day (4673431), and the phone Skip from beat 4 that waits for the camera before the layout compresses.
4. Check:
   - files edited outside the ticket's "Files you own";
   - any test in the diff loosened or removed, and whether each new test would fail without its code (the builder says one of its own tests was wrong and fixed: a NEO "with a long size" that never had one);
   - every string a visitor reads, read as a visitor (a kid or a layman);
   - keyboard, reduced motion and the no-WebGL path, as far as code and tests show them;
   - the runtime-check script docs/plans/guided-tour/runtime-checks/2026-12-07-ticket-01/check.mjs: that it writes only inside its own folder and that each check checks something and would fail if the behaviour broke; read the output-break-*.txt files against the README's table of breaks; open the PNGs the README names and check each README line against its shot; judge the gaps the builder names itself (checks never broken on their own; desktop frames 0.3 to 0.9 s apart under the headless renderer, so the no-jump check can miss a snap within one long frame);
   - the merge-danger section of the builder's report against docs/agents/merge-danger.md. The builder's report says: one-way door none; blast radius every visitor (the opening, input routing during the tour, HUD visibility, the hand-over to free exploration). Name the blast radius yourself from the diff, and say whether anything in it is a one-way door.

Write your findings in full to docs/agents/handoffs/briefs-2026-12-08/review-gt01-standards-4-findings.md (in this worktree; that one file only, uncommitted), blocking findings first and marked, then end with your done line: `DONE standards-review gt01-standards-4: passes` or `DONE standards-review gt01-standards-4: <findings, blocking first>`.
One shell command per call. Use `git --no-pager`.
