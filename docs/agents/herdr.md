# Herdr: running agents side by side

Local agents run in Herdr panes: one pane per agent, each in its own worktree, all in this repo's workspace. Herdr is what lets the chief of staff start several builders and reviewers on different harnesses at once, see which is working, blocked or done, and send a fix round back to the same builder. A scheduled routine does not use it.

The command syntax is Herdr's own: `herdr --help`, and the `herdr` skill its integration installs. This page is how this repo uses it. Dated traps are in the wiki ([carried-over-lessons.md](wiki/carried-over-lessons.md), the three Herdr sections).

## Set up, once per machine

1. Install Herdr, then its hook for each harness the Assignment names on this machine: `herdr integration install claude`, `antigravity-cli`, `grok`, `codex`. `herdr integration status` shows which are current. Without the hook Herdr cannot tell that agent's `working` from `idle`, so waits return early or never.

## Start an agent

`./wf dispatch <role> <name> <brief-file> --worktree <branch>` and nothing else; `./wf dispatch --help` says what it does, its flags and its statuses. Only status `prompted` means the agent has its brief.

- **Lanes.** Builders working unrelated tickets in parallel each get a lane: `--lane A`, `--lane B`. A lane is a tab that holds that builder and its reviewers; the chief of staff and the coordinator stay in the first tab. The user, 2026-12-06 21:59 EST, after not finding a builder that had no lane: every builder gets a lane, also one that starts alone, and "the reviewer for them show live in the same lane as long as we label the panes right i won't be confused". Give two builders the same files and they will conflict: split by plan or by folder, and say in each brief what the other lane owns.
- **How many.** As many as the machine's `capacity` allows and the user can follow, usually two or three. `--force` is the user's call.

## Watch

Start a wait in the same turn as the dispatch, as a background command, for every pane you start: `herdr agent wait <name>`. No polling timers. When it returns, read the end of the pane (`herdr agent read <name> --source recent-unwrapped --lines 120`) and look for the done line: `idle` alone is not proof, since some harnesses show idle while a sub-task runs. On an agent already idle (one waiting on the user), `herdr agent wait` returns at once: run `herdr agent wait <name> --until working`, then `herdr agent wait <name>`. Start the wait again after each wake while the session is open. A `blocked` agent is showing an approval or a question: read it, and answer only what a chief of staff at your rung may answer ([roles/chief-of-staff.md](roles/chief-of-staff.md)).

A fix round goes to the same builder: `./wf dispatch --resume <name> <role> <brief-file>`. A builder's pane stays open until its reviews pass or its ticket lands. A reviewer's pane closes at its done line.

## Never

- Open, prompt, read or close a pane in another repo's workspace. After every dispatch, check where the pane opened (`herdr pane list --workspace <id>`).
- Close a pane, tab or workspace this session did not start, except an idle or handed-over pane in this repo's workspace (the user's yes, 2026-12-07, [permissions.md](permissions.md)).
- Start a harness by hand with `herdr agent start` when `./wf dispatch` can: the label, the model flag, the trust answer and the capacity check are what dispatch is for.
- Stop the Herdr server, or answer a trust prompt for a directory the user did not make for this purpose.
