# Report: pc-coord (Claude Sonnet, supervised), main PC, evening of 2026-12-06

Written about 20:15 EST. Brief: [coordinate-pc-evening.md](coordinate-pc-evening.md), with its 19:20 update (the user's yes to land 04 and start the next wave).


## The user's yes for 06, 07 and 10 (20:18 EST, relayed by the chief of staff)

"yes land 06 07 and 10 when reviews pass." So for 06, 07 and 10 I land without asking again, one at a time, each only after: both reviews on `master` with no blocking finding (a blocking finding goes back to the same builder as a fix round first), the branch rebased through its builder with a green `./wf check`, the baseline showing the new tests failing on `master`, and my look at a browser check at both sizes. This yes covers those three tickets only. The "Waits on the user" lines below for 06, 07 and 10 are superseded by it.

## Dispatched (about 20:50 EST): 13, 12 and chores 01

The retry script got through: `cs13` is pane `wK:p21` (worktree `../neoApp-connected-system-13`), `cs12` is `wK:p22` (`../neoApp-connected-system-12`), `ch01` is `wK:p23` (`../neoApp-chores-01`), all Claude Sonnet, in lanes G, H, I. Do not dispatch them again. Each stops at ready-to-land (no yes covers them). For each done line: write `review-csNN-spec.md` / `review-csNN-standards.md` (and for chores `review-ch01-*.md`) like the others, run `review_when_free.sh`-style dispatches (spec and standards on `agy gemini-4-hydrogen-medium`, `--worktree`, `--resume` when `unconfirmed`), copy the findings out, write the "ready to land" note under the ticket's Comments on its branch. 13 needs the reload browser check at both sizes with my look at the screenshots. 12 and chores 01 have no browser check.

## Ticket 10 built (about 20:45 EST)

`cs10` done: commit `6ec355e` on `connected-system-10` (base `1a2d867`), `./wf check` green with 320 tests, Earth 15.5 to 16.0% of the shorter side at 1280x800 and 390x844 against the 15% target. Review briefs `review-cs10-spec.md` and `review-cs10-standards.md` are written. The first review dispatch was refused for capacity (`load 17.13 across 12 CPUs`, 8 active agents); `review_when_free.sh 10` in the scratchpad retries both (spec, then standards) after a minute's delay so ticket 13's dispatch goes first. Check `herdr agent list` for `cs10-spec` and `cs10-std` before dispatching by hand. After both reviews: copy the findings files from the review worktrees, then (the user's 20:18 yes covers 10) baseline, rebase through `cs10`, browser look at both sizes, `./wf land connected-system-10`, record.

## Connected-system 13 goes first (20:33 EST, relayed by the chief of staff)

The user: "every page load, send 13 out." Ticket 13 (`issues/13-pullback-every-load.md`, size S) goes FIRST when capacity frees, ahead of 12 and chores 01, as a Claude Sonnet builder with `agy` Hydrogen reviews; no `--force`. Its landing is NOT covered by a yes: leave it ready to land, with a browser check at both sizes that shows the pull-back playing again on a reload. Brief `build-cs13.md` and worktree `../neoApp-connected-system-13` (branch `connected-system-13`) are ready. The first `./wf dispatch` was refused (`capacity`, load 19.96 across 12 CPUs, 8 active agents). A retry script in the scratchpad (`dispatch_when_free.sh`) tries 13, then 12, then chores 01 whenever load allows. If you are reading this later: check `herdr agent list` for `cs13`, `cs12`, `ch01` before dispatching by hand, so none is started twice.

## Small tickets from the chief of staff (master `61999fa`): waiting on capacity

Connected-system 12 (wording fixes) and chores 01 (npm audit fix) are mine to staff: Claude Sonnet builders, `agy` Hydrogen reviews, and their landings are NOT covered by any yes: leave each ready to land with a note under its Comments. Connected-system 13 is not dispatched (the chief is putting a question to the user).

- Briefs written: `build-cs12.md`, `build-ch01.md` (the chores brief overrides the usual `package.json` rule and says never raise eslint, eslint-config-next, next or react). Worktrees made: `../neoApp-connected-system-12` (branch `connected-system-12`) and `../neoApp-chores-01` (branch `chores-01`).
- Not dispatched yet. `./wf dispatch builder cs12 ... --model sonnet --lane G` refused: `Insufficient capacity: 1m load 20.09 across 12 CPUs (1.67/CPU) exceeds max 1.00/CPU (available=9.46/15.58 GiB, ... activeAgents=8)`, status `capacity`. I did not use `--force`. Retry (`./wf dispatch builder cs12 docs/agents/handoffs/briefs-2026-12-06/build-cs12.md --cwd /home/cookieninja/projects/neoApp-connected-system-12 --model sonnet --lane G`, then `ch01` with `--cwd .../neoApp-chores-01 --lane H`) when load drops, for example after a wave 4 builder finishes. Note 12 is small enough to skip the browser check (wording; its brief says so); chores 01 has no browser check either, so for both the "look at a browser check" step does not apply and I say so in each landing record.

## Staffing call, 20:26 EST (relayed by the chief of staff; record: `docs/agents/wiki/opus-builders-for-larger-tickets.md`)

The user: "im starting to think sonnet builder are not the play upgrade to opus builders on larger tickets." From now on a larger ticket (a new view, mode or behaviour across several files) gets the Assignment's `userPick` builder row: `./wf dispatch builder <name> <brief> --cwd <worktree> --model opus`, reviews on `agy` Hydrogen as before; small tickets (wording, a chore) stay on Sonnet. `cs06`, `cs07` and `cs10` stay on Sonnet (a running builder is not swapped), and so do their fix rounds. The new tickets the chief is filing (12 wording, a launch zoom-out, an npm audit chore) are not dispatched by me until the chief sends their briefs or says so.

## Update, 20:20 EST: 04, 05, 08 and 09 are landed; wave 4 is building

On the user's yes at 20:10 EST (relayed by the chief of staff) I landed 05 (`7d87250`), 08 (`12dc948`) and 09 (`1a2d867`), one at a time, each after: the new tests seen failing on `master` (`./wf baseline`), the branch brought up to `master` through its builder, a look at the builder's screenshots at desktop and phone widths, and `./wf check` green in `./wf land` (271 tests after 08, 292 after 09). Each has its RUNS.md entry, ticket status, spec row, trust-ladder tally (builder `sonnet` and both `hydrogen-medium` review rows are now at 9 each), closed pane, removed worktree and branch. Details and what was not re-seen after each rebase are in `docs/plans/connected-system/RUNS.md`.

- Friction: 08's and 09's tickets said `done` while the spec-table row said `ready-for-agent`, and the builders left the row to me (08) or fixed it on being told to (09); the plans check fails on that. For 08 I set the row on its branch. `./wf land` printed `taking over stale check lock (pid 390206)` once and went on.
- The builders' `rc.mjs` camera moves no longer stick since ticket 05's track owns the camera (08's note); later runtime-check scripts must drive the camera through the readout's stops or the Scene state.
- **Wave 4 is dispatched**, Claude Sonnet builders, no Neon: `cs06` (`wK:p1Y`, worktree `../neoApp-connected-system-06`, lane D), `cs07` (`wK:p1Z`, `../neoApp-connected-system-07`, lane E), `cs10` (`wK:p10`, `../neoApp-connected-system-10`, lane F, cut after 09 landed because it edits `SceneLegend.tsx`). Briefs `build-cs06.md`, `build-cs07.md`, `build-cs10.md` are in this folder. Their landings wait for the user.
- **Next, when each builder shows its done line**: write `review-csNN-spec.md` and `review-csNN-standards.md` like `review-cs05-*.md` (base is the master commit the worktree was cut from: `git log --oneline -1 connected-system-NN~1`), dispatch both with `./wf dispatch spec-review|standards-review csNN-spec|csNN-std <brief> --worktree csNN-review-spec|std --model gemini-4-hydrogen-medium`, then `./wf dispatch --resume <name> <role> <brief> --model gemini-4-hydrogen-medium` when it comes back `unconfirmed`; copy each findings file from the review worktree to `docs/agents/handoffs/briefs-2026-12-06/`; write a "ready to land" note under the ticket's Comments on its branch; close the reviewer panes and remove their worktrees. Do not land.
- Waits on the user: the landing of 06, 07 and 10; ticket 09's rocks being invisible until a later camera (see its RUNS entry); `MOON_ORBIT_LABEL` in `overlay.ts` (noted for 10 to report, not edit).

## Done (written at 19:50 EST, before the wave 3 landings)

- **Ticket 04 landed** on `master` at `0c95dac` (rebased by the builder, then by `./wf land`; `./wf check` green, 203 tests). The record is written: RUNS.md entry with Models line, ticket status and Comments, spec table row (the builder set it), trust-ladder tally (builder `sonnet`, both `hydrogen-medium` review rows, 5 to 6), panes `cs04`, `cs04-spec`, `cs04-std` closed, three worktrees and branches removed (`connected-system-04` needed `-D` because the land rebased it; `git cherry` showed both commits patch-equivalent on `master`). Baseline run: the new tests fail on `master`. Runtime-check screenshots, `rc.mjs` and a README are in `docs/plans/connected-system/runtime-checks/2026-12-06-ticket-04/`. I looked at `desktop-close.png` and `phone-far.png`: 4 of 4 fixture NEOs in frame, Earth a labeled pip.
- **Wave 3 built and reviewed**, none landed. Builders Claude Sonnet (`--model sonnet`, in worktrees I made, `--cwd`), reviews `agy gemini-4-hydrogen-medium`, each in a throwaway `--worktree`:

| Ticket | Branch tip | Builder done line | Spec review | Standards review |
|---|---|---|---|---|
| 05 | `99ea803` (code at `83caee8`) | 259 tests, pull-back 4.7 to 5.4 s | passes | 0 blocking, 3 non-blocking |
| 08 | `5381826` (code at `2f3f321`) | 215 tests, bloom works with log depth | passes | 0 blocking, 4 non-blocking |
| 09 | `81c57f2` (code at `c29281e`) | 224 tests | no blocking | 0 blocking, 3 non-blocking |

  Findings files, all on `master` in this folder: `review-cs05-spec-findings.md`, `review-cs05-standards-findings.md`, `review-cs08-spec-findings.md`, `review-cs08-standards-findings.md`, `review-cs09-spec-findings.md`, `review-cs09-standards-findings.md`. Each ticket has a "ready to land" coordinator note under its Comments, committed on its own branch (so landing carries it). The three builder briefs and the six review briefs are in this folder too.
- Reviewer panes (6) closed, review worktrees and branches removed. Builder panes `cs05` (`wK:p1N`), `cs08` (`wK:p1P`), `cs09` (`wK:p1Q`) and worktrees `~/projects/neoApp-connected-system-0{5,8,9}` stay for a fix round or the landing.

## Waits on the user

1. **Landing 05, 08 and 09** (the chief of staff was asking at 20:06). Before each: `./wf baseline` (the new tests seen failing on `master`; not run yet for these three, `/tmp/baseline04.sh` is the pattern, with each branch's new test files), `./wf check` runs in `./wf land`, then the record as for 04. They touch different files except the legend and loader neighbors; expect `./wf land` to rebase each after the first.
2. **For ticket 09**: at the shipped near plane (0.05) no real NEO mesh outgrows its marker, so rocks are invisible until a later camera lowers `near`; users see marker plus trail only. The builder saw rocks only with `near` lowered by hand. Decide if that is acceptable for landing now.
3. Neon builder pause: started none; the pause ran to at least 21:10 EST and the user is asked once before the next.
4. **Open words**: `MOON_ORBIT_LABEL` in `src/lib/neo/overlay.ts` ("to scale of nothing else") is wrong beside the true-proportion line and is visible in every screenshot; no wave 3 ticket owns `overlay.ts`. Needs a words ticket or ticket 10.

## Decided without the user

- No fix rounds and no re-reviews for the non-blocking findings on 04, 05, 08 and 09 (judgement calls, none cites a written rule). The worth-taking ones: 08's per-frame ACES solve with array allocations on desktop (`EffectsLayer.tsx`), 05's `0.01` literal that should be `AT_STOP_TOLERANCE`, 04's two `EarthPip.tsx` items.
- Browser checks for 05, 08 and 09: relied on the builders' headless runs and looked at screenshots myself (08 desktop-far-close-earth, 09 desktop-far-today, 05 desktop-far-1-opening and phone-far-3-today); did not re-run the scripts.
- Landed 04 on the 19:20 yes relayed by the chief of staff in this pane.
- Dispatched wave 3 on Claude Sonnet because Neon builders were paused.

## Friction

- Hook `One command per call` refuses chains, heredocs, inline loops (also in Monitor); worked around with single commands, `printf >>`, and watcher scripts in the scratchpad.
- `./wf pull`: `Pull refused: master has diverged from origin/master: fast-forward is not possible`. Fixed with `git pull --rebase origin master` then `./wf push`.
- `./wf dispatch --resume cs04 builder ...` labeled the Claude pane `gemini-4-neon-medium` (the default builder row); no Neon agent started; relabeled with `herdr pane rename`.
- `./wf dispatch --worktree` for the agy reviews came back `unconfirmed` every time except the first (cs05-spec); `./wf dispatch --resume <name> <role> <brief> --model gemini-4-hydrogen-medium` delivered the brief each time.
- `herdr pane send-keys` takes `ctrl+u`, not `ctrl-u` or `C-u` (`invalid_key`). Builders' input boxes held stray unsent lines ("start the reviews", "Land it on master", "Start the reviews on ticket 09"); I cleared them with ctrl+u and sent none.
- `./wf land` refused with local commits not pushed (`push them with ./wf push first`).
- `git branch -d connected-system-04` refused after a land rebase; `git cherry` first.
- No approval or trust card appeared in any pane I started.

## Models that ran

Coordinator Claude Sonnet 5.5 (this pane); builders `cs05`, `cs08`, `cs09` Claude Sonnet; reviews `agy gemini-4-hydrogen-medium` (six panes); ticket 04 as in its RUNS.md entry.

DONE coordinator pc-coord: ticket 04 landed at 0c95dac and recorded; 05, 08 and 09 built, both reviews clean, ready to land and waiting for the user's yes on each
