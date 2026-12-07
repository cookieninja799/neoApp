# Resume ticket 04 (connected-system), written 2026-12-06 by the first 04 Coordinator

The laptop lost its network, so this coordinator stopped mid-way. Read every pane before trusting any of it (`herdr agent list`, `herdr agent read <name> --source recent-unwrapped --lines 70`). Ticket 04 is not a one-way door as far as found (no deploy, key, secret or history change; `git revert` undoes it). Not landed.

## Verified, per pane (all on the main PC, Herdr workspace `wK`)

- `cs04` (`wK:p13`, Claude Sonnet, worktree `~/projects/neoApp-connected-system-04`, branch `connected-system-04` at `d6814d3`, based on `98df5d3`): idle, done line `DONE builder cs04: ticket 04 committed d6814d3 ... ./wf check green (174 tests)`. A stray unsent "start the reviews" is in its input box (nobody typed it). Worktree clean. Nothing sent to it yet.
- `cs04-spec` (`wK:p1J`, agy `gemini-4-hydrogen-medium`, worktree `~/projects/neoApp-cs04-review-spec`): idle, done, passes, no findings. Findings on `master`: `docs/agents/handoffs/briefs-2026-12-06/review-cs04-spec-findings.md`.
- `cs04-std` (`wK:p1K`, same model, worktree `~/projects/neoApp-cs04-review-std`): idle, done: `DONE standards-review cs04-standards: 0 blocking, 4 non-blocking`. Findings copied to the main checkout and committed on `master` (`docs/agents/handoffs/briefs-2026-12-06/review-cs04-standards-findings.md`, pushed, `a2a3198`). The four: duplicated `TagBadge` (SceneLegend/SceneLoader), unused `SCENE_LEGEND_DRAWN` and `values.ts` exports, uncached per-frame DOM writes in `EarthPip.tsx`, `origin` mutated in place in `EarthPip.tsx`. All judgement calls, none cites a written rule.

## Done

- Standards findings collected, committed, pushed.
- Browser check at 1280x800 and 390x844, both fixture days (`?fixture=far|close`), headless Chromium with SwiftShader, dev server on the branch. Results: no console errors in any of the four; `logarithmicDepthBuffer` true, near 0.05, far 1000000; the legend shows the true-proportion line tagged DRAWN; the Earth pip label "Earth, a pip smaller than a pixel at this scale" shows on all four. The fixtures hold 4 NEOs (the page header says "5 NEOs", the real day, not the fixture): all 4 markers projected inside the viewport on all four runs and are visible in the screenshots; none lost. Earth is a pip by design at this framing (not a defect). Moon ring is visible on the close day (small ellipse) and sub-pixel on the far day. The Next dev badge sits over the legend's first row at phone width (dev only). Screenshots (on the main PC, not committed): `~/rc-cs04/shots/{desktop,phone}-{far,close}.png`; script `~/rc-cs04/rc.mjs` (copy of `rc.mjs` from ticket 11's pattern, with `node_modules` symlinked to `~/projects/lifting/LiftingApp/node_modules` for `playwright-core`; run `cd ~/rc-cs04 && node rc.mjs`). Commit the screenshots and script to `docs/plans/connected-system/runtime-checks/2026-12-06-ticket-04/` with the landing.
- A dev server is RUNNING on the main PC: `npx next dev -p 3040` in `~/projects/neoApp-connected-system-04`, log `/tmp/cs04-dev.log`. Stop it before landing (`ss -ltnp | grep 3040`, kill that node). Port 3001 is another project's: leave it.

## Decided without the user

- No fix round for the 4 non-blocking standards findings (judgement calls, no written rule; two sit outside ticket 04's owned files), so no agy re-review. Reconsider if you disagree; the `EarthPip.tsx` ones are in the owned files and cheap.
- Update round NOT written to the PC and NOT sent. Its content: rebase `connected-system-04` onto `origin/master`, run `./wf check`, report, do not push/land. Recreate it (a short brief file on the main PC) and send with `./wf dispatch --resume cs04 builder <brief>`. First clear the stray text in cs04's input box (`herdr pane send-keys wK:p13 ...` ctrl-u), then confirm it took the prompt.

## Friction

- On omarchy a hook refuses chained commands, even inside an `ssh pc "..."` string: `PreToolUse:Bash hook error: One command per call.`. Pipes to `grep` fail too; use `2>/dev/null`.
- On the main PC `./wf pull` refused: `Pull refused: master has diverged from origin/master`. Fixed with `git pull --rebase origin master` then `./wf push` (pushed `a2a3198`).
- `~/rc-cs11` from ticket 11 no longer exists on the main PC; `playwright-core` was found only in `~/projects/lifting/LiftingApp/node_modules`.

## Exact next step

1. Stop the dev server on port 3040.
2. Send cs04 the rebase brief (above) with `./wf dispatch --resume cs04 builder <brief>`; wait; read the pane for the done line; confirm `./wf check` green.
3. Run `./wf baseline` as before (`/tmp/baseline04.sh` on the main PC, if it still exists) so the new tests are seen failing on `master`.
4. Commit the screenshots and `rc.mjs` under `docs/plans/connected-system/runtime-checks/2026-12-06-ticket-04/` from the main checkout.
5. `./wf land connected-system-04` from the main checkout.
6. RUNS.md entry (Models line: builder Claude Sonnet; spec and standards reviews `agy gemini-4-hydrogen-medium`, Hydrogen Medium, Google reading an Anthropic build; coordinator Claude), ticket 04 status `done` and checkboxes, spec table row, trust-ladder tally for the agy rows.
7. Notes (not fixes): on ticket 04's Comments, `MOON_ORBIT_LABEL` in `src/lib/neo/overlay.ts` still reads "to scale of nothing else" and is now wrong beside the true-proportion line (visible in the screenshots), and `SCENE_LEGEND_DRAWN` there is unused; on ticket 08, add log-depth shader chunks to any custom shader (the Earth is a standard material today); on 04, phone frame rate 22.3 fps (far) and 17.4 fps (close) in software GL, not a real phone.
8. Close panes `cs04`, `cs04-spec`, `cs04-std`; remove the 3 worktrees and branches (`connected-system-04`, `cs04-review-spec`, `cs04-review-std`).
9. No Antigravity Neon builder until at least 21:10 EST (`docs/agents/wiki/agy-builder-pause-2026-12-06.md`); `cs04` is Sonnet, so use it for fix rounds.
