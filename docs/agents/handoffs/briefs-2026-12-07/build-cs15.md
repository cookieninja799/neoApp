You are the Builder: read your card at docs/agents/roles/builder.md.
Ticket: docs/plans/connected-system/issues/15-opening-and-camera-path.md, on branch connected-system-15 (this worktree). Commit prefix: `Connected system 15: `.
Reviews: the coordinator starts them, in visible panes, after your done line. Do not start a reviewer yourself (no `claude -p`, no subagent reviewer). Do not push, merge or land.
Read the ticket (all of it, with `## Comments`; "Files you own" is a hard list: if you need a file outside it, stop and say so in a Comment), docs/VISION.md and docs/agents/standards.md "Rules". Tickets 06, 07, 10, 12, 13, 14 and 18 have landed.
Parallel work, in other worktrees, not yours to edit: ticket 16 owns SceneHud.tsx, TrackReadout.tsx, SceneLegend.tsx, readout.ts, copy.opening.ts, opening.ts, SceneLoader.tsx and the outer container classes of RulerHud.tsx, NeoViewHud.tsx and DistanceModeControl.tsx. Ticket 17 owns the rocks (rockGeometry.ts, RockyNeo.tsx), the lights (SceneCanvas.tsx, constants.ts light constants) and the pulse in RulerLayer.tsx. Either may land before you: rebase onto `master` when the coordinator tells you.
Port 3000 or 3001 may be taken: pick a free port for your dev server and stop it when you are done.
You need a browser: take the ticket's screenshots, open each PNG with the Read tool, and report only what you see in it.
If `node_modules` in this worktree is a symlink, remove it with `rm node_modules` FIRST, then `npm ci`. Never run `npm ci` or `npm install` while it is a symlink.
Do not touch `.env.local`, `.claude/settings.json`, docs/VISION.md, the Assignment, anything under `.agents/`, or `package.json`. Never print a key value. One shell command per call.
Set the ticket's Status and tick its boxes yourself, and its row in the spec table; write `Decided without the user:` lines under `## Comments`. End with the done line from docs/agents/roles/README.md and the report the builder card lists.
