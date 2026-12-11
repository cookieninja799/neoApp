# mac-coord4 report (Mac mini, `ai-server`, workspace `w6`, pane `w6:pE`)

Coordinator, Claude Opus (`claude-opus-5-5`), `supervised`. Brief: [coordinate-mac-4.md](coordinate-mac-4.md). Takes over from [mac-coord2-report.md](mac-coord2-report.md). Started 2026-12-11 about 08:40 EST.

Briefs I wrote: `/private/tmp/claude-501/s/042140979443/scratchpad/briefs/` on the Mac mini (lost on reboot). Dispatch retry: `…/scratchpad/retry-dispatch.sh` (retries a load refusal every 90 s; on a memory refusal reruns once with `--force`, the user's grant until 31 lands).

## Hand-over (09:03 EST)

I stopped at about 151k tokens of context, at a phase boundary.

- **25: ready to land** at `51d16b9` (section below). Land it before 26. `wt25` (`w6:p8`) is idle; leave it open until 25 lands.
- **26:** `wt26` (Opus, `w6:pK`, lane C tab `w6:t8`, worktree `~/projects/neoApp-workflow-tooling-26`, on top of 25) finished fix round 1 at `7a8a341` ("commit the ticket before review, VISION back in the product-question test, Status hand-off said once, wiki split by topic"); idle. **Next:** round 2 reviews, Sonnet, one at a time, with my briefs `wt26-spec2.md` then `wt26-std2.md` in `/private/tmp/claude-501/s/042140979443/scratchpad/briefs/`: `zsh /private/tmp/claude-501/s/042140979443/scratchpad/retry-dispatch.sh spec-review wt26-spec2 <brief> --cwd /Users/macadmin/projects/neoApp-workflow-tooling-26 --model sonnet --builder-provider anthropic`, then move the pane into `w6:t8` (`herdr pane move <pane> --tab w6:t8 --target-pane w6:p8 --split right --no-focus`), wait (`…/scratchpad/wait.sh <agent>`), read the report with a Haiku subagent, close the pane. At zero blocking: if 25 has landed, `wt26` rebases onto `origin/master` (`./wf push --dry-run`, `git rebase origin/master`), reruns `./wf check`; if not, it stays on 25's head and the ready-to-land says "land after 25". Fix round 1 of 6 done.
- **29, 30, 31: not started.** Builder briefs written (`wt29-builder.md`, `wt30-builder.md`, `wt31-builder.md`, same folder), aimed at a Sonnet builder. But see "Waits on the user": a Sonnet build has no review row here. My stated default, if no answer by the time 26 is ready: build on Opus with Sonnet reviews (edit the briefs' "you are Claude Sonnet" line, `--model opus`), and log it under "Decided without the user". Each on its own `--worktree workflow-tooling-NN --lane C`, from master. If dispatch fails with `agent_pane_busy … not an available shell`, close that pane and redispatch with `--cwd` on the worktree it made (Friction).
- **`--force`:** my retry script adds it on a memory refusal only; none was needed today (every dispatch went through on the first try). The grant ends when 31 is ready to land.
- **Open panes I started:** `w6:pK` (`wt26`). All reviewer panes are closed. `w6:p8` (`wt25`) was `mac-coord2`'s.

## Tickets

| Ticket | Builder | Round | Commit | Spec review | Standards review | State |
|---|---|---|---|---|---|---|
| 25 | `wt25`, Opus, `w6:p8`, lane C, worktree `~/projects/neoApp-workflow-tooling-25` | 3 | `51d16b9` (rebased; reviewed as `7ae2f67`) | round 3: `DONE spec-review wt25-spec3: no findings` | round 3: `DONE standards-review wt25-std3: 1 finding, not blocking (no test catches a wrong NUL split in land.mjs:223)` | **ready to land** (below) |
| 26 | `wt26`, Opus, `w6:pK`, lane C, worktree `~/projects/neoApp-workflow-tooling-26`, on top of 25's `51d16b9` | 2 | `7a8a341` (round 2; round 1 `288b56e`) | round 1: `DONE spec-review wt26-spec1: 3 findings (implement-ticket finishes the ticket after review; product-question test lost part of the Vision; one deletion unlisted)` | round 1: `DONE standards-review wt26-std1: 4 findings (3 cite written rules, 1 judgement call)` | fix round 1 done at `7a8a341`; round 2 reviews not started (hand-over) |
| 29 | Sonnet (to come) | | | | | waits on 26 |
| 30 | Sonnet (to come) | | | | | waits on 29 |
| 31 | Sonnet (to come) | | | | | waits on 30 |

## Ready to land

### Workflow tooling 25: plan check holds Status and the done line

- **Branch** `workflow-tooling-25` at `51d16b9` (three commits: `0406426`, `594c2d9`, `51d16b9`), rebased onto `origin/master` at `3f8662d`, no conflicts. Not pushed. Worktree `~/projects/neoApp-workflow-tooling-25`.
- **Builder:** `DONE builder wt25: workflow-tooling 25 rebased onto origin/master at 51d16b9, no conflicts; check passes but for build (known worktree failure on the Mac mini); selftest only the known 3 failures`.
- **Reviews (round 3, Sonnet, same-provider):** `DONE spec-review wt25-spec3: no findings`; `DONE standards-review wt25-std3: 1 finding, not blocking (no test catches a wrong NUL split in land.mjs:223)` (under "To file").
- **Summary:** `./wf land` refuses a ticket branch whose ticket is not done (by branch name `<plan>-NN`, or a `<Plan> NN:` subject on a commit that changes a file outside `docs/`), and refuses on a failed or empty git lookup; plan check holds a done Status to commits on the trunk; coordinator reports end with a done line (linted from `reportLintFrom: 2026-12-12`).
- **Evidence:** `./wf check` after the rebase: plans, agents, typecheck, lint, tests (73 files, 858 tests) pass; build fails with Turbopack's "Could not find the Next.js package", the same on `master` in a worktree on this machine. Each fix round's tests were seen failing first (builder's done lines). The reviewers reproduced the land gate by hand: `785a150` and `6ef69f0` (docs-only `<Plan> NN:` commits) pass; code, code+docs and empty commits on an oddly named branch are refused; stubbed-empty git refuses. Mutations: 9 tried, 8 caught. `./wf selftest`: only the 3 known failures (ticket 30). No runtime check (none in the ticket).
- **Merge danger:** none; no one-way door. Blast radius: a command (`./wf land`, `./wf check:plans`). Revert undoes it.
- **Land from another machine:** `./wf land` runs `./wf check`, whose build step fails in a worktree on the Mac mini.
- **Order:** 26 is built on top of this branch; land 25 first.

## Log

- 08:42 EST: preflight OK, `master` at `b6e5f30`. `w6` panes: `p1` (user), `p4` (`mac-coord1`, idle), `p5` (`sr12`), `p6` (`gt15`, blocked: `mac-coord3`'s), `p7` (`mac-coord2`, done), `p8` (`wt25`, done at `7ae2f67`), `pD` (`mac-coord3`). Left alone but `p8`.
- 08:43 EST: `wt25-spec3` (Sonnet) `prompted` on the first try, `w6:pG`, moved into lane C. `same-provider review: sonnet reviews a build from its own provider (anthropic) because every other provider's spec-review row is paused or out of usage (paused: [2] gemini-4-hydrogen-low until 2026-12-13T00:16:00-05:00, [3] gemini-4-hydrogen-medium until 2026-12-13T00:16:00-05:00; out of usage: [4] grok-4.7)`.
- 08:44 EST: `DONE spec-review wt25-spec3: no findings`. Both round-2 lows fixed; 785a150 and 6ef69f0 pass on their parents; code, code+docs and empty commits on an oddly named branch are refused; `./wf check` 824/824 tests, only the known build failure; a merge with current `origin/master` (34 behind) is clean. Its scratch clone could not be deleted: `/private/tmp/claude-501/s/615155403906/scratchpad/fx`. Pane closed.
- 08:45 EST: `wt25-std3` (Sonnet) `prompted` on the first try, `w6:pH`, moved into lane C. Same-provider line as above, with `standards-review`.
- About 08:48 EST: `DONE standards-review wt25-std3: 1 finding, not blocking (no test catches a wrong NUL split in land.mjs:223)`. Mutations: 9 tried, 8 caught, 1 survived (keeping `-z` but splitting on `\n`). Stubbed-empty git: `land --dry-run` refuses; `check-plans` with an empty `rev-list` fails closed. The finding goes under "To file" (code is correct today; a test-only fix would need one more review round). Scratch paths it could not delete: under "Waits on the user". Pane closed.
- 08:49 EST: zero blocking. Sent `wt25` (`--resume`, Opus) `…/briefs/wt25-rebase.md`: `./wf push --dry-run`, `git rebase origin/master`, `./wf check`, `./wf selftest`.
- 08:50 EST: `wt25` done (line under "Ready to land"). 25 ready to land.
- 08:51 EST: `wt26` dispatch (`--worktree workflow-tooling-26 --model opus --lane C`) made the worktree and pane `w6:pJ`, then failed: `herdr agent start failed: {"error":{"code":"agent_pane_busy","message":"agent target pane w6:pJ is not an available shell"}}` (the shell was still starting). Closed `w6:pJ`, redispatched with `--cwd ~/projects/neoApp-workflow-tooling-26`: `prompted` in `w6:pK`, tab "Lane C: workflow-tooling 26 (opus)". The brief has the builder `git reset --keep workflow-tooling-25` first (dispatch branches from the trunk).
- About 08:56 EST: `DONE builder wt26: workflow-tooling 26 committed 288b56e on workflow-tooling-26; ./wf check green but build (fails same on master in a worktree on the Mac mini), 858 tests pass; selftest not run this time`. Bytes before → after: `roles/builder.md` 3594 → 3227; `workflow.md` 5384 → 5409 (step 5 rewritten for the land gate); `implement-ticket/SKILL.md` 4307 → 2689; `issue-tracker.md` 3338 → 3237; `environments.md` 9573 → 9228; `models.md` 5872 → 5832. New `Decided without the user:` in the ticket: every Builder sets its ticket's Status to done on its branch and the Coordinator records the landing commit (25's land gate reads Status on the branch). Left undone by the builder: the upstream `tdd` skill still says to read `GLOSSARY.md`; the kit copies under `.agents/skills/workflow-setup/kit/`. Its "To file" list is under "To file".
- 08:57 EST: `wt26-spec1` (Sonnet) `prompted` first try, `w6:pM`, moved into lane C; same-provider line as 25's. Brief asks it to judge whether the Status decision follows from 25 or is the user's.
- About 08:59 EST: `DONE spec-review wt26-spec1: 3 findings …` (line in the table). (1) `implement-ticket/SKILL.md:14` step 5 stops at the done line for reviews, but commit and Status done come only in step 6 (`:15`), while `spec-review.md:24` and `standards-review.md:27` say the Builder sets done before review: move commit and finishing the ticket before step 5. (2) `workflow.md:28` swaps the VISION pointer for "standards.md lists them", but `standards.md:5` lists only Principles, not VISION's "Not doing" (`:19-25`) or "Open questions" (`:27-32`): have standards.md list them. (3) implement-ticket lost "Its standards sources are the files docs/agents/standards.md lists", unlisted in the ticket's Comments (the rule survives at `AGENTS.md:48`): restore it. The Status decision: follows from 25 (the land gate reads Status on the branch and its refusal says to set it there, `land-decision.ts:183`), not the user's; consequence: done no longer implies reviewed. `./wf check` as the builder's. Pane closed.
- 08:59 EST: `wt26-std1` (Sonnet) `prompted` first try, `w6:pN`, moved into lane C.
- About 09:01 EST: `DONE standards-review wt26-std1: 4 findings (3 cite written rules, 1 judgement call)`. (1) and (2) are the spec review's (1) and (2), with `workflow.md:10` too. (3) `docs/agents/wiki/builder-path-trim-2026-12-11.md:10,16` covers three topics and makes code claims without commits (against `wiki/index.md:4`): split, cite. (4) judgement: the Status hand-off is said in five places (`builder.md:15`, `coordinator.md:15`, `spec-review.md:24`, `standards-review.md:27`, `workflow.md:10`): keep one. Note: `awwwards/NEOAPP.md:7` dropped "Vision wins". No dangling links; MIT attribution kept; `./wf check` as before. No scratch copy. Pane closed.
- 09:02 EST: fix round 1 sent to `wt26` (`--resume`, Opus, `…/briefs/wt26-fix1.md`): blocking: implement-ticket's step order; VISION back in the product-question test and NEOAPP's "Vision wins"; not blocking: the standards-sources line, the wiki page split, the Status hand-off in one place.
- About 09:02 EST: `DONE builder wt26: workflow-tooling 26 fix round 1` at `7a8a341`. Hand-over written at about 151k tokens.

## Waits on the user

- **A Sonnet build of 29, 30, 31 has no review row here (found 08:55 EST).** A review never runs on the builder's model, so not Sonnet. The other Anthropic review row, Haiku, is refused by dispatch: `dispatch: refused: haiku is anthropic, the builder's provider, and its row is not marked "sameProviderWhenOthersPaused" (a review comes from another provider).` (`./wf dispatch spec-review … --model haiku --builder-provider anthropic --dry-run`). Opus has no review row; Gemini is paused until 2026-12-13 00:16 EST (and not installed here); Grok is out of usage until 2026-12-15. Options: **(a)** build 29, 30, 31 on Opus with Sonnet reviews, as 25 and 26 (works today, no Assignment change); **(b)** mark the Haiku review rows `sameProviderWhenOthersPaused` (an Assignment change, the user's), and keep Sonnet builders with Haiku reviews; **(c)** Sonnet builds, reviews wait for Gemini on another machine after 2026-12-13. **Unless told otherwise by the time 26 is ready to land, I take (a)** for 29: the Sonnet grant allows Sonnet without asking; it does not require it, and (a) breaks no rule. I'll log it under "Decided without the user".
- **Scratch folders reviewers could not delete** (their harness refused the `rm`; not blocking any ticket). Carried from `mac-coord2`: see its report. New: `/private/tmp/claude-501/s/615155403906/scratchpad/fx` (`wt25-spec3`); `/private/tmp/claude-501/s/138036748799/scratchpad/{copy,bin,head.tar}` (`wt25-std3`; `copy/node_modules` is a symlink into the worktree, so delete the link, not through it). Who deletes them? (Ticket 23 is about a `./wf` command for this.)

## Decided without the user

None.

## To file

- **Workflow tooling 25 follow-up: no end-to-end test of the NUL split in `land.mjs:223`.** From `wt25-std3`: if `listed.split('\0')` became `split('\n')` while git keeps `-z`, every land test passes; the listing would read as one path, so a `<Plan> NN:` commit changing a `docs/` file and a later-sorting `src/` file would count as docs-only and its unfinished ticket would land. Correct today. Test asked: `./wf land --dry-run` end to end with such a commit on a branch not named `<plan>-NN` (the existing code+docs test calls `ticketRefs` directly).
- **From `wt26` (code gaps, not built in a docs ticket):** branch names like `zz02` escape the land gate's ticket detection; `./wf land --dry-run` ignores open boxes on a ticket marked done; no commit-msg hook checks the `<Plan> NN:` subject prefix; `./wf land` has no gate for "new test fails on master, passes on branch"; nothing checks that a `Removes:` line's target is gone.

## Friction

- `./wf dispatch builder … --worktree` raced the new pane's shell start (`agent_pane_busy … is not an available shell`) and left the worktree and pane behind; recovered with `--cwd`. Dispatch could wait for the shell prompt before `herdr agent start`.

## Models that ran

- Coordinator: Claude Opus 5.5 (`claude-opus-5-5`).
- `wt25`, `wt26`: Claude Opus (builder row 4, `--model opus`).
- `wt25-spec3`, `wt25-std3`, `wt26-spec1`, `wt26-std1`: Claude Sonnet (review row 1, `--model sonnet`), same-provider review.
- Report extraction: four Claude Haiku subagents of this session.

NEEDS coordinator mac-coord4: handed over at ~151k context with 25 ready to land at 51d16b9, 26 at 7a8a341 awaiting round-2 reviews, and 29-31 not started; may 29, 30 and 31 be built on Opus with Sonnet reviews, since a Sonnet build has no review row on the Mac?
