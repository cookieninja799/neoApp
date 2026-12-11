# mac-coord8 report (Mac mini, `ai-server`, workspace `w6`, pane `w6:p1E`)

Coordinator, Claude Opus (`claude-opus-5-5`), `supervised`. Brief: [coordinate-mac-8.md](coordinate-mac-8.md). Takes over [mac-coord7-report.md](mac-coord7-report.md) (workflow-tooling 30, 32, 31) and [mac-coord6-report.md](mac-coord6-report.md) (guided-tour 24, held). Started 2026-12-11 about 11:20 EST.

Briefs, `retry-dispatch.sh`, `wait.sh`: `/private/tmp/claude-501/s/828006073717/scratchpad/` on the Mac mini (lost on reboot), copied from `mac-coord7`'s; builder briefs renamed to `mac-coord8`.

## Tickets

| Ticket | Builder | Round | Commit | Spec review | Standards review | State |
|---|---|---|---|---|---|---|
| workflow-tooling 30 | `wt30`, Opus, `w6:p1B`, lane C, `~/projects/neoApp-workflow-tooling-30` | fix 1 | `ecf3f94` | round 2: none | round 2 running (`wt30-std2`, `w6:p1G`) | in review |
| workflow-tooling 32 | Opus (to come) | | | | | waits on 30 |
| workflow-tooling 31 | Opus (to come) | | | | | waits on 32 |
| guided-tour 24 | `gt24`, Sonnet, `w6:p14`, lane A, `~/projects/neoApp-guided-tour-24` | build 1 | `6724bd9` | | | held: the user's answer and connected-system 20 landing |

## Log

- About 11:20 EST: preflight OK, `./wf pull` at `b378295`. Pane labelled.
- About 11:21 EST: `wt30-spec2` (Sonnet) `prompted` first try, `w6:p1F`, moved into lane C (`w6:t8`). Same-provider line: "same-provider review: sonnet reviews a build from its own provider (anthropic) because every other provider's spec-review row is paused or out of usage (paused: [2] gemini-4-hydrogen-low until 2026-12-13T00:16:00-05:00, [3] gemini-4-hydrogen-medium until 2026-12-13T00:16:00-05:00; out of usage: [4] grok-4.7)".
- About 11:23 EST: cleanup. Worktrees removed: `neoApp-guided-tour-26`, `neoApp-guided-tour-27`, `neoApp-workflow-tooling-29`. Branches deleted (`git cherry origin/master` all `-`): `guided-tour-27`, `workflow-tooling-29`. Panes closed: `w6:p0` (gt26), `w6:pZ` (gt27), `w6:p5` (sr12). Kept: branch `guided-tour-26` (one commit, `6c7b360`, shows `+` under `git cherry`: it landed as `8950a5d` after a rebase, so not patch-equal); worktree `neoApp-scene-rebuild-12`, which holds untracked reviewer screenshots (`docs/plans/scene-rebuild/runtime-checks/2026-12-11-ticket-12/shots-spec1/`) that never landed; `neoApp-workflow-tooling-25` and `-26` (not named in my brief).
- 11:25 EST: `DONE spec-review wt30-spec2: none`. All four round-1 points hold: the `workflow` step now needs `^wf selftest: [1-9]\d* tests passed, 0 failed$` in its output (`config.json:32`, `check-summary.ts:74`), so a silent exit 0 fails, and `./wf selftest` fails when no test ran (tested: empty output, 0 passed, 1 failed); `pre-commit.mjs` ignores the proof rule, harmless while `workflow` is not a pre-commit step. Both `git init -b` calls in `preflight.test.ts` are now `git init` + `git symbolic-ref`, none left in the kit's tests; fix stays in tests, logged as `Decided without the user:`. Both comments now true. Comments say plainly nothing ran on the main PC and `./wf selftest` still needs a run there. Selftest 894/0; `./wf check` all but the known build failure. Pane closed.
- 11:26 EST: `wt30-std2` (Sonnet) `prompted` first try, `w6:p1G`, moved into lane C; same-provider line as above, with `standards-review`.

## Waits on the user

None new. Carried: `mac-coord7`'s and `mac-coord6`'s lists (guided-tour 24's camera layout question is there).

## Decided without the user

## To file

## Friction

## Models that ran

- Coordinator: Claude Opus 5.5 (`claude-opus-5-5`).
- `wt30-spec2`: Claude Sonnet (review row 1, `--model sonnet`), same-provider review.
