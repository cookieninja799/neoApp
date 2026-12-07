# Report: pc-coord2 (Claude Sonnet, supervised), main PC, night of 2026-12-06

Brief: [coordinate-pc-night.md](coordinate-pc-night.md). Takes over from `pc-coord` ([pc-coord-report.md](pc-coord-report.md)). Pane `wK:p2E`. Written about 21:08 EST.

## The user's calls, relayed by the chief of staff (after 21:08 EST)

1. **"yes land 13 when reviews pass."** 13 is now covered like 06, 07, 10, 12 and chores 01: land it only after both reviews are on `master` with no blocking finding (a blocking finding goes back to `cs13` first), the branch rebased through its builder with a green `./wf check`, the baseline seen, and the coordinator's own look at the reload browser check at 1280x800 and 390x844 showing the pull-back playing again on a reload. 14, 15, 16 and 17 are still NOT covered: ready to land, then stop.
2. **"Leave the rung alone."** No promotion proposal for the `hydrogen-medium` review rows tonight; keep the tally only. (This replaces the promotion line under "Waits on the user" below.)

## HAND-OVER (21:08 EST): my context passed 150k; a fresh coordinator takes over from here

Scratchpad helpers (may be gone): `/tmp/claude-1000/s/927521492265/scratchpad/baseline0{6,7}.sh` (copy the branch's new test files onto `master` with `git show <branch>:<file>`, run vitest on them, inside `./wf baseline -- bash <script>`) and `wait_done.sh <agent>` (it can match an OLD done line still in the pane: check `herdr agent read <agent> --lines 12` first).

Recipe that worked for 10 and 07: copy findings to `master`; baseline; write `update-csNN.md` (copy `update-cs07.md`), `herdr pane send-keys <pane> ctrl+u`, `./wf dispatch --resume csNN builder <brief> --model sonnet`; on its done line look at its screenshots (Read the PNGs), `./wf push`, `./wf land connected-system-NN`, then RUNS.md entry with Models line, ticket `Status:` line, trust-ladder rows (builder `sonnet` and both `hydrogen-medium` rows, now 11 after 07) plus a log line, commit with `git commit -m ... -- <paths>` and `./wf push`, then `herdr pane close`, `git worktree remove`, `git cherry master <branch>`, `git branch -D <branch>`.

State now:
- **06**: baseline seen (three new test files fail on `master`). `cs06` (`wK:p1Y`) was sent `update-cs06.md` at 21:05 and was rebasing. Next: its done line, look at its screenshots under `runtime-checks/2026-12-06-ticket-06/after-rebase/` (1280x800 and 390x844), push, land, record. Reviews: spec 1 deviation (`sceneStore.playbackRate` not used; builder's reason holds, I judged it non-blocking), standards 0 blocking.
- **07**: **landed `32c104a`**; RUNS entry, ticket status and trust-ladder tally are written but the commit may be pending: check `git status`. Still to do: close `cs07` (`wK:p1Z`) and its two review panes `wK:p26` and `wK:p27`, `git worktree remove ../neoApp-connected-system-07`, the review worktrees `../neoApp-cs07-review-spec` and `-std` and their branches, then `git cherry` and `git branch -D connected-system-07`.
- **Review panes to close** (findings already copied to `master`): `cs06-spec` `wK:p2A`, `cs06-std` `wK:p2D`, `cs07-spec` `wK:p26`, `cs07-std` `wK:p27`, `cs12-spec` `wK:p2B`, `cs12-std` `wK:p28`, `ch01-spec` `wK:p2C`, `ch01-std` `wK:p29`; then their worktrees (`../neoApp-cs06-review-spec`, `-std`, and the same for cs07, cs12, ch01) and branches (`cs06-review-spec` and so on). Not yet done: closing them frees capacity.
- **12** (`cs12` `wK:p22`, built `f1977eb`): both reviews clean (0 blocking; non-blocking: `formatKilometers` unguarded). Next: baseline (new tests in `overlay.test.ts`, `copy.test.ts`, `terms.test.ts`, `readout.test.ts` fail on `master`), update brief, land, record. No browser check (wording).
- **chores 01** (`ch01` `wK:p23`, `a9a3d4a`): both reviews clean; the spec review named what was removed (27 transitive packages, mostly the `glob@10` tree dropped when `sucrase` went 3.35.0 to 3.35.1, nothing downgraded, `package.json` unchanged, all `resolved` hosts `registry.npmjs.org`). Non-blocking: its ticket Comments say `brace-expansion 2.1.8` where the lockfile has `5.1.2` under `typescript-estree`. No new test: say so in the record. Before landing, `./wf check` and the production build (both run in `./wf land`) must be green on the rebased branch.
- **13** (`cs13` `wK:p21`): was running its reload and reduced-motion browser checks at 20:59. Not covered by a yes: take it through both reviews to ready to land, write that under its `## Comments`, stop. Brief `build-cs13.md`.
- **14, 15, 16, 17**: not started, briefs not written. 14 needs 06, 07, 12 landed (07 is); 15 needs 07, 10, 13 (13 landed too); 16 needs 06, 07, 10, 12, 13; 17 needs 06, 07. Each to `./wf dispatch builder csNN <brief> --cwd <worktree cut from master after the blockers landed> --model opus --lane <X>`, briefs from `docs/agents/roles/briefs/builder.md` (model on `build-cs07.md`), reviews on `agy gemini-4-hydrogen-medium`. Landings not covered by a yes: stop at ready to land.

## Tickets

| Ticket | Built at | Reviews | Landed at or what blocks it |
|---|---|---|---|
| 10 compressed view | `6ec355e`, rebased `4e6e501` | 0 blocking, 0 blocking | **landed `ec54540`** (20:59 EST), recorded |
| 07 view from a NEO | `f224d6a`, rebased `82e50de` | spec passes; standards 0 blocking | **landed `32c104a`** (21:04 EST), recorded |
| 06 light ruler | `901927a` | spec 1 deviation (non-blocking), standards 0 blocking | rebase through `cs06` in progress, then land |
| 12 wording | `f1977eb` | 0 blocking, 0 blocking | baseline, then land |
| chores 01 | `a9a3d4a` | 0 blocking, 0 blocking | baseline (none: no new test), then land |
| 13 pull-back | building at last look | none | not covered: ready to land only |
| 14, 15, 16, 17 | not started | | after their blockers; Opus builders |

## Waits on the user

Nothing blocks me (21:08 EST). For the chief of staff to put to the user:
- ~~Promotion proposal for the `hydrogen-medium` rows~~: the user said to leave the rung alone; tally only.
- 07 landed with the HUD covering the rock's lower edge (about 8 percent on desktop, 15 percent on the phone), and ticket 10's Distances control highlights Compressed at a NEO view on the phone while the picture is in true proportion. The phone legend overlapping the stop buttons is ticket 16's.
- 13, 14, 15, 16 and 17 landings are not covered by a yes.

## Decided without the user

- **07 standards finding 1 does not block.** `docs/agents/standards.md` has only the spelling rule (checked 20:58 EST). A judgement call; recorded as a later cleanup. Same for 06's per-frame allocations and layout reads.
- **06 spec finding 1 does not block.** The ticket says to use `sceneStore.playbackRate`; the builder kept its own multiple because `trackController.ts` divides stop-to-stop move durations by it, so a light-speed multiple there would change those moves. The reasoning holds.
- Landed 07 although the builder reported the rock clipped by the HUD: I looked at the two far-day screenshots and the clipping is small; the ticket's in-frame requirement holds.
- Landed 10 with the phone legend overlapping the readout (ticket 16's).

## Friction

- The hook `One command per call` refuses chains (also `until ... do ... done`); a script in the scratchpad worked.
- `wait_done.sh` returned at once on 06 because the old `DONE builder cs06` line was still in the pane.
- Review findings sat in the review worktrees, not on `master`; seven files copied at `a4c7b59`.
- Two reads printed far too much (an agent list, a find over `~/projects`); narrower queries next time.
- `./wf baseline --help` is not a help flag: it ran `--help` as the command.

## Models that ran

Coordinator Claude Sonnet 5.5 (this pane). Builders `cs06`, `cs07`, `cs10`, `cs12`, `cs13`, `ch01` Claude Sonnet; reviews `agy gemini-4-hydrogen-medium`.

DONE coordinator pc-coord2: 10 and 07 landed (ec54540, 32c104a) and recorded; 06 rebasing, 12 and chores 01 reviewed clean and next; hand-over written at the top of this file
