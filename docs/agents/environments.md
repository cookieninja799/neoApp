# Environments

Reasons and gotchas that `./wf preflight`, `./wf push --dry-run` and `./wf land --dry-run` do not print. Read the section you need.

## Start of every session

1. Run `./wf preflight` and follow the line it prints. On Claude Code the `SessionStart` hook runs it for you.
2. **Once per new machine, the user's step:** run `claude` interactively in the clone's root and accept its trust dialog. A `claude` row cannot start in a worktree there until the root has a Claude Code trust entry. Dispatch never answers that dialog (accepting trusts the whole repository); without the entry it closes the pane, removes the worktree it made and returns `trust`.

## Checks

`./wf check` runs the plan check, the agent files check, then this repo's own steps from `.agents/workflow/config.json` (`check.steps`), and ends with one line naming what failed and the saved output file under `.agents/workflow/check-results/`. Today's steps:

- `typecheck`: `npx tsc --noEmit -p .` (also in the pre-commit hook, when code is staged)
- `lint`: `npm run lint` (also in the pre-commit hook, when code is staged)
- `build`: `npm run build`

A step that is missing or wrong is fixed in the config, not worked around: every role and the pre-commit hook run the same list.

## Runtime checks

How to run this project for real and look at it (a dev server and a browser, a device, a CLI session). The Runtime check role ([roles/runtime-check.md](roles/runtime-check.md)) follows this section.

- **Needs:** dependencies (`npm ci`) and `.env.local` in the repo root with `NASA_API_KEY` (the README's "Getting Started"; the key is free at api.nasa.gov). The server fetches `api.nasa.gov`, so a check needs network access. There is no `.env.local.example` in the repo, although the README names one.
- **Start:** `npm run dev`, as a background command. It prints `Local: http://localhost:3000` when ready. If 3000 is busy Next picks the next port: read the line, do not assume.
- **Look at:** open `/` in a real browser. The page is one screen: the dashboard (summary and the day's NEO list, `src/components/Dashboard/`) and the 3D Scene (`src/components/Scene/`). The Scene is WebGL, so `curl` only proves the status code; a check that says the Scene works needs a browser screenshot.
- **Stop:** end the `npm run dev` process you started, then confirm port 3000 is free.

As of 2026-12-06 `GET /` answers 200 and `npm run build` passes (`SceneCanvas` is loaded in the browser only, via `src/components/Scene/SceneLoader.tsx`: importing WebGL / Three.js on the server throws `window is not defined`). The Runtime check role stays `planned` until the user gives it a row in the Assignment.

**Audit tool (2026-12-08):** `chrome-devtools-axi` 0.1.46, which the `awwwards` skill's audit page uses, is installed outside the repo on omarchy and on the main PC, pinned, with install scripts off: `~/.local/share/chrome-devtools-axi/node_modules/.bin/chrome-devtools-axi` (call it by that path). It has not been run on omarchy. It needs a Chrome to drive: omarchy has `/usr/bin/chromium`. **Main PC, run 2026-12-08** (the Fable researcher's awwwards audit, `docs/research/2026-12-08-awwwards-audit/findings.md`): it works with Playwright's Chromium when `CHROME_DEVTOOLS_AXI_EXECUTABLE_PATH=~/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome` is set; no `chromium`, `chromium-browser` or `google-chrome` is on the WSL PATH, so this is the browser to name there. The researcher also set `CHROME_DEVTOOLS_AXI_CHROME_ARGS="--no-sandbox --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist"` (software rendering: frame rate measured this way says nothing about a real device). It runs `npx -y chrome-devtools-mcp@latest` (1.15.0 was already in the npx cache). A reduced-motion check needs its own session started with `--force-prefers-reduced-motion`; `run` reads its script from standard input, so on Claude Code, where the one-command hook refuses a heredoc, put the script in a file. The first agent to use it on omarchy writes its setting here.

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

### desktop-2o35kmv (the main PC)

linux (WSL2 Ubuntu 20.04 on the user's Windows PC, host name `DESKTOP-2O35KMV`), 12 CPUs, 15 GiB RAM given to WSL, zsh. Onboarded 2026-12-06. The machine key `./wf preflight` looks for is `desktop-2o35kmv`. Clone: `~/projects/neoApp` (the old copy of the app is legacy and is not here).

- **Reached from omarchy:** `ssh pc "zsh -lic '<command>'"`. No password. Tools (node via nvm, `gh`, `herdr`, the harnesses) are on the login shell's PATH only, hence `zsh -lic`. Example: `ssh pc "zsh -lic 'cd ~/projects/neoApp && ./wf preflight'"`. ssh prints a post-quantum warning on stderr: for quick reads ignore it (`2>/dev/null`), but keep stderr for `./wf dispatch`: the `2>/dev/null` once hid dispatch's own message (2026-12-06).
- **Harnesses on the PATH:** `claude`, `agy`, `grok`, `cursor`, `cursor-agent`, `gh`; `codex` is missing. Herdr 0.9.5. Hooks current for `claude`, `cursor`, `antigravity-cli`, `grok` (installed 2026-12-06). The Herdr workspace `neoApp` exists (other workspaces there belong to other repos: never touch them).
- **Can run:** Node v22.22.0 (nvm), `npm ci`, `./wf check` (plan, agents, typecheck, lint, test, build: about 20 s). `.env.local` was copied from omarchy with `scp` (never print it).
- **Capacity:** `maxLoadPerCpu` 1, `minAvailableAfterStartGiB` 3 (15 GiB, and Windows and the user's own work share it).
- **Git:** `gh` is signed in over https as the repo owner. A plain `git push` has no credentials; `./wf push` and `./wf pull` go through the Windows Credential Manager.
- **Trap:** `claude` in a clone it has never run in ignores `.claude/settings.json` permissions until the workspace is trusted (`claude -p` prints "this workspace has not been trusted"). A headless probe from `/tmp` avoids the noise.
- **Sign-ins (2026-12-06):** `claude` works headless; `agy` works headless; `cursor-agent` is logged in; `grok` is out of usage (below), sign-in not tested.
- **Dispatch from omarchy:** `ssh pc "zsh -lic 'cd ~/projects/neoApp && ./wf dispatch <role> <name> /tmp/<brief>.md --worktree <branch>'"` then `ssh pc "zsh -lic 'herdr agent wait <name> --timeout 240000'"` and `herdr agent read <name> --source recent-unwrapped --lines 60` the same way. A brief must exist on the main PC (the repo's own files, or `scp` it to `/tmp`). Proven 2026-12-06 with an `agy` standards review: status `prompted`, the pane opened in the `neoApp` workspace, `wait` and `read` worked over ssh.
- **Claude trust:** the one-time step 2 under "Start of every session" is done here. On 2026-12-06 at about 17:45 the user added a trust entry for the repo root `~/projects/neoApp` to this machine's `~/.claude.json`, and a `claude` row dispatched into a sibling worktree started with no dialog and took its brief.
- **Trap:** an `agy` run in a fresh worktree prints `./wf preflight` as failed there (no `node_modules`); a reviewer reads git, so it does not matter.
- **Trap:** `grok` is out of usage until 2026-12-15 here too ("You're out of usage").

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
| The build fails with `window is not defined` while prerendering `/` | A browser-only library (Three.js, anything WebGL) was imported at the top of a module the server renders. `'use client'` does not prevent it. | Load it with `next/dynamic` and `ssr: false` inside a Client Component, as `src/components/Scene/SceneLoader.tsx` does. |
| `next dev` answers 500 with `ENOENT … open '<a file that exists>'` under `./src/app/globals.css` | Seen 2026-12-08 on omarchy: the dev build cache in `.next/dev` held a stale error, and a fresh `next dev` read it back. Touching the stylesheet and restarting did not clear it. | Stop the server, delete `.next/dev` (a cache; a permission rule refused the agent's `rm -rf`, so the user ran it), start again. |
| The Chrome extension's browser is on another machine | Seen 2026-12-08: the connected Chrome was the Windows main PC's, so `localhost:3000` there was not omarchy's server. By network address the page loads but the Scene stays on "Loading": Next blocks dev resources for an origin not in `allowedDevOrigins`. | From omarchy, `ssh -N -R 3000:localhost:3000 pc` as a background command; the PC's Chrome then opens `http://localhost:3000`. Check `list_connected_browsers` first. |
| The main PC clone's `node_modules` is empty | Seen 2026-12-08: the first `./wf land workflow-tooling-19` on the main PC was refused because `~/projects/neoApp/node_modules` was an empty directory (dated 11:14, the minute the `proto-art` builder ran `npm ci` in its own worktree; the cause was not looked into). | `npm ci` in `~/projects/neoApp` (over ssh: `ssh pc "zsh -lic 'cd ~/projects/neoApp && npm ci'"`), then land again. Check `ls node_modules` there before a landing. |
| Ports already busy | A server left from an earlier session holds the port, and a new server may pick another. | Check which port answers before trusting the number. |
