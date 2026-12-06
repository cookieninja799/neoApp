# Environments

Reasons and gotchas that `./wf preflight`, `./wf push --dry-run` and `./wf land --dry-run` do not print. Read the section you need.

## Start of every session

1. Run `./wf preflight` and follow the line it prints. On Claude Code the `SessionStart` hook runs it for you.

## Checks

`./wf check` runs the plan check, the agent files check, then this repo's own steps from `.agents/workflow/config.json` (`check.steps`), and ends with one line naming what failed and the saved output file under `.agents/workflow/check-results/`. Today's steps:

- `typecheck`: `npx tsc --noEmit -p .` (also in the pre-commit hook, when code is staged)
- `lint`: `npm run lint` (also in the pre-commit hook, when code is staged)
- `build`: `npm run build`

A step that is missing or wrong is fixed in the config, not worked around: every role and the pre-commit hook run the same list.

## Runtime checks

How to run this project for real and look at it (a dev server and a browser, a device, a CLI session). The Runtime check role ([roles/runtime-check.md](roles/runtime-check.md)) follows this section.

- **Needs:** dependencies (`npm ci`) and `.env.local` in the repo root with `NEXT_PUBLIC_NASA_API_KEY` (the README's "Getting Started"; the key is free at api.nasa.gov). The dashboard calls `api.nasa.gov` from the browser, so a check needs network access. There is no `.env.local.example` in the repo, although the README names one.
- **Start:** `npm run dev`, as a background command. It prints `Local: http://localhost:3000` when ready. If 3000 is busy Next picks the next port: read the line, do not assume.
- **Look at:** open `/` in a real browser. The page is one screen: the dashboard (summary and the day's NEO list, `src/components/Dashboard/`) and the 3D globe (`src/components/OrbitalPath/`). The globe is WebGL, so `curl` only proves the status code; a check that says the globe works needs a browser screenshot.
- **Stop:** end the `npm run dev` process you started, then confirm port 3000 is free.

**Today (2026-12-06) the page does not render.** `GET /` answers 500 with `ReferenceError: window is not defined`, from `src/components/OrbitalPath/OrbitalVisualization.tsx` being rendered on the server; `npm run build` fails on the same error. Until that is fixed there is nothing to look at, so the Runtime check role stays `planned` and has no row in the Assignment.

## Run windows

A scheduled routine and a local session must not push at the same moment. The windows in which `./wf push` and `./wf land` refuse are `runSchedule` in `.agents/workflow/config.json`; with no schedule there, they never refuse for time. Read a refusal with `./wf push --dry-run`. While a routine run is active, keep pushes small (docs, findings, tooling). App code goes through tickets.

## Cloud session

A cloud or scheduled session has no secrets file and cannot reach the user's machines or start a local session. What it needs from a local machine comes back as a handoff: [handoffs/README.md](handoffs/README.md).

## Machines

One section per machine the user works on. `./wf preflight` names the machine it is on from `machines` in [assignment.json](assignment.json). Add a section the first time a session runs on a new machine: what it is, what it can and cannot run, and the traps found there.

### omarchy

linux, 4 CPUs, 7.6 GiB RAM. First session here: 2026-12-06.

- Harnesses found on the PATH: `claude`, `agy`, `grok`, `cursor`. Herdr: yes.
- Herdr hooks: current for `claude`, `antigravity-cli`, `cursor`, `codex`; **none for `grok`** (`herdr integration install grok`). `codex` is not on the PATH. The Herdr workspace `neoApp` exists.
- Can run: Node v26, `npm`, the three check steps, `next dev` on port 3000. A small machine (4 CPUs, 7.6 GiB): one heavy job at a time, and `next build` is the heavy one here.
- Cannot run yet: the app with data, since there is no `.env.local` on this machine (2026-12-06). `./wf preflight` warns about it.
- Trap: `eslint` is pinned to `^8` on purpose (2026-12-06). `eslint-config-next@14` and `next lint` do not support eslint 9: with `^9`, `npm ci` fails with `ERESOLVE` and lint fails on removed options. Raise it only together with Next.
- Trap: on Claude Code a hook refuses a Bash call that chains commands (`;`, `&&`, a pipe): one command per call.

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
| `./wf check` fails on `build` with no change of yours | It fails on `master` as of 2026-12-06: the build hits `window is not defined` while prerendering `/`. `build` is not a pre-commit step, so commits still go through. | Fix the repo (a ticket, not yet filed), not the config. Compare against `master` before blaming your change. |
| Ports already busy | A server left from an earlier session holds the port, and a new server may pick another. | Check which port answers before trusting the number. |
