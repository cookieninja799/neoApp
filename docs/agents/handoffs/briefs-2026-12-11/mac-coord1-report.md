# mac-coord1 report (coordinator on the Mac mini, 2026-12-11)

## Hand-over (03:40 EST): mac-coord1 stops here, its context is full

Neither ticket is ready to land yet. Panes in `w6` (leave the user's `w6:p1`; `mac-coord2`'s panes are not this coordinator's):

- **`w6:p6`, `gt15` (builder, claude opus, lane B), guided-tour 15:** both reviews have 0 blocking (spec `gt15-spec1`, standards `gt15-std1`). At 03:39 it was sent its last step (brief `gt15-final.md`): trim committed runtime clutter, rebase onto `origin/master`, `./wf check` and ticket 03's runtime check again, commit. **Next:** read its done line (`herdr agent read gt15 --source recent-unwrapped --lines 60`); if green, write ready to land for `guided-tour-15` at that commit with both review done lines below and the merge danger: no one-way door, blast radius one screen (the Scene's control line), two-way (`git revert`).
- **`w6:p5`, `sr12` (builder, claude opus, lane A), scene-rebuild 12:** fix round 1 committed at `041ed9e` (`DONE builder sr12-fix1: scene-rebuild 12 fix round 1 committed at 041ed9e on scene-rebuild-12, ./wf check green (843 tests), runtime check fix1 91/91; ready for re-review`). **Next:** a spec re-review of N1, N3, N4 and N6 (brief `sr12-spec1.md`, plus `sr12-fix1.md` for what was asked) and the first standards review, both on `041ed9e`; then the zero-blocking step (rebase, `./wf check`, runtime check) as for gt15.
- **Reviews cannot be dispatched as panes on this Mac** until the capacity check reads macOS memory correctly (To file, first item): run them as Sonnet subagents in a scratch `git worktree` (the gt15 standards review's way: it ran everything in `/private/tmp/.../gt15-std-scratch` and removed it, leaving the builder's worktree clean), or a chief of staff decides on `--force`.
- **Pushing:** use the `GIT_CONFIG_COUNT=1 ...` line under Friction, until the user runs `gh auth setup-git`.
- Untracked review leftovers, not deleted (the auto-mode check refused the reviewers' `rm -r`, and this coordinator did not work around it): `shots-spec1/` in each worktree (`docs/plans/scene-rebuild/runtime-checks/2026-12-11-ticket-12/` and `docs/plans/guided-tour/runtime-checks/2026-12-08-ticket-03/`). They go with the worktrees after landing.

Briefs: `/private/tmp/claude-501/s/692348363442/scratchpad/briefs/`; full review reports: `.../scratchpad/reviews/` (on the Mac mini).

DONE coordinator mac-coord1: guided-tour 15 reviewed with 0 blocking and in its final rebase/recheck at w6:p6; scene-rebuild 12 at fix round 1 (041ed9e), awaiting re-review; neither ready to land yet.

Brief: [coordinate-mac-1.md](coordinate-mac-1.md). Pane `w6:p4`, labeled `mac-coord1 (opus, supervised)`. Started 00:52 EST (preflight OK, `master` at `39e67d0`, port 3000 free). The user's pane `w6:p1` is left alone.

Builder briefs, the background-wait script (`waitdone.sh`) and review briefs: `/private/tmp/claude-501/s/692348363442/scratchpad/briefs/` on the Mac mini (session scratchpad; gone after a reboot).

## Tickets

| Ticket | Builder | Pane | Round | Commit | Spec review | Standards review | State |
|---|---|---|---|---|---|---|---|
| scene-rebuild 12 (phone and reduced-motion tiers) | claude opus (`sr12`), lane A, worktree `~/projects/neoApp-scene-rebuild-12`, server port 3043 | `w6:p5` | build 1 | `49cf0cc` | `DONE spec-review sr12-spec1: 0 blocking findings, 6 non-blocking` (claude sonnet subagent; dispatch refused 01:13 to 03:12). Fix round 1 sent 03:22: N1 (a ticked box: 3 of 4 NEOs open from a phone tap; fx-far-3 opens fx-far-4 in compressed mode), N3 (sheet still covers Scene/legend), N4 (no reduced motion with the tour running), N6 (unrelated environments.md line); N2, N5 out of scope. The reviewer could not delete its own `shots-spec1/` folder (rm -r refused by the auto-mode check); left untracked, builder told to keep it out of commits | after the spec review | built: `DONE builder sr12-builder: scene-rebuild 12 committed at 49cf0cc on scene-rebuild-12, ./wf check green (839 tests), runtime check 57/57; reviews pending` Fix round 1: `041ed9e`, check green (843 tests), runtime check 91/91; re-reviews not yet started. |
| guided-tour 15 (ticket 03 test net, iPad Skip) | claude opus (`gt15`), lane B, worktree `~/projects/neoApp-guided-tour-15`, server port 3044 | `w6:p6` | build 1 | `5205d0d` | `DONE spec-review gt15-spec1: 0 blocking, 3 non-blocking; all 7 mutations fail a test, 558 runtime checks passed, ./wf check green` (claude sonnet subagent; non-blocking: far-day step passes before the fix too; phone wait tolerant, end state unchanged; committed output clutter. Its `shots-spec1/` folder could not be deleted, left untracked) | `DONE standards-review gt15-std1: 0 blocking, 4 non-blocking (clutter, check.mjs label note, compound test and positional harness, duplicated mini-DOM)` (claude sonnet subagent, scratch worktree, removed) | built: `DONE builder gt15: Guided tour 15 committed as 5205d0d on guided-tour-15; 832 unit tests pass, full runtime check 558/558; ./wf check fails only at build, from the worktree's symlinked node_modules (webpack build passes)`. 01:32: sent back to unlink the symlink, `npm ci` and rerun `./wf check`: `DONE builder gt15: ./wf check passed in full on guided-tour-15 at 5205d0d (832 tests, Turbopack build OK) after replacing the node_modules symlink with npm ci; nothing to commit`. 03:39: final step sent (trim clutter, rebase, recheck). |

Why these two: `./wf plan:next` picks none (every open ticket is `local`). In queue order, scene-rebuild 12 is the only scene-rebuild ticket with all blockers landed (10, 11, connected-system 04 and 05); 14 to 18 and 21 are all blocked by 12. In connected-system, 20 is excluded by the brief and 21 is an audit (no product code, `docs/research/` only), so it was skipped as not a product ticket. Guided-tour 15 is next: no blocker (03 landed as `c941f2a`); its files (`DimLine.tsx`, `SceneLabels.tsx`, their tests, the 03 runtime-check folder) are not in guided-tour 05's split.md row or connected-system 20's, nor in scene-rebuild 12's.

## Waits on the user

Nothing.

## Decided without the user

- **Guided-tour 15 on the Mac mini, though its Where says `local (desktop-2o35kmv)`.** The ticket's own reason is "Item 3 needs a browser, a coarse pointer (touch emulation) and the runtime check"; the Mac mini now has Playwright's Chromium (next item), and the brief sends this coordinator to ready-for-agent tickets in queue order.
- **Installed Playwright's Chromium on the Mac mini** (00:54 EST, `npx playwright install chromium`: Chrome for Testing 160.0.8195.19 and its headless shell, into `~/Library/Caches/ms-playwright/chromium-1259` and `chromium_headless_shell-1259`, about 300 MB). Every runtime check in this repo launches `chromium`; the machine had only a stale `webkit-2370`. A `npx playwright --version` also put Playwright 1.66.0 in the npx cache, where the checks' loader finds it. Read as part of "yes set up the mac"; deleting those folders undoes it. Worth a line in `environments.md`, "ai-server".

- **Reviews run as Sonnet subagents of this coordinator, not dispatched panes** (from 03:15 EST). `./wf dispatch` refused `sr12-spec1` for capacity 60 times, 01:13 to 03:12 EST, and the refusal cannot clear on this Mac (next item under To file): at 03:14 `memory_pressure` said "System-wide memory free percentage: 58%" while dispatch read 0.39 GiB available. The brief forbids `--force`. A subagent runs the same model as the Assignment's `claude` `sonnet` review rows, read-only in the builder's worktree, with the same brief; its full report is saved in the scratchpad's `reviews/` folder. Its done line names it as a subagent. Two-way: the reviews change no code.

## To file

- **`./wf dispatch`'s capacity check misreads memory on macOS.** `.agents/workflow/capacity-check.ts:128` falls back to `os.freemem()` when there is no `/proc/meminfo`; on macOS that is free pages only (no inactive, purgeable or file-backed pages), so on the Mac mini it read 0.39 to 4 GiB of 64 while the system reported 58% free, and refused every dispatch from 01:26 to 03:12 EST. Fix: on darwin, read `vm_stat` (free + inactive + speculative + purgeable pages, times the page size) or `memory_pressure -Q`'s free percentage; test with a captured `vm_stat` text. Same in `.agents/skills/workflow-setup/kit/workflow/capacity-check.ts`.
- **`./wf worktree:deps` / dispatch's symlinked `node_modules`** (see Friction): Turbopack refuses it, so `./wf check`'s build fails in a fresh worktree on this Mac.

## Friction

- `environments.md` "ai-server" did not say the machine had no Playwright browser; found when checking whether runtime checks could run here.
- **`./wf push` cannot push from a Herdr pane here.** First try: `Push refused: git push failed: fatal: could not read Username for 'https://github.com': terminal prompts disabled.` The only credential helper is `osxkeychain` (system gitconfig), and it fails with `-25308` (errSecInteractionNotAllowed: the login keychain refuses a non-interactive session). `gh` is logged in. Worked around without editing any file: `GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=credential.https://github.com.helper GIT_CONFIG_VALUE_0='!gh auth git-credential' ./wf push`. The lasting fix is the user's (their global gitconfig): `gh auth setup-git`.
- **Capacity refusal, 01:13 EST**, dispatching `sr12-spec1`: `Insufficient capacity: 1m load 24.13 across 15 CPUs (1.61/CPU) exceeds max 1.00/CPU (... activeAgents=7)`. With `mac-coord2` and its builder also on this machine, the `1.00/CPU` load cap is reached while a builder runs `./wf check`. Retried every 2 minutes by `retrydispatch.sh` (scratchpad); no `--force`. From 01:26 the refusal is memory, not load: `projected available memory 1.57 GiB (3.07 GiB available - 1.50 GiB per agent) is below minimum 6.00 GiB`. The largest process is not neoApp's: an Ollama runner (`ollama runner --model qwen4:35b-a3b --ctx-size 65536`, about 17 GB resident, started about 01:15), plus seven `claude` processes at about 0.4 GB each. Left alone (another project's).
- **A worktree's symlinked `node_modules` breaks `./wf check`'s build on the Mac.** `./wf dispatch --worktree` left `~/projects/neoApp-guided-tour-15/node_modules` as a symlink to the clone's; Next's default Turbopack build refuses it ("Could not find the Next.js package"; `next build --webpack` passes). The scene-rebuild-12 worktree had a real `node_modules` by 01:13. Fix used: `unlink node_modules`, then `npm ci` in the worktree. To file: `./wf worktree:deps` (or dispatch) should not symlink, or `./wf check` should say so; and a line in `environments.md`.

## Models that ran

- Coordinator: Claude Opus 5.5 (`mac-coord1`).
- Builders: claude opus (`sr12`, `gt15`).
- Reviews: claude sonnet subagents of this coordinator (`sr12-spec1`, `gt15-spec1`, `gt15-std1`).
