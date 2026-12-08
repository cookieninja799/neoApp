You are the Researcher: read your card at docs/agents/roles/researcher.md.

Question: what has the user already permitted, and which approvals were they asked for anyway?

Why: on 2026-12-07 the user said their granted permissions "get lost from session to session" and that they cannot answer every agent's approval prompt. The answers go into one page, docs/agents/permissions.md, and into the harnesses' permission settings, so read for that.

Read, in this repo only: every file in docs/agents/handoffs/ (not the briefs folders), every docs/agents/wiki/retro-*.md, docs/agents/wiki/carried-over-lessons.md, the `## Comments` of tickets under docs/plans/*/issues/, docs/agents/roles/, docs/agents/permissions.md (the list so far), and the permission files .claude/settings.json, .agents/agy-settings.json, .agents/agy-reviewer-settings.json.

Write one file, docs/research/2026-12-07-standing-permissions/findings.md, with three tables:

1. Every standing permission or standing instruction the user gave: the user's words quoted exactly, the date and time as the source gives them, the source file, and whether docs/agents/permissions.md already lists it. Only the user's own quoted words count; an agent's reading of them is a separate column.
2. Every time the user was handed an approval prompt, a trust dialog or a question an agent could have answered: the date, the pane or agent, the exact command or question, the harness, the source file, and which rule in which permission file caused it when the source says.
3. For each row of table 2, the smallest change that would stop it coming back: an allow rule (write the exact rule text and the file), a narrower ask rule, or a line in docs/agents/permissions.md. Say "none safe" where the prompt guards something the user never permitted.

Do not edit any file but your findings file. Do not start, prompt or close any pane. No browser work. Commit your findings file on this branch and end with your card's done line.
