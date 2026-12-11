# Environments

Reasons and gotchas that `./wf preflight`, `./wf push --dry-run` and `./wf land --dry-run` do not print. Read the section you need.

## Start of every session

- **Once per new machine, the user's step:** run `claude` interactively in the clone's root and accept its trust dialog. A `claude` row cannot start in a worktree there until the root has a Claude Code trust entry. Dispatch never answers that dialog (accepting trusts the whole repository); without the entry it closes the pane, removes the worktree it made and returns `trust`.

## Checks

The steps are `check.steps` in `.agents/workflow/config.json`; run one alone by its `cmd`. A step that is missing or wrong is fixed there, not worked around: every role and the pre-commit hook run the same list.

## Runtime checks

How to run this project for real and look at it (a dev server and a browser, a device, a CLI session). The Runtime check role ([roles/runtime-check.md](roles/runtime-check.md)) follows this section.

- **Needs:** network access: the server fetches `api.nasa.gov`.
- **Start:** `npm run dev` in the background; read the port from its `Local:` line (Next moves off a busy 3000).
- **Look at:** `/` in a real browser: one screen, the dashboard (`src/components/Dashboard/`) and the WebGL Scene (`src/components/Scene/`). `curl` proves only the status code; saying the Scene works needs a screenshot.
- **Stop:** end the server you started and confirm its port is free.

**Audit tool:** `chrome-devtools-axi`, which the `awwwards` skill's audit page uses, is installed outside the repo on omarchy and on the main PC, pinned, with install scripts off: `~/.local/share/chrome-devtools-axi/node_modules/.bin/chrome-devtools-axi` (call it by that path). It needs a Chrome to drive: omarchy has `/usr/bin/chromium`. On the main PC no `chromium`, `chromium-browser` or `google-chrome` is on the WSL PATH: set `CHROME_DEVTOOLS_AXI_EXECUTABLE_PATH=~/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome` (Playwright's Chromium) and `CHROME_DEVTOOLS_AXI_CHROME_ARGS="--no-sandbox --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist"` (software rendering: frame rate measured this way says nothing about a real device). A reduced-motion check needs its own session started with `--force-prefers-reduced-motion`; `run` reads its script from standard input, so on Claude Code, where the one-command hook refuses a heredoc, put the script in a file. The first agent to use it on omarchy writes its setting here.

## Run windows

While a routine run is active, keep pushes small (docs, findings, tooling). App code goes through tickets.

## Cloud session

A cloud or scheduled session has no secrets file and cannot reach the user's machines; what it needs from one comes back as a [handoff](handoffs/README.md).

## Machines

One section per machine the user works on. `./wf preflight` names the machine it is on from `machines` in [assignment.json](assignment.json). Add a section the first time a session runs on a new machine: what it is, what it can and cannot run, and the traps found there.

### omarchy

- Harnesses found on the PATH: `claude`, `agy`, `grok`, `cursor`. Herdr: yes.
- Herdr hooks: current for `claude`, `antigravity-cli`, `cursor`, `codex`; **none for `grok`** (`herdr integration install grok`). `codex` is not on the PATH. The Herdr workspace `neoApp` exists.
- A small machine: `next build` is the heavy job here.

### desktop-2o35kmv (the main PC)

WSL2 on the user's Windows PC, zsh. Clone: `~/projects/neoApp` (the old copy of the app is legacy and is not here).

- **Reached from omarchy:** `ssh pc "zsh -lic 'cd ~/projects/neoApp && <command>'"` (no password; node, `gh`, `herdr` and the harnesses are on the login shell's PATH only). Drop ssh's post-quantum warning with `2>/dev/null` on quick reads, never on `./wf dispatch`: it hides dispatch's own message.
- **Harnesses on the PATH:** `claude`, `agy`, `grok`, `cursor`, `cursor-agent`, `gh`; `codex` is missing. Herdr 0.9.5. Hooks current for `claude`, `cursor`, `antigravity-cli`, `grok` (installed 2026-12-06). The Herdr workspace `neoApp` exists (other workspaces there belong to other repos: never touch them).
- **Can run:** `./wf check` in about 20 s. `.env.local` was copied from omarchy with `scp` (never print it).
- **Git:** `gh` is signed in over https as the repo owner. A plain `git push` has no credentials; `./wf push` and `./wf pull` go through the Windows Credential Manager.
- **Trap:** `claude` in a clone it has never run in ignores `.claude/settings.json` permissions until the workspace is trusted (`claude -p` prints "this workspace has not been trusted"). A headless probe from `/tmp` avoids the noise.
- **Dispatch from omarchy:** run `./wf dispatch`, then `herdr agent wait <name> --timeout 240000` and `herdr agent read <name> --source recent-unwrapped --lines 60`, that way. The brief must be on the main PC (in the repo, or `scp` it to `/tmp`).
- **Claude trust:** the user's one-time step under "Start of every session" is done here.
- **Trap:** an `agy` run in a fresh worktree reports `./wf preflight` failed (no `node_modules`); a reviewer reads git, so ignore it.

## Which tasks go where

| Local | Cloud |
|---|---|
| Anything that needs secrets, a device or a real browser | Long unattended builds |
| Runtime checks | Docs, specs, triage |
| Deploys | Code reviews |

## Known quirks

Add a row when a session loses time to something that will happen again.

| Quirk | What happens | Fix |
|---|---|---|
| A command sent to a Herdr pane hangs on `(END)` | `git log` (and other paged git commands) in a `herdr pane run` opens `less`; anything chained after it waits. | `git --no-pager …` in panes; `herdr pane send-keys <pane> q` to free one. |
| The build fails with `window is not defined` while prerendering `/` | A browser-only library (Three.js, anything WebGL) was imported at the top of a module the server renders. `'use client'` does not prevent it. | Load it with `next/dynamic` and `ssr: false` inside a Client Component, as `src/components/Scene/SceneLoader.tsx` does. |
| `next dev` answers 500 with `ENOENT … open '<a file that exists>'` under `./src/app/globals.css` | A stale error in the dev cache `.next/dev`; restarting does not clear it. | Stop the server, have the user delete `.next/dev`, start again. |
| The Chrome extension's browser is on another machine | The connected Chrome is the main PC's: its `localhost:3000` is not omarchy's server, and by network address the Scene stays on "Loading" (`allowedDevOrigins`). | Check `list_connected_browsers`; from omarchy run `ssh -N -R 3000:localhost:3000 pc` in the background, then open `http://localhost:3000` there. |
| The main PC clone's `node_modules` is empty | Seen 2026-12-08: the first `./wf land workflow-tooling-19` on the main PC was refused because `~/projects/neoApp/node_modules` was an empty directory (dated 11:14, the minute the `proto-art` builder ran `npm ci` in its own worktree; the cause was not looked into). | `npm ci` in `~/projects/neoApp` (over ssh: `ssh pc "zsh -lic 'cd ~/projects/neoApp && npm ci'"`), then land again. Check `ls node_modules` there before a landing. |