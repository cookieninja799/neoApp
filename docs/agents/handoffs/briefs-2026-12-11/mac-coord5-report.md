# mac-coord5 report (Mac mini, `ai-server`, workspace `w6`, pane `w6:pQ`)

Coordinator, Claude Opus (`claude-opus-5-5`), `supervised`. Brief: [coordinate-mac-5.md](coordinate-mac-5.md). Takes over from [mac-coord4-report.md](mac-coord4-report.md). Started 2026-12-11 09:35 EST.

Briefs: `/private/tmp/claude-501/s/450414427751/scratchpad/briefs/` on the Mac mini (lost on reboot), copied from `mac-coord4`'s with 29-31's briefs edited for an Opus builder. Scripts: `…/scratchpad/retry-dispatch.sh`, `…/scratchpad/wait.sh` (`mac-coord4`'s).

## Hand-over (10:38 EST)

I stopped at about 155k tokens of context, at a phase boundary (29's round-1 reviews done, fix round not sent).

- **26: landed** (`fc2c6fb`, `ea17347`, `acf04c6`).
- **29:** `wt29` (Opus, `w6:pW`, lane C tab `w6:t8`, worktree `~/projects/neoApp-workflow-tooling-29`, from master before 26 landed) built `fc618f5`; idle. Round 1: 2 + 2 findings, none blocking. **Next:** send fix round 1, already written: `./wf dispatch --resume wt29 builder /private/tmp/claude-501/s/450414427751/scratchpad/briefs/wt29-fix1.md --model opus` (chiefs'-tab placement with no caller pane; tighter Opus-or-stronger pattern; the ticket comment's selftest count). Then round-2 reviews, spec then standards, Sonnet, `--builder-provider anthropic`, narrow to the fix commit; at zero blocking `wt29` rebases onto `origin/master` (26 is there now) and reruns `./wf check`, then ready to land. Fix rounds: 1 of 6 about to start.
- **Then 30, 32, 31**, in that order (32 added by `cos37`, after 30: same test file). Builder briefs written in `/private/tmp/claude-501/s/450414427751/scratchpad/briefs/` (`wt30-builder.md`, `wt32-builder.md`, `wt31-builder.md`), all for an Opus builder with Sonnet reviews. Each: `zsh /private/tmp/claude-501/s/450414427751/scratchpad/retry-dispatch.sh builder wtNN <brief> --worktree workflow-tooling-NN --model opus --lane C`. Review briefs for 29 (`wt29-spec1.md`, `wt29-std1.md`) show the shape.
- **Waits:** `/private/tmp/claude-501/s/450414427751/scratchpad/wait.sh <agent>` in the background; it now reads 60 lines (a "※ recap" block once hid a done line). Read full reports with a Haiku subagent.
- **Shared clone:** commit the report by path only (`git commit -- <report>`), at once; `lead-coord1` watches.
- **`--force`:** not needed today; the grant ends when 31 is ready to land.
- **Open panes I started:** `w6:pW` (`wt29`, idle). All reviewer panes closed; `wt25` and `wt26` panes closed (landed).

## Tickets

| Ticket | Builder | Round | Commit | Spec review | Standards review | State |
|---|---|---|---|---|---|---|
| 26 | `wt26`, Opus, `w6:pK`, lane C, worktree `~/projects/neoApp-workflow-tooling-26`, on top of 25's `51d16b9` | 3 | `19f7b4b` (round 3; round 2 `7a8a341`) | round 2: `DONE spec-review wt26-spec2: no findings` | round 2: `DONE standards-review wt26-std2: 2 findings (1 written-rule conflict in workflow.md:28, 1 minor judgement call)` | round 3: spec `DONE spec-review wt26-spec3: none`; standards `DONE standards-review workflow-tooling-26: no findings` | landed (`fc2c6fb`..`acf04c6`) from ready to land at `113bc65` (below) |
| 29 | `wt29`, Opus, `w6:pW`, lane C (`w6:t8`), worktree `~/projects/neoApp-workflow-tooling-29`, from master | 1 | `fc618f5` | round 1: `DONE spec-review wt29-spec1: 2 findings, both low` | round 1: `DONE standards-review wt29-std1: 2 findings, both minor judgement calls, none blocking; …` | fix round 1 written, not sent (hand-over) |
| 30 | Opus (to come) | | | | | waits on 29 |
| 32 | Opus (to come) | | | | | waits on 30 (same test file) |
| 31 | Opus (to come) | | | | | waits on 32 |

## Ready to land

### Workflow tooling 26: trim the builder's start-up path

- **Branch** `workflow-tooling-26` at `113bc65` (three commits: `112facc`, `8a8c328`, `113bc65`), rebased onto `origin/master` (which holds 25's landed `71301ce`), no conflicts. Not pushed. Worktree `~/projects/neoApp-workflow-tooling-26`. Ticket Status: done on the branch (25's land gate reads it there).
- **Builder:** `DONE builder wt26: workflow-tooling 26 rebased onto origin/master, head 113bc65 (112facc, 8a8c328, 113bc65); no conflicts; ./wf check green but build (fails same on master in a worktree on the Mac mini), 858 tests; selftest 3 failures, all ticket 30's known ones`.
- **Reviews (round 3, Sonnet, same-provider):** `DONE spec-review wt26-spec3: none`; `DONE standards-review workflow-tooling-26: no findings` (`wt26-std3`). Earlier rounds: 3 + 4 findings (round 1), 0 + 2 (round 2), all fixed.
- **Summary:** the builder card, `implement-ticket`, `issue-tracker.md`, `environments.md` and `models.md` drop what a check now holds (25's checks), so a builder reads less at start-up (`builder.md` 3594 → about 3227 bytes, `implement-ticket/SKILL.md` 4307 → about 2689). The builder commits and sets its ticket's Status to done on its branch before review; the hand-off is said once, in `builder.md` "Hands back". The product-question test keeps VISION.md (with "Not doing") and sends any question touching VISION's "Open questions" to the user. The old wiki page is split into three dated, indexed pages.
- **Evidence:** docs only, no new test (none in the ticket). `./wf check`: plans, agents, typecheck, lint, tests (73 files, 858 tests) pass; build fails with Turbopack's "Could not find the Next.js package", the same on `master` in a worktree on this machine. `./wf selftest`: only the 3 known failures (ticket 30). Reviewers checked every link and anchor the fixes touched, and that each deleted rule is held by a check. No runtime check (none in the ticket).
- **Merge danger:** none; no one-way door. Blast radius: agent-facing docs (how a builder starts and hands back). Revert undoes it.
- **Behaviour change to know:** a ticket's Status reads done once its builder commits, before review and landing; done no longer means reviewed (spec review round 1 judged this follows from 25's land gate, not the user's).
- **Land from another machine:** `./wf land` runs `./wf check`, whose build step fails in a worktree on the Mac mini.

## Log

- 09:35 EST: preflight OK, `master` at `71301ce`: 25 has landed (`a52ef50`, `052fcfc`, `71301ce`), so `wt26` rebases onto `origin/master` at zero blocking. `w6` panes: `p1` (user), `p5` (`sr12`), `pP` (`sr12-std1`), `p6` (`gt15`), `p8` (`wt25`, done), `pK` (`wt26`, done), `pD` (`mac-coord3`), `pE` (`mac-coord4`).
- 09:37 EST: `wt26-spec2` (Sonnet) `prompted` on the first try, `w6:pR`, moved into lane C. `same-provider review: sonnet reviews a build from its own provider (anthropic) because every other provider's spec-review row is paused or out of usage (paused: [2] gemini-4-hydrogen-low until 2026-12-13T00:16:00-05:00, [3] gemini-4-hydrogen-medium until 2026-12-13T00:16:00-05:00; out of usage: [4] grok-4.7)`.
- 09:38 EST: `DONE spec-review wt26-spec2: no findings`. All five round-1 items hold: implement-ticket commits and finishes the ticket before review (`SKILL.md:15-16`, `builder.md:15`); VISION's "Not doing" and "Open questions" back in `workflow.md:28`, "Vision wins" in `NEOAPP.md:7`; standards-sources line restored (`SKILL.md:16`); wiki split into three indexed pages, cited commits exist, no links to the old page; Status hand-off only in `builder.md` "Hands back". `./wf check`: 73 files, 858 tests pass; build the known worktree failure. Pane closed.
- 09:38 EST: `wt26-std2` (Sonnet) `prompted` on the first try, `w6:pS`, moved into lane C; same-provider line as above, with `standards-review`.
- 09:39 EST: `DONE standards-review wt26-std2: 2 findings (1 written-rule conflict in workflow.md:28, 1 minor judgement call)`. (1) `workflow.md:28`: the product-question test's (b) now counts VISION's "Open questions" as settling a question, against `VISION.md:29` ("An agent that meets one of these asks, it does not pick … Reopening either is the user's call"); I read both and call it blocking. (2) not blocking: `builder.md:5` and `implement-ticket/SKILL.md:3` still summarise the old order (review, then commit). Other round-1 items hold; `./wf check` as the spec review's. Pane closed.
- 09:39 EST: fix round 2 sent to `wt26` (`--resume`, Opus, `…/briefs/wt26-fix2.md`): (b) keeps "Not doing"; a question on an Open question always goes to the user; both summaries say commit, then review.
- 09:40 EST: `DONE builder wt26: workflow-tooling 26 fix round 2 committed 19f7b4b on workflow-tooling-26; ./wf check green but build (fails same on master in a worktree on the Mac mini)`. 4 files, +4 −3. The builder's context is past about 150k tokens: if a further fix round is needed, consider a fresh builder.
- 09:40 EST: `wt26-spec3` (Sonnet) `prompted` first try, `w6:pT`, moved into lane C; same-provider line as above. Briefs `wt26-spec3.md`, `wt26-std3.md` review only `19f7b4b`.
- 09:41 EST: `DONE spec-review wt26-spec3: none`. `workflow.md:28` now sends a question touching VISION's Open questions to the user, matching `VISION.md:29`; "Not doing" still counts under (b); both summaries say commit, then review; nothing else deleted. `./wf check` as before. Pane closed.
- 09:41 EST: `wt26-std3` (Sonnet) `prompted` first try, `w6:pV`, moved into lane C; same-provider line as above.
- 09:42 EST: `DONE standards-review workflow-tooling-26: no findings` (`wt26-std3`; it named the ticket, not itself). Both round-2 items hold; no live copy of the test says otherwise (`builder.md:20`, `chief-of-staff.md:21-22`, `implement-ticket/SKILL.md:18` point to it; the kit's `workflow.md:55` left as shipped, as the ticket says); no new duplication. `./wf check` as before. Pane closed. Zero blocking: sent `wt26` (`--resume`, Opus) `…/briefs/wt26-rebase.md`: rebase onto `origin/master` (25 landed), `./wf check`, `./wf selftest`.
- 09:43 EST: `wt26` done (line under "Ready to land"); its `./wf push --dry-run` fetched, then printed "Push refused" for the known build failure and sent nothing. 26 ready to land at `113bc65`. `wt26` (`w6:pK`) left open, idle.
- 09:43 EST: `wt29` (Opus, `--worktree workflow-tooling-29 --lane C`) `prompted` on the first try, `w6:pW`, in lane C's tab; no capacity refusal, no `--force`. Brief `…/briefs/wt29-builder.md`.
- 10:05 EST: from `lead-coord1`: new grant (`da2ef90`, `permissions.md` "Before going away", item 4), read there: I may answer Yes on approval cards in this repo's panes whose command stays inside the repo and its worktrees; never sudo, permission or settings files, pushes other than to `master` or a ticket branch, deletes outside a worktree, or money (those go under "Waits on the user"). Pulled to `27801f4`.
- 10:06 EST: 26 has landed on `origin/master` (`fc2c6fb`, `ea17347`, `acf04c6`). `wt29` branched from master before it; 29 rebases onto `origin/master` at zero blocking.
- About 10:30 EST: from `cos37`, under the staffing grant (`da2ef90`): workflow-tooling 32 (ticket at `a3d4f16`) joins my queue right after 30 (both touch `context-size.test.ts`). Order now 29, 30, 32, 31. Brief `…/briefs/wt32-builder.md` (branches from `workflow-tooling-30` if 30 has not landed).
- 09:51 EST (seen 10:34, from `lead-coord1`): `DONE builder workflow-tooling-29: 29 committed at fc618f5 on workflow-tooling-29, selftest 1043 pass / 6 fail (same on master), ./wf check green but build (known Mac mini worktree failure), live probe prompted on Opus`. No memory refusal, no `--force`; probe pane, worktree and branch removed; JSON in the ticket's Comments. Not shown at runtime: a refused coordinator start on a real machine (tests only). Selftest says 6 failures on master, not the 3 known: the reviews check it.
- 10:34 EST: `wt29-spec1` (Sonnet) `prompted` first try, `w6:p12`, moved into lane C; same-provider line as above.
- 10:35 EST: `DONE spec-review wt29-spec1: 2 findings, both low`. (1) `dispatch-core.ts:494`, `:1093` (and `herdr.md:14`): with no caller pane, `splitInResolvedWorkspace` splits the last pane, which may be in a lane tab, so a coordinator is not sure to land in the chiefs' tab that `--help` and ticket item 3 promise (read, not run). (2) The ticket's Comments (line 52) misname which selftest files fail. Items 2-6 hold. Refusals: `--model sonnet` → "refused: a coordinator runs on Claude Opus or stronger (Opus, Fable), not sonnet: the user's grant in docs/agents/permissions.md, 2026-12-08" (exit 2); `--lane A` → "--lane places builder panes only; a coordinator pane goes in the chiefs' tab" (exit 2). `./wf check` 858 tests, known build failure; selftest only the 3 known failures (the builder's "6" counted parent suites). Pane closed.
- 10:35 EST: `wt29-std1` (Sonnet) `prompted` first try, `w6:p13`, moved into lane C. Closed `wt25` (`w6:p8`) and `wt26` (`w6:pK`): both tickets landed.
- 10:37 EST: `DONE standards-review wt29-std1: 2 findings, both minor judgement calls, none blocking; scratch copy not deleted at /private/tmp/claude-501/s/834370246000/scratchpad/mut (and mut.tar)`. (1) `dispatch-core.ts:84`: the floor `^(?:claude-)?(?:opus|fable)(?:$|[-[])` passes `opus-mini`, `claude-opus-55`, `claude-opus-3`; unknown families (`claude-mythos-6`) and typos are refused. (2) ticket line 52's selftest note is wrong (3 failures, not 6). Every mutation caught (the PANE_ENV one seen as 9 failures, the coordinator test not confirmed by name). `./wf check` 858/858, known build failure; selftest only the 3 known. Pane closed.
- 10:38 EST: fix round 1 written (`…/briefs/wt29-fix1.md`), all four findings; not sent: hand-over at about 155k tokens.

## Waits on the user

None new. Carried from `mac-coord4`: the scratch folders reviewers could not delete (its report). New: `/private/tmp/claude-501/s/834370246000/scratchpad/mut` and `mut.tar` (`wt29-std1`; its `rm` was denied).

## Decided without the user

- 29, 30, 31 build on Opus with Sonnet reviews: the chief of staff's call (2026-12-11 about 09:40 EST, in my brief), answering `mac-coord4`'s question.
- 32 builds on Opus too, though `cos37` said a Sonnet builder is fine: a Sonnet build has no review row on this Mac (Haiku is refused as same-provider without `sameProviderWhenOthersPaused`; Gemini paused, Grok out of usage), so its reviews could not run. Opus build, Sonnet reviews, as 29-31.

## To file

None yet.

## Friction

- 10:06 EST: I left a report edit uncommitted in the shared Mac clone, which blocked `mac-coord3`'s `./wf push` (`lead-coord1` caught it). From then on: commit at once, by path (`git commit -- <my report>`), never `-a`.
- 10:34 EST: my `wait.sh` missed `wt29`'s done line for 43 minutes: Claude Code printed a "※ recap" block after it, pushing the line out of the 15 lines read. Now reads 60 lines (`lead-coord1` saw `mac-coord3` hit the same miss).

## Models that ran

- Coordinator: Claude Opus 5.5 (`claude-opus-5-5`).
- `wt26`: Claude Opus (builder row, `--model opus`).
- `wt29`: Claude Opus (builder row, `--model opus`).
- `wt26-spec2`, `wt26-std2`, `wt26-spec3`, `wt26-std3`, `wt29-spec1`, `wt29-std1`: Claude Sonnet (review row 1, `--model sonnet`), same-provider review.
- Report extraction: Claude Haiku subagents of this session.

NEEDS coordinator mac-coord5: handed over at ~155k context; 26 landed (fc2c6fb..acf04c6); 29 built at fc618f5 with round-1 reviews 0 blocking and fix round 1 written but not sent; 30, 32, 31 not started (briefs ready); a successor coordinator takes over from the hand-over.
