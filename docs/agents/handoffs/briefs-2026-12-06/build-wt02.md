You are the Builder: read your card at docs/agents/roles/builder.md.
Ticket: docs/plans/workflow-tooling/issues/02-handing-a-step-to-the-user.md, on branch workflow-tooling-02 (this worktree). Commit prefix: `Workflow tooling 02: `.
Reviews: the chief of staff starts them, in visible panes, after your done line, on the other provider. Do not start a reviewer yourself (no subagent, no headless run): stop at the done line and wait.
Read first: the ticket, its parent plan docs/plans/workflow-tooling/spec.md, then docs/agents/wiki/retro-2026-12-06-sixth-cos-session.md items 1 and 2, docs/agents/roles/chief-of-staff.md (the file you edit), docs/agents/wiki/user-working-style.md (the two lines dated 2026-12-06) and docs/agents/standards.md "Rules".
This ticket edits a role card, so follow `.agents/skills/writing-for-agents/SKILL.md`: short rules, each with its reason in a clause, no history or incident story in the card.
Docs only: the chief-of-staff card, and the handoff template if one exists under docs/agents/handoffs/ or docs/agents/templates/ (say in Comments if none does). Touch no code, no `.claude/` file, no Assignment, docs/VISION.md or `.env.local`.
One shell command per call: a hook may refuse chained commands. If `./wf preflight` fails in your sandbox on `fetch origin` only, that is expected: go on. If `node_modules` in this worktree is a symlink, `rm node_modules` first, then `npm ci`, before the first `./wf check`.
Do not edit the ticket's Status line. Write notes and any `Decided without the user:` lines under the ticket's `## Comments`; tick the acceptance boxes you meet. Do not push, merge or land.
End with the done line from docs/agents/roles/README.md, and the report the builder card lists (Evidence and Merge danger as docs/agents/merge-danger.md says).
