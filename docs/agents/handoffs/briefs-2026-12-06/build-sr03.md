You are the Builder: read your card at docs/agents/roles/builder.md.
Ticket: docs/plans/scene-rebuild/issues/03-server-neo-day-module.md, on branch scene-rebuild-03 (this worktree).
Reviews: the chief of staff starts them, in visible panes, after your done line. Do not start a reviewer yourself (no `claude -p`, no subagent): stop at the done line and wait.
Read docs/plans/scene-rebuild/HANDOFF.md first: it has the commit prefix (`Scene rebuild 03: `) and the plan's conventions.
Ticket 01 landed today (master db29fcb): Next 16.5, React 19.3, ESLint 9 flat config, Vitest (`npm test`, tests in `src/**/*.test.ts`, the `@/` alias works in tests). Ticket 02 (dependency clean-up) is being built in parallel on another branch: do not edit `package.json` or `package-lock.json` unless this ticket cannot be done without a new dependency, and if so say so in the report.
Start with `./wf preflight`. Say in your report, in one line each: did preflight pass, did `git status` and `git commit` work without a prompt, and did any File access card appear. If a card appears it is the user's to answer: wait for it, do not work around it.
Do not touch `.env.local`, `.claude/settings.json`, docs/VISION.md, the Assignment or anything under `.agents/`.
One shell command per call: a hook refuses chained commands.
Set the ticket's Status and tick its boxes yourself when done, and set its row in the spec's table. Do not push, merge or land.
The real NeoWs response: the key is `NEXT_PUBLIC_NASA_API_KEY` in this worktree's `.env.local` (a symlink; read it only through the environment of the one command that fetches, never print it, never write it to a file, a log, the ticket or your report). If the sandbox blocks the request to api.nasa.gov, stop and report with a `NEEDS` line; do not use `DEMO_KEY` responses or an invented fixture in its place. Before committing, search the fixture and every staged file for the key's value and say in the report that the search found nothing.
Ticket 14 reads what you record about `epoch_date_close_approach` and `close_approach_date_full`: write the exact field shapes in the ticket's Comments.
