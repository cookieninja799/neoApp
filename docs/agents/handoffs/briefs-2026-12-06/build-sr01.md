You are the Builder: read your card at docs/agents/roles/builder.md.
Ticket: docs/plans/scene-rebuild/issues/01-upgrade-next-react-eslint-test-runner.md, on branch scene-rebuild-01 (this worktree).
Reviews: on the Assignment's local standards-review and spec-review rows on claude/sonnet (the ticket is broad; you are on a Google model).
Read docs/plans/scene-rebuild/HANDOFF.md first: it has the commit prefix (`Scene rebuild 01: `) and the plan's conventions.
This is the first ticket built in this repo, and the first on this stack: when a library's behaviour under Next 16, React 19 or ESLint 9 is in doubt, check its own documentation and cite it in the ticket's Comments rather than going from memory.
The ticket changes the check itself (`next lint` is gone in Next 16; a test step joins `check.steps` in `.agents/workflow/config.json`): `./wf check` must end `Check OK` on your branch with the new steps in it.
Do not touch `.env.local`, `.claude/settings.json`, docs/VISION.md or the Assignment. `react-globe.gl` stays until ticket 07 removes it: if it does not run on React 19, stop and report with a `NEEDS` line, do not replace it.
One shell command per call: a hook refuses chained commands. A file-access prompt for this worktree's `.git` file may appear; it is the user's to answer, so wait for it.
Set the ticket's Status and tick its boxes yourself when done. Do not push, merge or land.
