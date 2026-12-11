# mac-coord7 report (Mac mini, `ai-server`, workspace `w6`, pane `w6:p15`)

Coordinator, Claude Opus (`claude-opus-5-5`), `supervised`. Brief: [coordinate-mac-7.md](coordinate-mac-7.md). Takes over from [mac-coord5-report.md](mac-coord5-report.md). Started 2026-12-11 about 10:45 EST.

Briefs: `/private/tmp/claude-501/s/415707889042/scratchpad/briefs/` on the Mac mini (lost on reboot), copied from `mac-coord5`'s, with its `retry-dispatch.sh` and `wait.sh` (60 lines).

## Hand-over (11:15 EST)

I stopped at about 151k tokens of context, at a phase boundary (30's fix round 1 done, round-2 reviews not sent).

- **29: landed** (`7405d8e`, `f61632a`, `810bee2`, `63c3559`).
- **30:** `wt30` (Opus, `w6:p1B`, lane C tab `w6:t8`, worktree `~/projects/neoApp-workflow-tooling-30`) committed fix round 1 at `ecf3f94`, rebased onto `origin/master` (29 there; one conflict, the spec table rows 29-30), selftest 894/894, `./wf check` all but the known build failure; idle. **Next:** round-2 reviews, already written, narrow to the fix commit, one at a time: `./wf dispatch spec-review wt30-spec2 /private/tmp/claude-501/s/415707889042/scratchpad/briefs/wt30-spec2.md --cwd /Users/macadmin/projects/neoApp-workflow-tooling-30 --model sonnet --builder-provider anthropic`, then `herdr pane move <pane> --tab w6:t8 --target-pane w6:p1B --split right --no-focus`, wait, read, close; then `standards-review wt30-std2` with `…/briefs/wt30-std2.md`. At zero blocking: ready to land, with this merge-danger line: **run `./wf selftest` on the main PC before landing** (once landed, `./wf check` runs the self-tests, and ticket 20 records main-PC failures; the fix made `git init -b` portable but could not run there). Fix rounds: 1 of 6.
- **Then 32, then 31**: `zsh /private/tmp/claude-501/s/415707889042/scratchpad/retry-dispatch.sh builder wtNN /private/tmp/claude-501/s/415707889042/scratchpad/briefs/wtNN-builder.md --worktree workflow-tooling-NN --model opus --lane C` (briefs already say `mac-coord7`; a successor edits the name). 32 builds on 30's branch if 30 has not landed. Review briefs: copy the shape of `wt30-spec1.md` / `wt30-std1.md` (the standards one must run the card's stub-checker test on any new check).
- **Waits:** `/private/tmp/claude-501/s/415707889042/scratchpad/wait.sh <agent>` in the background; it now prints 15 lines after the done line, since narrow lane panes wrap it. If the line still looks cut, `herdr agent read <agent> --source recent-unwrapped --lines 60`.
- **Open panes I started:** `w6:p1B` (`wt30`, idle). All reviewer panes closed; `wt29`'s pane closed (landed; its worktree `~/projects/neoApp-workflow-tooling-29` and branch remain for cleanup).

## Tickets

| Ticket | Builder | Round | Commit | Spec review | Standards review | State |
|---|---|---|---|---|---|---|
| 29 | `wt29`, Opus, `w6:pW`, lane C, worktree `~/projects/neoApp-workflow-tooling-29` | 3 | `92e22cb` (rebased) | round 3: 1 minor | round 3: 3 judgement calls | landed (`7405d8e`..`63c3559`) |
| 30 | `wt30`, Opus, `w6:p1B`, lane C, worktree `~/projects/neoApp-workflow-tooling-30` | fix 1 | `ecf3f94` (rebased; round 1 `1ff9fad`) | round 1: 1 (main PC gate) | round 1: 1 blocking (stub), 2 minor | round-2 reviews next (hand-over) |
| 32 | Opus (to come) | | | | | waits on 30 |
| 31 | Opus (to come) | | | | | waits on 32 |

## Ready to land

### Workflow tooling 29: `./wf dispatch coordinator` starts a coordinator on Opus

- **Branch** `workflow-tooling-29` at `92e22cb` (four commits: `601373c`, `82b2f60`, `2db1f1a`, `92e22cb`), rebased onto `origin/master` at `7fa206b` (26 there), no conflicts; master has moved since only by this report. Not pushed. Worktree `~/projects/neoApp-workflow-tooling-29`. Ticket Status: done on the branch.
- **Builder:** `DONE builder workflow-tooling-29: rebased onto origin/master, no conflicts, head 92e22cb (601373c, 82b2f60, 2db1f1a, 92e22cb), selftest 3 known failures (ticket 30), ./wf check green but build (known Mac mini worktree failure)`.
- **Reviews (Sonnet, same-provider):** round 3, `DONE spec-review wt29-spec3: 1 finding (minor, a stale placement comment in dispatch.mjs); round 2's points are answered`; `DONE standards-review wt29-std3: 3 findings, all non-blocking judgement calls`. The stale comment and `herdr.md:14` were fixed in the wording-only commit `92e22cb` (not reviewed: comment and doc text only). The other two are under "To file". Earlier rounds: 2 + 2 (round 1), 3 + 2 (round 2), all fixed.
- **Summary:** `./wf dispatch coordinator <name> <brief>` starts a coordinator pane on the coordinator row, labelled `<name>: coordinator (<model>, <rung>)`, in the workspace's first tab that is not a lane (beside the caller when the caller is in that tab), never a lane; `--lane` is refused for it. A model below Opus 5 is refused for the row and for `--row` / `--model`, naming the user's 2026-12-08 grant; `opus`, `claude-opus-5-x` and up, and `claude-fable-x` pass. `--help` and `herdr.md` say so.
- **Evidence:** dispatch tests (17 coordinator tests; every mutation the standards reviews made was caught). `./wf check`: plans, agents, typecheck, lint, tests (858) pass; build fails with the known Mac mini worktree error, the same on master. `./wf selftest`: only the 3 known failures (ticket 30). Live probe: a real `./wf dispatch coordinator probe …` came up `prompted` on Opus, in tab 1 (ticket Comments); dry runs refuse `--model sonnet`, `--model claude-opus-3` and `--lane A` (exit 2).
- **Merge danger:** none; no one-way door. Blast radius: `./wf dispatch` (the new role, plus a tab-list call in coordinator placement); other roles' placement unchanged. Revert undoes it.
- **Behaviour change to know:** Opus 4.x is refused as a coordinator (the floor is Opus 5 and up, and Fable); a future model name outside that pattern is refused until the pattern is updated (ticket Comments say how).
- **Land from another machine:** `./wf land` runs `./wf check`, whose build step fails in a worktree on the Mac mini.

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
- 10:59 EST: `wt29` done (line under "Ready to land"). 29 ready to land at `92e22cb`. `wt29` (`w6:pW`) left open, idle.
- 10:59 EST: `wt30` (Opus, `--worktree workflow-tooling-30 --lane C`) `prompted` on the first try, `w6:p1B`, tab "Lane C: workflow-tooling 30 (opus)". No capacity refusal, no `--force`. Brief `…/briefs/wt30-builder.md`.
- 11:04 EST: `DONE builder wt30: Workflow tooling 30 committed on workflow-tooling-30 at 1ff9fad, selftest 871/871 green, ./wf check runs it and passes every step but build (fails in a worktree on this Mac mini, same on master)`. `./wf check` about 16 s longer. Builder notes: ticket 13 asks for the same check step and is still `ready-for-agent` (left: the summary naming the failing file, its Removes line); the kit's copies of the tests (`.agents/skills/workflow-setup/kit/workflow/tests/`) untouched.
- 11:05 EST: `wt30-spec1` (Sonnet) `prompted` first try, `w6:p1C`, moved into `wt30`'s lane tab (`w6:t8`, shared with `wt29`); same-provider line as 29's. Closed `wt29` (`w6:pW`, idle, 29 ready to land) to give the lane room; its worktree stays.
- 11:06 EST: `DONE spec-review wt30-spec1: 1 finding (the new gate step likely fails ./wf check on the main PC, per ticket 20); the ticket's requirements are otherwise met`. `config.json:29-32` adds `./wf selftest` to every `./wf check`; ticket 20 (`needs-triage`) records 27 failing self-test names on the main PC (WSL2, git 2.25), mostly `git init -b` (`preflight.test.ts:24`, `:205`), so `./wf check` (and `./wf land`'s check) would go red there unless git was upgraded. Otherwise: `.claude/` unchanged; both context-size tests match the ticket and the real settings (Edit and Write ask rules for all 11 `.git/` targets, `.git/briefs/**` in allow; `./wf land` prompts as the ticket says, not on `--dry-run` or `-x`); h2h-judge fix is `realpathSync` on both sides only (`h2h-judge.test.ts:238-239`), logged as `Decided without the user:`; gate is a `workflow` step after test, before build, not pre-commit; scratch-branch logs agree with Comments. Its runs: selftest pass; `./wf check` all but build (899 tests). Pane closed.
- 11:07 EST: 29 has landed on `origin/master` (`7405d8e`, `f61632a`, `810bee2`, `63c3559`).
- 11:07 EST: `wt30-std1` (Sonnet) `prompted` first try, `w6:p1D`, moved into lane C; same-provider line as above. Plan: one fix round after it, which also makes the `git init -b` calls portable (ticket 20's item 1, tests only).
- 11:10 EST: `DONE standards-review wt30-std1: 3 findings (1 blocking under the stub-checker rule, 2 minor)`. (1) Blocking: `config.json:31`, the `workflow` step passes a stub that exits 0 with empty output ("Check OK: … workflow (0.1s)"); `check.mjs` judges by exit code alone (predates the branch). (2) `context-size.test.ts:41` comment says the tests assert only on deny and ask; the new one asserts on allow (`:125`). (3) `cli.mjs:5-6` says self-tests "pass whatever this repo's config says"; `check.test.ts:157-159` reads the real `config.json`. No test weakened (per-folder `.git/` rules check more; `--dry-run`/`-x` reversed correctly, traced to `6e161ea`). Scratch: a broken self-test fails `./wf check` at `workflow` and names it; dropping `Write(.git/hooks/**)` fails `context-size.test.ts:122`. Selftest 16.3 s; adds about 16 s to check. Scratch copy deleted. Pane closed.
- 11:12 EST: fix round 1 sent to `wt30` (`--resume`, Opus, `…/briefs/wt30-fix1.md`): rebase onto `origin/master` first (29 landed), the stub-proof workflow step, `git init -b` made portable (`preflight.test.ts:24`, `:205`, as `push.test.ts:79` does), the two comments. Fix rounds: 1 of 6.
- 11:14 EST: `DONE builder wt30: fix round 1 committed on workflow-tooling-30 at ecf3f94; rebase onto origin/master had one conflict (spec table, rows 29–30); selftest 894/894; ./wf check passes every step but build (fails in a worktree on this Mac mini, same on master)`.
- 11:15 EST: hand-over at about 151k tokens (above).

## Waits on the user

None new. Carried: `mac-coord5`'s list. New scratch copies a reviewer could not delete (`wt29-std2`): `/private/tmp/claude-501/s/399010322706/scratchpad/mut`, `…/wt.tar`, `…/mutate.mjs`; and `/private/tmp/claude-501/s/151524971649/scratchpad/mut` (`wt29-std3`).

## Decided without the user

- 10:54 EST: a fix round 2 on 29 for non-blocking findings, since the `--lane` refusal for a coordinator would otherwise tell the reader the wrong tab. The Opus floor stays at Opus 5 and up plus Fable (Opus 4.x refused); the ticket and grant name no version, and refusing is the safe side.
- 11:12 EST: 30's fix round makes the self-tests' `git init -b` calls portable (ticket 20's item 1, still `needs-triage`), because 30 puts the self-tests in `./wf check` and the main PC's git 2.25 lacks the flag. Ticket 20's triage question (fix tests or upgrade git) is the chief of staff's; this answers only the part 30's gate needs, in tests only.

## To file

- Workflow tooling (minor, from `wt29-std3`): `./wf dispatch coordinator`'s lanes-only refusal (`dispatch-core.ts:1113`) should name `--cwd <worktree>` when `--worktree` made one, as the other late refusals do; and `isLaneTabLabel` (`:1099`) and `matchesLaneTab` (`:573`) could share one pattern builder.

## Friction

- 10:50 EST: `wt29`'s pane is narrow (lane tab split), so its done line wraps at about 20 columns and `wait.sh` printed only `DONE builder workfl`. `wait.sh` now prints 15 lines after the match; read the pane when a line looks cut.

## Models that ran

- Coordinator: Claude Opus 5.5 (`claude-opus-5-5`).
- `wt29`: Claude Opus (builder row, `--model opus`).
- `wt30`: Claude Opus (builder row, `--model opus`).
- `wt29-spec2`, `wt29-std2`, `wt29-spec3`, `wt29-std3`, `wt30-spec1`, `wt30-std1`: Claude Sonnet (review row 1, `--model sonnet`), same-provider review.

NEEDS coordinator mac-coord7: handed over at ~151k context; 29 landed (7405d8e..63c3559); 30 fix round 1 at ecf3f94 (rebased, selftest 894/894), round-2 reviews written but not sent, and its ready to land must say to run ./wf selftest on the main PC first; 32 and 31 not started (briefs ready); a successor coordinator takes over from the hand-over.
