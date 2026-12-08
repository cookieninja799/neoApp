You are the Spec review: read your card at docs/agents/roles/spec-review.md.
Review workflow-tooling-18 (commit 9a369d9) from master. Ticket: docs/plans/workflow-tooling/issues/18-provider-balance.md.
Use the Spec axis of .agents/skills/code-review/SKILL.md.
The builder (agy Neon medium) had two headless reviews before it committed, then changed code for their findings: `dispatch.mjs` now warns on stderr when `herdr pane list` fails, a `formatPct` helper was extracted, and an assertion was added to `balance.test.ts` that the row a refusal suggests passes `decideBalance`. Those changes were never reviewed: read them first, then the rest of the diff against the ticket's acceptance boxes.
Also answer: when `herdr pane list` fails, does dispatch start the agent or refuse, and does the ticket say which?
Read-only: do not edit, commit, start, prompt or close anything.
