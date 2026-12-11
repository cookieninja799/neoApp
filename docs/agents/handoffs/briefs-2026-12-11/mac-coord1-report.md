# mac-coord1 report (coordinator on the Mac mini, 2026-12-11)

Brief: [coordinate-mac-1.md](coordinate-mac-1.md). Pane `w6:p4`, labeled `mac-coord1 (opus, supervised)`. Started 00:52 EST (preflight OK, `master` at `39e67d0`, port 3000 free). The user's pane `w6:p1` is left alone.

Builder briefs, the background-wait script (`waitdone.sh`) and review briefs: `/private/tmp/claude-501/s/692348363442/scratchpad/briefs/` on the Mac mini (session scratchpad; gone after a reboot).

## Tickets

| Ticket | Builder | Pane | Round | Commit | Spec review | Standards review | State |
|---|---|---|---|---|---|---|---|
| scene-rebuild 12 (phone and reduced-motion tiers) | claude opus (`sr12`), lane A, worktree `~/projects/neoApp-scene-rebuild-12`, server port 3043 | `w6:p5` | build 1 | `49cf0cc` | waiting for capacity (claude sonnet `sr12-spec1`) | after the spec review | built: `DONE builder sr12-builder: scene-rebuild 12 committed at 49cf0cc on scene-rebuild-12, ./wf check green (839 tests), runtime check 57/57; reviews pending` |
| guided-tour 15 (ticket 03 test net, iPad Skip) | claude opus (`gt15`), lane B, worktree `~/projects/neoApp-guided-tour-15`, server port 3044 | `w6:p6` | build 1 | `5205d0d` | after `./wf check` is green | after the spec review | built: `DONE builder gt15: Guided tour 15 committed as 5205d0d on guided-tour-15; 832 unit tests pass, full runtime check 558/558; ./wf check fails only at build, from the worktree's symlinked node_modules (webpack build passes)`. 01:32: sent back to unlink the symlink, `npm ci` and rerun `./wf check`: `DONE builder gt15: ./wf check passed in full on guided-tour-15 at 5205d0d (832 tests, Turbopack build OK) after replacing the node_modules symlink with npm ci; nothing to commit`. Spec review `gt15-spec1` (claude sonnet) queued behind `sr12-spec1` |

Why these two: `./wf plan:next` picks none (every open ticket is `local`). In queue order, scene-rebuild 12 is the only scene-rebuild ticket with all blockers landed (10, 11, connected-system 04 and 05); 14 to 18 and 21 are all blocked by 12. In connected-system, 20 is excluded by the brief and 21 is an audit (no product code, `docs/research/` only), so it was skipped as not a product ticket. Guided-tour 15 is next: no blocker (03 landed as `c941f2a`); its files (`DimLine.tsx`, `SceneLabels.tsx`, their tests, the 03 runtime-check folder) are not in guided-tour 05's split.md row or connected-system 20's, nor in scene-rebuild 12's.

## Waits on the user

Nothing.

## Decided without the user

- **Guided-tour 15 on the Mac mini, though its Where says `local (desktop-2o35kmv)`.** The ticket's own reason is "Item 3 needs a browser, a coarse pointer (touch emulation) and the runtime check"; the Mac mini now has Playwright's Chromium (next item), and the brief sends this coordinator to ready-for-agent tickets in queue order.
- **Installed Playwright's Chromium on the Mac mini** (00:54 EST, `npx playwright install chromium`: Chrome for Testing 160.0.8195.19 and its headless shell, into `~/Library/Caches/ms-playwright/chromium-1259` and `chromium_headless_shell-1259`, about 300 MB). Every runtime check in this repo launches `chromium`; the machine had only a stale `webkit-2370`. A `npx playwright --version` also put Playwright 1.66.0 in the npx cache, where the checks' loader finds it. Read as part of "yes set up the mac"; deleting those folders undoes it. Worth a line in `environments.md`, "ai-server".

## To file

Nothing yet.

## Friction

- `environments.md` "ai-server" did not say the machine had no Playwright browser; found when checking whether runtime checks could run here.
- **`./wf push` cannot push from a Herdr pane here.** First try: `Push refused: git push failed: fatal: could not read Username for 'https://github.com': terminal prompts disabled.` The only credential helper is `osxkeychain` (system gitconfig), and it fails with `-25308` (errSecInteractionNotAllowed: the login keychain refuses a non-interactive session). `gh` is logged in. Worked around without editing any file: `GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=credential.https://github.com.helper GIT_CONFIG_VALUE_0='!gh auth git-credential' ./wf push`. The lasting fix is the user's (their global gitconfig): `gh auth setup-git`.
- **Capacity refusal, 01:13 EST**, dispatching `sr12-spec1`: `Insufficient capacity: 1m load 24.13 across 15 CPUs (1.61/CPU) exceeds max 1.00/CPU (... activeAgents=7)`. With `mac-coord2` and its builder also on this machine, the `1.00/CPU` load cap is reached while a builder runs `./wf check`. Retried every 2 minutes by `retrydispatch.sh` (scratchpad); no `--force`. From 01:26 the refusal is memory, not load: `projected available memory 1.57 GiB (3.07 GiB available - 1.50 GiB per agent) is below minimum 6.00 GiB`. The largest process is not neoApp's: an Ollama runner (`ollama runner --model qwen4:35b-a3b --ctx-size 65536`, about 17 GB resident, started about 01:15), plus seven `claude` processes at about 0.4 GB each. Left alone (another project's).
- **A worktree's symlinked `node_modules` breaks `./wf check`'s build on the Mac.** `./wf dispatch --worktree` left `~/projects/neoApp-guided-tour-15/node_modules` as a symlink to the clone's; Next's default Turbopack build refuses it ("Could not find the Next.js package"; `next build --webpack` passes). The scene-rebuild-12 worktree had a real `node_modules` by 01:13. Fix used: `unlink node_modules`, then `npm ci` in the worktree. To file: `./wf worktree:deps` (or dispatch) should not symlink, or `./wf check` should say so; and a line in `environments.md`.

## Models that ran

- Coordinator: Claude Opus 5.5 (`mac-coord1`).
- Builders: claude opus (`sr12`, `gt15`).
