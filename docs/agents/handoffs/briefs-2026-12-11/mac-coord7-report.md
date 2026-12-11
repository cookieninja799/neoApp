# mac-coord7 report (Mac mini, `ai-server`, workspace `w6`, pane `w6:p15`)

Coordinator, Claude Opus (`claude-opus-5-5`), `supervised`. Brief: [coordinate-mac-7.md](coordinate-mac-7.md). Takes over from [mac-coord5-report.md](mac-coord5-report.md). Started 2026-12-11 about 10:45 EST.

Briefs: `/private/tmp/claude-501/s/415707889042/scratchpad/briefs/` on the Mac mini (lost on reboot), copied from `mac-coord5`'s, with its `retry-dispatch.sh` and `wait.sh` (60 lines).

## Tickets

| Ticket | Builder | Round | Commit | Spec review | Standards review | State |
|---|---|---|---|---|---|---|
| 29 | `wt29`, Opus, `w6:pW`, lane C, worktree `~/projects/neoApp-workflow-tooling-29` | fix 2 | `d78ce49` (round 1 `fc618f5`) | round 2: 3 minor, none blocking | round 2: 2 minor, none blocking | fix round 2 sent |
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
- 10:53 EST: `DONE standards-review wt29-std2: 2 minor findings (stale placement wording, a duplicated pane-list call), none blocking`. (1) Same wording as the spec review's (1), `:714` and `:1823`. (2) `splitInChiefsTab` (`:1106`) parses `herdr pane list` itself; `panesInWorkspace` (`:993`) does that. Every mutation caught (caller ignored, caller used from a lane tab, tab numbers ignored, `claude-opus-3`, `opus-mini`, two-digit major). Unseen names fail closed (`claude-mythos-6`, typos, `claude-opus-10`); `claude-opus-6`..`9-9` and any one-digit Fable pass; `claude-opus-5-20261001` passes but `claude-opus-5-5-20261001` is refused. `./wf check` 858, known build failure; selftest 3 known. Scratch delete refused (under "Waits on the user"). Pane closed.
- 10:54 EST: zero blocking, but both reviews flag a refusal message that now says the wrong thing, so fix round 2 sent to `wt29` (`--resume`, Opus, `…/briefs/wt29-fix2.md`): the wording, skip lane tabs (refuse if only lanes are left), reuse `panesInWorkspace`. Opus floor left as is. Fix rounds: 2 of 6.
- 10:55 EST: `DONE builder workflow-tooling-29: fix round 2 committed at a1b4829 on workflow-tooling-29, all three findings fixed, selftest 3 known failures (ticket 30), ./wf check green but build (known Mac mini worktree failure)`.
- 10:56 EST: `wt29-spec3` (Sonnet) `prompted` first try, `w6:p19`, moved into lane C; same-provider line as above. Briefs `wt29-spec3.md`, `wt29-std3.md` review only `a1b4829`.
- 10:56 EST: `DONE spec-review wt29-spec3: 1 finding (minor, a stale placement comment in dispatch.mjs); round 2's points are answered`. `dispatch.mjs:16-18` still says other roles split right of the caller in the chiefs' tab. Lane tabs dropped before the lowest number is taken, refusal when only lanes remain (`dispatch-core.ts:1097-1119`), tested; `panesInWorkspace` reused (`:1122`). `--lane A` dry run (exit 2): "--lane places builder panes only; a coordinator pane goes in the chiefs' tab, the workspace's first tab that is not a lane, wherever dispatch runs from". `./wf check` 858/858, known build failure; selftest 3 known. Pane closed.
- 10:57 EST: `wt29-std3` (Sonnet) `prompted` first try, `w6:p1A`, moved into lane C; same-provider line as above.
- 10:58 EST: `DONE standards-review wt29-std3: 3 findings, all non-blocking judgement calls`. (1) `dispatch-core.ts:1113`: the lanes-only refusal comes after `git worktree add` and the trust slot but does not name `--cwd <worktree>` as other late refusals do (read, not run; a coordinator rarely takes `--worktree`). (2) `dispatch.mjs:16-18` stale (as the spec review's), and `herdr.md:14` lacks "that is not a lane". (3) `isLaneTabLabel` (`:1099`) repeats `matchesLaneTab`'s regex (`:573`). Mutation (lane filter dropped) caught by "skips a lane tab that has become the lowest-numbered, and refuses when every tab is a lane". `./wf check` 858, known build failure; selftest 3 known. Scratch delete refused. Pane closed.
- 10:59 EST: zero blocking; no further fix round. Sent `wt29` (`--resume`, Opus, `…/briefs/wt29-rebase.md`): a wording-only commit for (2), then rebase onto `origin/master`, `./wf check`, `./wf selftest`. (1) and (3) go under "To file".

## Waits on the user

None new. Carried: `mac-coord5`'s list. New scratch copies a reviewer could not delete (`wt29-std2`): `/private/tmp/claude-501/s/399010322706/scratchpad/mut`, `…/wt.tar`, `…/mutate.mjs`; and `/private/tmp/claude-501/s/151524971649/scratchpad/mut` (`wt29-std3`).

## Decided without the user

- 10:54 EST: a fix round 2 on 29 for non-blocking findings, since the `--lane` refusal for a coordinator would otherwise tell the reader the wrong tab. The Opus floor stays at Opus 5 and up plus Fable (Opus 4.x refused); the ticket and grant name no version, and refusing is the safe side.

## To file

- Workflow tooling (minor, from `wt29-std3`): `./wf dispatch coordinator`'s lanes-only refusal (`dispatch-core.ts:1113`) should name `--cwd <worktree>` when `--worktree` made one, as the other late refusals do; and `isLaneTabLabel` (`:1099`) and `matchesLaneTab` (`:573`) could share one pattern builder.

## Friction

- 10:50 EST: `wt29`'s pane is narrow (lane tab split), so its done line wraps at about 20 columns and `wait.sh` printed only `DONE builder workfl`. `wait.sh` now prints 15 lines after the match; read the pane when a line looks cut.

## Models that ran

- Coordinator: Claude Opus 5.5 (`claude-opus-5-5`).
- `wt29`: Claude Opus (builder row, `--model opus`).
