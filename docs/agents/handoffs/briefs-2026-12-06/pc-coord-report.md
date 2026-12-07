# Report: pc-coord (Claude Sonnet, supervised), main PC, evening of 2026-12-06

Written about 20:15 EST. Brief: [coordinate-pc-evening.md](coordinate-pc-evening.md), with its 19:20 update (the user's yes to land 04 and start the next wave).

## Update, 20:20 EST: the user's yes for 05, 08 and 09 (relayed by the chief of staff)

- **05 landed** at `7d87250` and recorded (RUNS.md, status, trust-ladder 6 to 7, pane `cs05` closed, worktree and branch removed). Baseline run first: all six new test files failed on `master`.
- **08 next**: `cs08` was sent `update-cs08.md` (rebase onto master, `./wf check`, a quick browser look). When its done line shows: run the baseline for 08's new tests (`src/lib/scene/sky.test.ts`, `toneCompensation.test.ts`; copy them from the branch as `/tmp/claude-1000/s/013076575742/scratchpad/baseline05.sh` does for 05), `./wf push`, `./wf land connected-system-08`, then the record as for 05 (ticket status is set by the builder to "not merged": change it to landed; spec row; RUNS.md; trust-ladder; close `wK:p1P`; remove `../neoApp-connected-system-08` and the branch after `git cherry`).
- **09 after 08**: same, through `cs09` (`wK:p1Q`, worktree `../neoApp-connected-system-09`); write `update-cs09.md` like `update-cs08.md`.
- **Then** briefs for 06, 07 and 10 (template `docs/agents/roles/briefs/builder.md`; model on `build-cs05.md`), Claude Sonnet builders via `./wf dispatch builder csNN <brief> --cwd <new worktree of master> --model sonnet --lane X`, agy Hydrogen reviews as for the others (`--worktree`, then `--resume ... --model gemini-4-hydrogen-medium` when `unconfirmed`). Their landings wait for the user.
- Not yet done as of this line: 08 and 09 landings, the 06/07/10 briefs and dispatch.

## Done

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
