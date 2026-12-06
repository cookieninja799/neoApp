You are the Builder: read your card at docs/agents/roles/builder.md.
Ticket: docs/plans/scene-rebuild/issues/06-scene-values-module.md, on branch scene-rebuild-06 (this worktree).
Reviews: the chief of staff starts them, in visible panes, after your done line. Do not start a reviewer yourself (no `claude -p`, no subagent): stop at the done line and wait.
Read docs/plans/scene-rebuild/HANDOFF.md first: it has the commit prefix (`Scene rebuild 06: `) and the plan's conventions. Read docs/agents/standards.md, "Rules": product text uses American spelling.
Landed today on master: 01 (Next 16.5, React 19.3, ESLint 9, Vitest), 02 (dependency clean-up, package `neo-app`) and 03 (`src/lib/neo/types.ts`, `src/lib/neo/day.ts` with `fetchNeoDay`, tests and a real fixture under `src/lib/neo/`). Read ticket 03's Comments for the NeoWs field shapes. Ticket 08 (`src/lib/terms.ts`) is in review on another branch: do not create or edit that file.
`./wf preflight` fails in this sandbox on `fetch origin` (no network): that one failure is expected, go on. Next 16's Turbopack build fails on the `node_modules` symlink `./wf worktree:deps` makes: replace it with `npm ci` in this worktree before the first `./wf check`.
One shell command per call: a hook refuses chained commands.
Set the ticket's Status and tick its boxes yourself when done, and set its row in the spec's table. Do not push, merge or land.
Take the NEO type from `src/lib/neo/types.ts`; do not redefine it. Ticket 04 is being built in parallel and edits the page and `src/components/`: stay in your own new module and its test file.
Do not touch `.env.local`, `.claude/settings.json`, docs/VISION.md, the Assignment or anything under `.agents/`, and do not edit `package.json` or the lockfile.
