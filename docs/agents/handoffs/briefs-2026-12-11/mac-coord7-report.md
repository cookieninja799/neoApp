# mac-coord7 report (Mac mini, `ai-server`, workspace `w6`, pane `w6:p15`)

Coordinator, Claude Opus (`claude-opus-5-5`), `supervised`. Brief: [coordinate-mac-7.md](coordinate-mac-7.md). Takes over from [mac-coord5-report.md](mac-coord5-report.md). Started 2026-12-11 about 10:45 EST.

Briefs: `/private/tmp/claude-501/s/415707889042/scratchpad/briefs/` on the Mac mini (lost on reboot), copied from `mac-coord5`'s, with its `retry-dispatch.sh` and `wait.sh` (60 lines).

## Tickets

| Ticket | Builder | Round | Commit | Spec review | Standards review | State |
|---|---|---|---|---|---|---|
| 29 | `wt29`, Opus, `w6:pW`, lane C, worktree `~/projects/neoApp-workflow-tooling-29` | fix 1 | `d78ce49` (round 1 `fc618f5`) | round 1: 2 low; round 2 running | round 1: 2 judgement calls | round-2 reviews |
| 30 | Opus (to come) | | | | | waits on 29 |
| 32 | Opus (to come) | | | | | waits on 30 |
| 31 | Opus (to come) | | | | | waits on 32 |

## Ready to land

None yet.

## Log

- About 10:45 EST: preflight OK, pulled to `da57eb8`. Pane labelled. `w6` panes as the brief says; `wt29` (`w6:pW`) idle.
- About 10:46 EST: fix round 1 sent to `wt29` (`--resume`, Opus, `…/briefs/wt29-fix1.md`): `prompted`, working. Fix rounds: 1 of 6.
- 10:50 EST: `DONE builder workflow-tooling-29: fix round 1 committed at d78ce49 on workflow-tooling-29, all four findings fixed, selftest 3 known failures (ticket 30), ./wf check green but build (known Mac mini worktree failure), live probe landed in tab 1 on Opus`.
- About 10:52 EST: `wt29-spec2` (Sonnet) `prompted` first try, `w6:p17`, moved into lane C (`w6:t8`). Same-provider line as `mac-coord5`'s (Gemini rows paused to 2026-12-13 00:16, Grok out of usage). Brief `…/briefs/wt29-spec2.md` reviews only `d78ce49`.
- 10:51 EST: `DONE spec-review wt29-spec2: 3 minor findings, none blocking; all four round-1 findings are answered`. (1) `dispatch-core.ts:714`: the `--lane` refusal still says the chiefs' tab is "the one dispatch runs from"; it is now the first tab; the comment at `:1823` is stale too. (2) `:1103` takes the lowest-numbered tab without checking its label, so if the first tab was closed a coordinator could land in a lane (ticket item 3: "not in a lane"). (3) Not asked for: the floor now refuses Opus 4.x (`claude-opus-4-1`); ticket and grant set no version; recorded in Comments. Dry runs: `--model claude-opus-3` refused naming the grant (exit 2); `--model opus` passes. `./wf check` 858 tests, known build failure; selftest only the 3 known. Pane closed.
- 10:52 EST: `wt29-std2` (Sonnet) `prompted` first try, `w6:p18`, moved into lane C; same-provider line as above, with `standards-review`.

## Waits on the user

None new. Carried: `mac-coord5`'s list.

## Decided without the user

None yet.

## To file

None yet.

## Friction

- 10:50 EST: `wt29`'s pane is narrow (lane tab split), so its done line wraps at about 20 columns and `wait.sh` printed only `DONE builder workfl`. `wait.sh` now prints 15 lines after the match; read the pane when a line looks cut.

## Models that ran

- Coordinator: Claude Opus 5.5 (`claude-opus-5-5`).
- `wt29`: Claude Opus (builder row, `--model opus`).
