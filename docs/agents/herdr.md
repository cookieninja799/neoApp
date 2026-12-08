# Herdr: running agents side by side

Local agents run in Herdr panes: one pane per agent, each in its own worktree, all in this repo's workspace. Herdr is what lets the chief of staff start several builders and reviewers on different harnesses at once, see which is working, blocked or done, and send a fix round back to the same builder. A scheduled routine does not use it.

The command syntax is Herdr's own: `herdr --help`, and the `herdr` skill its integration installs. This page is how this repo uses it. Dated traps are in the wiki ([carried-over-lessons.md](wiki/carried-over-lessons.md), the three Herdr sections).

## Set up, once per machine

1. Install Herdr, then its hook for each harness the Assignment names on this machine: `herdr integration install claude`, `antigravity-cli`, `grok`, `codex`. `herdr integration status` shows which are current. Without the hook Herdr cannot tell that agent's `working` from `idle`, so waits return early or never.
2. Give the repo one workspace whose label is `herdr.workspace` in `.agents/workflow/config.json` (the repo's name unless changed): `herdr workspace create --cwd <repo> --label <label>`, or `herdr workspace rename <id> <label>`. Start the chief of staff in a pane of that workspace.
3. Add this machine under `machines` in [assignment.json](assignment.json) with its `capacity`: how much memory must stay free and how much load is too much to start another agent. A small machine runs one heavy job at a time.

`./wf preflight` says whether Herdr is installed.

## Start an agent

`./wf dispatch <role> <name> <brief-file> --worktree <branch>` and nothing else. It reads the Assignment row, checks capacity, makes the worktree and its dependencies, opens a labeled pane in this repo's workspace, starts the harness on the row's model, answers the trust prompt for agy and grok in a worktree it just made (never for a `claude` row: Claude Code's dialog trusts the whole repository, so the user answers it, or the machine already trusts the repo root; see [environments.md](environments.md)), and sends the opening prompt. It prints JSON with a `status`: only `prompted` means the agent has its brief. `./wf dispatch --help` lists the flags and the other statuses.

- **One start at a time.** A second dispatch waits for the first pane's trust prompt to settle. Start agents one after another, not in one burst.
- **Lanes.** Builders working unrelated tickets in parallel each get a lane: `--lane A`, `--lane B`. A lane is a tab that holds that builder and its reviewers; the chief of staff and the coordinator stay in the first tab. The user, 2026-12-06 21:59 EST, after not finding a builder that had no lane: every builder gets a lane, also one that starts alone, and "the reviewer for them show live in the same lane as long as we label the panes right i won't be confused". Label each pane with its role, ticket and model (for example `spec review 18 (Hydrogen)`). Give two builders the same files and they will conflict: split by plan or by folder, and say in each brief what the other lane owns.
- **How many.** As many as the machine's `capacity` allows and the user can follow, usually two or three. Dispatch refuses with `capacity` and the numbers; `--force` is the user's call.
- **Different providers.** A build and its review sit on different providers ([models.md](models.md)), so a batch usually mixes harnesses. That is the point of running them in panes.

## Watch

Start a wait in the same turn as the dispatch, as a background command, for every pane you start: `herdr agent wait <name>`. No polling timers. When it returns, read the end of the pane (`herdr agent read <name> --source recent-unwrapped --lines 120`) and look for the done line: `idle` alone is not proof, since some harnesses show idle while a sub-task runs. A `blocked` agent is showing an approval or a question: read it, and answer only what a chief of staff at your rung may answer ([roles/chief-of-staff.md](roles/chief-of-staff.md)).

A fix round goes to the same builder: `./wf dispatch --resume <name> <role> <brief-file>`. A builder's pane stays open until its reviews pass or its ticket lands. A reviewer's pane closes at its done line.

## Never

- Open, prompt, read or close a pane in another repo's workspace. Dispatch refuses before it makes anything when it cannot name exactly one workspace for this repo; after every dispatch, check where the pane opened (`herdr pane list --workspace <id>`).
- Close a pane, tab or workspace this session did not start, except an idle or handed-over pane in this repo's workspace (the user's yes, 2026-12-07, [permissions.md](permissions.md)).
- Start a harness by hand with `herdr agent start` when `./wf dispatch` can: the label, the model flag, the trust answer and the capacity check are what dispatch is for.
- Stop the Herdr server, or answer a trust prompt for a directory the user did not make for this purpose.
