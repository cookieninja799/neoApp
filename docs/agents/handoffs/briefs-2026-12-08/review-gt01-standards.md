You are the Standards review: read your card at docs/agents/roles/standards-review.md.
Review branch guided-tour-01 at commit 9a3c93d against master (`git merge-base master guided-tour-01` is its base; the code is at f9f4454, the later commits add the ticket's ticks and the runtime evidence). Ticket: docs/plans/guided-tour/issues/01-tour-frame-and-beat-1.md (read the branch's copy with `git show guided-tour-01:<path>`).
Use the Standards axis of .agents/skills/code-review/SKILL.md, and read docs/agents/standards.md.
You are in a throwaway review worktree cut from master: read the branch only through git (`git diff master...guided-tour-01`, `git show guided-tour-01:<path>`). Edit no source, commit nothing, start no server, run no build. The builder reports ./wf check green (49 test files, 531 tests) at 1a68833: quote it, do not rerun it.

The builder stopped on a provider quota mid-build with 22 files uncommitted and was resumed 70 minutes later: look for what a resume leaves behind (half-finished code, a duplicated helper, dead code, a test written to pass, a constant tuned with no test).

Check:
- files edited outside the ticket's "Files you own" (another builder owns the rocks, the rock lights, src/lib/scene/track.ts and src/lib/scene/neoView.test.ts on connected-system-17);
- any test in the diff loosened or removed, and whether each new test would fail without its code;
- every string a visitor reads, read as a visitor (a kid or a layman);
- keyboard, reduced motion and the no-WebGL path, as far as code and tests show them;
- the runtime-check script docs/plans/guided-tour/runtime-checks/2026-12-07-ticket-01/check.mjs: that it writes only inside its own folder and that each check checks something;
- the merge-danger section of the builder's report against docs/agents/merge-danger.md. The builder's report says: no one-way door. Name the blast radius yourself from the diff.

Write your findings in full to docs/agents/handoffs/briefs-2026-12-08/review-gt01-standards-findings.md (in this worktree; that one file only, uncommitted; make the folder if it is missing), blocking findings first and marked, then end with your done line: `DONE standards-review gt01-standards: passes` or `DONE standards-review gt01-standards: <findings, blocking first>`.
One shell command per call. Use `git --no-pager`.
