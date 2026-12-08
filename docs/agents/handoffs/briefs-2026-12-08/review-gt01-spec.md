You are the Spec review: read your card at docs/agents/roles/spec-review.md.
Review branch guided-tour-01 at commit 9a3c93d against master (`git merge-base master guided-tour-01` is its base; the code is at f9f4454, the later commits add the ticket's ticks and the runtime evidence). Ticket: docs/plans/guided-tour/issues/01-tour-frame-and-beat-1.md (read the branch's copy with `git show guided-tour-01:<path>`). Spec: docs/plans/guided-tour/spec.md and docs/plans/guided-tour/split.md.
Use the Spec axis of .agents/skills/code-review/SKILL.md, and read docs/VISION.md and docs/agents/wiki/guided-tour-2026-12-07.md (the user's own words on the tour; where the build and a quote there differ, that is a finding).
You are in a throwaway review worktree cut from master: read the branch only through git (`git diff master...guided-tour-01`, `git show guided-tour-01:<path>`). Edit no source, commit nothing, start no server, run no build. The builder reports ./wf check green (49 test files, 531 tests) at 1a68833: quote it, do not rerun it.

Answer every acceptance item by your own reading of code, tests and screenshots, not the builder's report.

The evidence is on the branch in docs/plans/guided-tour/runtime-checks/2026-12-07-ticket-01/ (README.md, check.mjs, shots/ with 14 PNGs). Open every PNG (write each out with `git show guided-tour-01:<path> > <file in this worktree>` and read it) and check each README line against the shot it names. A README claim no PNG or script output shows is a finding. Read check.mjs: say whether each check would fail if the behaviour broke.

The ticket is judged beside the prototype (`prototype-scale` at `5b93cef`, the screenshots and files the ticket names). Open them and set the branch's shots beside them. Say plainly, as a visitor would (a kid or a layman opening the app for the first time), whether beat 1 looks and reads as good as the prototype's opening, and what is still short. Two earlier builds passed their reviews and still fell short of the prototype because no one looked side by side. A review that did not open both is not a pass.

Read every string a visitor reads, as a visitor.

Judge every `Decided without the user:` line under the ticket's `## Comments`: say for each whether it serves the ticket and the Vision, and whether it should have gone to the user (the product-question test is in docs/agents/workflow.md).

Check files edited outside the ticket's "Files you own" (another builder owns the rocks, the rock lights, src/lib/scene/track.ts and src/lib/scene/neoView.test.ts on connected-system-17), and any test weakened or removed.

Write your findings in full to docs/agents/handoffs/briefs-2026-12-08/review-gt01-spec-findings.md (in this worktree; that one file only, uncommitted; make the folder if it is missing), blocking findings first and marked, then end with your done line: `DONE spec-review gt01-spec: passes` or `DONE spec-review gt01-spec: <findings, blocking first>`.
One shell command per call. Use `git --no-pager`.
