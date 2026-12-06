You are the Builder: read your card at docs/agents/roles/builder.md.
Ticket: docs/plans/workflow-tooling/issues/14-plan-check-multi-ticket-models.md, on branch workflow-tooling-14 (this worktree). Commit prefix: `Workflow tooling 14: `.
Reviews: the chief of staff or a coordinator starts them, in visible panes, after your done line, on the other provider. Do not start a reviewer yourself (no subagent, no headless run): stop at the done line and wait.
Read first: the ticket, its parent plan docs/plans/workflow-tooling/spec.md, `.agents/workflow/plan-check.ts` (`checkRunsModels`, `modelsByRole`, `MODELS_LINE`) and the RUNS.md tests in `tests/plan-check.test.ts`, then docs/agents/models.md "Say which model ran" (the one doc line you add).
Build test-first (`.agents/skills/tdd/SKILL.md`, `.agents/skills/implement-ticket/SKILL.md`). Do not edit any RUNS.md, any other doc or role card, `dispatch-core.ts`, or `.claude/`. Do not push, merge or land.
One shell command per call: a hook may refuse chained commands. If `./wf preflight` fails in your sandbox on `fetch origin` only, that is expected: go on. If `node_modules` in this worktree is a symlink, `rm node_modules` first, then `npm ci`, before the first `./wf check`. Run the workflow tests with `./wf selftest`.
Write notes and any `Decided without the user:` lines under the ticket's `## Comments`; tick the acceptance boxes you meet.
End with the done line from docs/agents/roles/README.md, and the report the builder card lists (Evidence and Merge danger as docs/agents/merge-danger.md says).
