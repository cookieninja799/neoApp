# Environments

Reasons and gotchas that `./wf preflight`, `./wf push --dry-run` and `./wf land --dry-run` do not print. Read the section you need.

## Start of every session

1. Run `./wf preflight` and follow the line it prints. On Claude Code the `SessionStart` hook runs it for you.

## Checks

`./wf check` runs the plan check, the agent files check, then this repo's own steps from `.agents/workflow/config.json` (`check.steps`), and ends with one line naming what failed and the saved output file under `.agents/workflow/check-results/`. Today's steps:

{{CHECK_STEPS}}

A step that is missing or wrong is fixed in the config, not worked around: every role and the pre-commit hook run the same list.

## Runtime checks

How to run this project for real and look at it (a dev server and a browser, a device, a CLI session). The Runtime check role ([roles/runtime-check.md](roles/runtime-check.md)) follows this section.

{{RUNTIME_CHECKS}}

## Run windows

A scheduled routine and a local session must not push at the same moment. The windows in which `./wf push` and `./wf land` refuse are `runSchedule` in `.agents/workflow/config.json`; with no schedule there, they never refuse for time. Read a refusal with `./wf push --dry-run`. While a routine run is active, keep pushes small (docs, findings, tooling). App code goes through tickets.

## Cloud session

A cloud or scheduled session has no secrets file and cannot reach the user's machines or start a local session. What it needs from a local machine comes back as a handoff: [handoffs/README.md](handoffs/README.md).

## Machines

One section per machine the user works on. `./wf preflight` names the machine it is on from `machines` in [assignment.json](assignment.json). Add a section the first time a session runs on a new machine: what it is, what it can and cannot run, and the traps found there.

{{MACHINE_SECTIONS}}

## Which tasks go where

| Local | Cloud |
|---|---|
| Anything that needs secrets, a device or a real browser | Long unattended builds |
| Runtime checks | Docs, specs, triage |
| Deploys | Code reviews |

## Handing over

A handoff is a dated file under `docs/agents/handoffs/`. Commit it before the session ends, or the next session never sees it. How to write one: [handoffs/README.md](handoffs/README.md).

## Known quirks

Add a row when a session loses time to something that will happen again.

| Quirk | What happens | Fix |
|---|---|---|
| A command sent to a Herdr pane hangs on `(END)` | `git log` (and other paged git commands) in a `herdr pane run` opens `less`; anything chained after it waits. | `git --no-pager …` in panes; `herdr pane send-keys <pane> q` to free one. |
| Ports already busy | A server left from an earlier session holds the port, and a new server may pick another. | Check which port answers before trusting the number. |
