You are the Builder: read your card at docs/agents/roles/builder.md.
Ticket: docs/plans/scene-rebuild/issues/02-dependency-clean-up.md, on branch scene-rebuild-02 (this worktree).
Reviews: the chief of staff starts them, in visible panes, after your done line. Do not start a reviewer yourself (no `claude -p`, no subagent): stop at the done line and wait.
Read docs/plans/scene-rebuild/HANDOFF.md first: it has the commit prefix (`Scene rebuild 02: `) and the plan's conventions.
Ticket 01 landed today (master db29fcb): Next 16.5, React 19.3 (`~19.3.1`, held under 19.4 for `@react-three/fiber` 9), ESLint 9 flat config, Vitest. Keep those ranges as they are.
The package name is yours to pick (lower-case, no scope); log it as a `Decided without the user:` line in the ticket's Comments.
Start with `./wf preflight`. On earlier tickets it failed in a worktree under Antigravity's sandbox ("not inside a git checkout") and a File access card for this worktree's `.git` file followed; dispatch now passes allow rules meant to fix both. Say in your report, in one line each: did preflight pass, did `git status` and `git commit` work without a prompt, and did any File access card appear. If a card appears it is the user's to answer: wait for it, do not work around it.
Do not touch `.env.local`, `.claude/settings.json`, docs/VISION.md, the Assignment or anything under `.agents/`.
One shell command per call: a hook refuses chained commands.
Set the ticket's Status and tick its boxes yourself when done, and set its row in the spec's table. Do not push, merge or land.
