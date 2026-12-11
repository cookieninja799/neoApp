# Herdr: running agents side by side

How this repo runs local agents in Herdr panes, one per agent, each in its own worktree. Syntax: `herdr --help` and the `herdr` skill; dated traps: [carried-over-lessons.md](wiki/carried-over-lessons.md), the Herdr sections.

## Set up, once per machine

1. Install Herdr, then its hook for each harness the Assignment names on this machine: `herdr integration install claude`, `antigravity-cli`, `grok`, `codex`. `herdr integration status` shows which are current. Without the hook Herdr cannot tell that agent's `working` from `idle`, so waits return early or never.

## Start an agent

`./wf dispatch <role> <name> <brief-file> --worktree <branch>` and nothing else; `./wf dispatch --help` says what it does, its flags and its statuses. Only status `prompted` means the agent has its brief.

- **Lanes.** Builders working unrelated tickets in parallel each get a lane: `--lane A`, `--lane B`. A lane is a tab that holds that builder and its reviewers; the chief of staff and the coordinator stay in the first tab. Every builder gets a lane, also one that starts alone ([permissions.md](permissions.md)). Give two builders the same files and they will conflict: split by plan or by folder, and say in each brief what the other lane owns.
- **A coordinator.** `./wf dispatch coordinator <name> <brief-file>`, never `herdr tab create`, `herdr agent start` and `herdr agent prompt` by hand. Its pane goes in the first tab that is not a lane (no `--lane`), on Claude Opus or stronger: dispatch refuses a Sonnet, Haiku or other provider's row, `--row` or `--model` ([permissions.md](permissions.md), 2026-12-08).
- **How many.** As many as the machine's `capacity` allows and the user can follow, usually two or three. `--force` is the user's call.

## Watch

Start `herdr agent wait <name>` as a background command in the same turn as each dispatch, and again after each wake; no polling timers. On an agent already idle, run `herdr agent wait <name> --until working` first. `idle` is not done: read the pane's end (`herdr agent read <name> --source recent-unwrapped --lines 120`) for the done line. A `blocked` agent shows an approval or a question: answer only what a chief of staff at your rung may ([roles/chief-of-staff.md](roles/chief-of-staff.md)).

A fix round goes to the same builder (`./wf dispatch --resume <name> <role> <brief-file>`). A builder's pane stays open until its reviews pass or its ticket lands; a reviewer's closes at its done line.

## Never

- Open, prompt, read or close a pane in another repo's workspace. After every dispatch, check where the pane opened (`herdr pane list --workspace <id>`).
- Close a pane, tab or workspace this session did not start, except an idle or handed-over pane in this repo's workspace (the user's yes, 2026-12-07, [permissions.md](permissions.md)).
- Start a harness by hand with `herdr agent start` when `./wf dispatch` can: the label, the model flag, the trust answer and the capacity check are what dispatch is for.
- Stop the Herdr server, or answer a trust prompt for a directory the user did not make for this purpose.
