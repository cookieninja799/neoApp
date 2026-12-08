You are the Standards review: read your card at docs/agents/roles/standards-review.md.
Review branch connected-system-17 at commit f7b63f3 against master (`git merge-base master connected-system-17` is its base). Ticket: docs/plans/connected-system/issues/17-rocks-light-and-pulse.md (read the branch's copy with `git show connected-system-17:<path>`).
Use the Standards axis of .agents/skills/code-review/SKILL.md, and read docs/agents/standards.md.
You are in a throwaway review worktree cut from master: read the branch only through git (`git diff master...connected-system-17`, `git show connected-system-17:<path>`). Edit no source, commit nothing, start no server, run no build. The builder reports ./wf check green (44 test files, 503 tests) at f7b63f3: quote it, do not rerun it.

This is the second full review. The first, at f61dcd2, is docs/agents/handoffs/briefs-2026-12-07/review-cs17-standards-findings.md on master. Since then the builder ran three rounds (`git --no-pager log f61dcd2..connected-system-17`), briefed by fix-cs17-6.md, fix-cs17-7.md and fix-cs17-8.md in the same folder. Say for each finding of the first review whether it is fixed at f7b63f3, by your own reading.

The branch went through eight fix rounds and a rebase: look for what rounds leave behind (dead code, constants tuned with no test, a test loosened to pass, a runtime-check script changed so a check no longer checks). The light-ruler pulse left the ticket and the builder restored master's pulse: check that nothing of the branch's own pulse work is left behind, in code, tests, copy or the runtime-check script.

Two changes were ordered by the chief of staff, not the user. Judge the code of each; do not take either as given.
1. The NEO-view camera sits on the rock's sun-facing side (src/lib/scene/track.ts, fix-cs17-7.md). Check the change is the smallest that holds for every NEO and day, that its test would fail without it, and that it breaks no other ticket's behaviour (the track's stops, the move between views).
2. Ticket 07's `< 65` bound was dropped from src/lib/scene/neoView.test.ts, a file ticket 17 does not own (fix-cs17-8.md). Say whether the test that remains still holds something, whether its title and comment say what it holds, and whether any other test in the diff was loosened or removed.

Check files edited outside the ticket's "Files you own", every string a visitor reads (read it as a visitor), and the merge-danger section of the builder's report against docs/agents/merge-danger.md. The builder's report says: one-way doors none; blast radius the Scene's rocks, every rock's lights, and the NEO-view camera stand-off in track.ts.
Write your findings in full to docs/agents/handoffs/briefs-2026-12-07/review-cs17-standards-r2-findings.md (in this worktree; that one file only, uncommitted), blocking findings first and marked, then end with your done line: `DONE standards-review cs17-standards: passes` or `DONE standards-review cs17-standards: <findings, blocking first>`.
One shell command per call. Use `git --no-pager`.
