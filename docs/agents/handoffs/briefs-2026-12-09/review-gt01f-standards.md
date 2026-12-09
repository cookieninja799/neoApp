You are the Standards review: read your card at docs/agents/roles/standards-review.md.

This is a **standards review of a trial replay** of guided-tour 01: branch replay-gt01-fable, at commit 3e14452 (code at e87e611 and f6abcf7; the runtime evidence at 4383d18 and 3e14452), against master (`git merge-base master replay-gt01-fable` is its base). The replay never lands; review it exactly as if it would. After three failed rounds by one builder, the ticket was handed to a new builder (Claude Fable) at e47b390: its work alone is `git diff e47b390 replay-gt01-fable`, and its orders are docs/agents/handoffs/briefs-2026-12-09/replay-gt01-fable.md. Earlier findings, all on master in docs/agents/handoffs/briefs-2026-12-08/: review-gt01-standards-findings.md and review-gt01-spec-findings.md (first round, 9a3c93d), review-gt01-standards-2-findings.md and review-gt01-spec-2-findings.md (second round, 0544b2e), review-gt01-standards-3-findings.md and review-gt01-spec-3-findings.md (third round, e47b390). Do not read the review-gt01-*-4-findings.md files or the guided-tour-01 branch: they are another builder's build of the same takeover.

Rounds 1, 2 and 3 each had a ticked Runtime check box for checks that were not made, and README lines the shots did not show. The new builder says it rewrote the runtime check and ran it against code broken on purpose. Say plainly whether the evidence now holds. Do not take the builder's word for it, and do not fail it for the earlier builder's record either: judge what is on the branch.

Ticket: docs/plans/guided-tour/issues/01-tour-frame-and-beat-1.md (read the branch's copy with `git show replay-gt01-fable:<path>`). Use the Standards axis of .agents/skills/code-review/SKILL.md, and read docs/agents/standards.md.

You are in a throwaway review worktree cut from master: read the branch only through git (`git diff master...replay-gt01-fable`, `git show replay-gt01-fable:<path>`). Edit no source, commit nothing, start no server, run no build. Never put `.env` in a grep pattern or path. The builder reports, as it words it: "`./wf check` passes with 617 tests (51 files) and the build; runtime checks 199 of 199 pass in one full run; Runtime check box left unticked because two parts were not made as written." Quote it, do not rerun it.

Do:

1. Go through the third standards review's findings one by one, blocking and non-blocking (and the third spec review's where they overlap, and any earlier finding those files list as still open): fixed, not fixed, or fixed in a way that breaks something else. A table at the end.
2. Go through replay-gt01-fable.md order by order: met or not.
3. Read the new builder's diff as new code. Look for what a hurried fix leaves (a duplicated helper, dead code, a test written to pass, a constant tuned with no test, a listener not removed). Read with care the changes behind its own commit messages: keeping a visitor's NEO view, easing Skip's layout, wrapping beat 1's size lines (e87e611); a late flick being one step, and a swipe back from beat 4 waiting for the leave move (f6abcf7).
4. Check:
   - files edited outside the ticket's "Files you own";
   - any test in the diff loosened or removed, and whether each new test would fail without its code;
   - every string a visitor reads, read as a visitor (a kid or a layman);
   - keyboard, reduced motion and the no-WebGL path, as far as code and tests show them;
   - the runtime-check script docs/plans/guided-tour/runtime-checks/2026-12-07-ticket-01/check.mjs: that it writes only inside its own folder and that each check checks something and would fail if the behaviour broke; read the outputs of the runs against broken code against the README; open the PNGs the README names and check each README line against its shot; judge the gaps the builder names itself;
   - merge danger against docs/agents/merge-danger.md: name the blast radius yourself from the diff, and say whether anything in it is a one-way door.

Write your findings in full to docs/agents/handoffs/briefs-2026-12-09/review-gt01f-standards-findings.md (in this worktree; that one file only, uncommitted), blocking findings first and marked, then end with your done line: `DONE standards-review gt01f-standards: passes` or `DONE standards-review gt01f-standards: <findings, blocking first>`.
One shell command per call. Use `git --no-pager`.
