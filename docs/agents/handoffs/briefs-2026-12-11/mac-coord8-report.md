# mac-coord8 report (Mac mini, `ai-server`, workspace `w6`, pane `w6:p1E`)

Coordinator, Claude Opus (`claude-opus-5-5`), `supervised`. Brief: [coordinate-mac-8.md](coordinate-mac-8.md). Takes over [mac-coord7-report.md](mac-coord7-report.md) (workflow-tooling 30, 32, 31) and [mac-coord6-report.md](mac-coord6-report.md) (guided-tour 24, held). Started 2026-12-11 about 11:20 EST.

Briefs, `retry-dispatch.sh`, `wait.sh`: `/private/tmp/claude-501/s/828006073717/scratchpad/` on the Mac mini (lost on reboot), copied from `mac-coord7`'s; builder briefs renamed to `mac-coord8`.

## Hand-over (about 11:45 EST)

I stopped at about 155k tokens of context (the hook's 150k line).

- **30: landed** (`4022d04`, by `cos37`). On the main PC at `4022d04` `./wf selftest`: 890 passed, 4 failed (more than 20 before 30). Pane `w6:p1B` (`wt30`, idle) and worktree `~/projects/neoApp-workflow-tooling-30` can go (cleanup).
- **33: filed** on `cos37`'s request ([33](../../../plans/workflow-tooling/issues/33-selftest-four-failures-left-on-the-main-pc.md), `ready-for-agent`): the 4 main-PC failures, reproduced over `ssh pc` in a detached temp worktree of `origin/master`. Queued after 31; builder **Opus** (my call: diagnosis across two machines, causes unknown); its review runs on the main PC. No brief written yet.
- **32:** fix round 1 at `50026bc` (on `workflow-tooling-30`, which has now landed: the builder should rebase onto `origin/master`, expecting no conflict). Round-2 standards review `wt32-std2` (`w6:p1M`, lane C tab `w6:t8`) is **held on an approval card** (a read-only `grep` the shared rule `Bash(grep *.env*)` catches; my Yes was refused, see "Waits on the user"). Once answered: wait (`…/wait.sh wt32-std2`), read, close; at zero blocking, send `wt32` (`w6:p1H`, `--resume`, Opus) a rebase onto `origin/master` + `./wf check` + `./wf selftest`, then ready to land. Spec review 1 had none; no spec re-review (see "Decided without the user"). Fix rounds: 1 of 6.
- **31:** `wt31` (Opus, `w6:p1N`, its own lane C tab, worktree `~/projects/neoApp-workflow-tooling-31`) building since 11:40 EST; a background wait of mine is on it but dies with this session: the successor reads the pane. Review briefs not written; copy the shape of `wt32-spec1.md` / `wt32-std1.md` (range `origin/master..HEAD`; the spec one checks the live `vm_stat` / `memory_pressure -Q` figures in Comments). After 31 is ready to land, stop using `--force` (the grant ends when 31 lands).
- **Guided-tour 24:** held, unchanged (my brief's step 2). Do not resume until `lead-coord2` says both the user's answer and connected-system 20 are in.
- **Briefs and scripts:** `/private/tmp/claude-501/s/828006073717/scratchpad/` (`briefs/`, `retry-dispatch.sh`, `wait.sh`); copy them first.
- **Cleanup left:** `neoApp-scene-rebuild-12` worktree (untracked reviewer screenshots), branch `guided-tour-26` (landed after a rebase, `git cherry` shows one `+`), `neoApp-workflow-tooling-25`/`-26` worktrees, and now 30's.

## Tickets

| Ticket | Builder | Round | Commit | Spec review | Standards review | State |
|---|---|---|---|---|---|---|
| workflow-tooling 30 | `wt30`, Opus, `w6:p1B`, lane C, `~/projects/neoApp-workflow-tooling-30` | fix 1 | `ecf3f94` | round 2: none | round 2: none | **landed** (`4022d04`) |
| workflow-tooling 32 | `wt32`, Opus, `w6:p1H`, lane C, `~/projects/neoApp-workflow-tooling-32` | fix 1 | `5d77557` (on `workflow-tooling-30`) | round 1: none | round 1: 1 blocking (tests reach real `herdr`); round 2 at `50026bc` held on a card | round-2 review |
| workflow-tooling 31 | `wt31`, Opus, `w6:p1N`, lane C, `~/projects/neoApp-workflow-tooling-31` | build | | | | building |
| workflow-tooling 33 | Opus (to come) | | | | | filed, queued after 31 |
| guided-tour 24 | `gt24`, Sonnet, `w6:p14`, lane A, `~/projects/neoApp-guided-tour-24` | build 1 | `6724bd9` | | | held: the user's answer and connected-system 20 landing |

## Ready to land

### Workflow tooling 30: the self-tests pass, and `./wf check` runs them

- **Merge danger first: run `./wf selftest` on the main PC before landing.** Once landed, every `./wf check` (and so `./wf land`) runs the self-tests; ticket 20 records failures on the main PC (WSL2, git 2.25). The fix made `git init -b` portable in the tests, but nothing was run on the main PC. If it is red there, the main PC's `./wf check` goes red until fixed.
- **Branch** `workflow-tooling-30` at `ecf3f94` (three commits: `54864b9`, `addb894`, `ecf3f94`), rebased onto `origin/master` after 29 landed; master has since moved only by handoff Markdown (`git diff --stat workflow-tooling-30...origin/master`: five files under `docs/agents/handoffs/`). Not pushed. Worktree `~/projects/neoApp-workflow-tooling-30`. Ticket Status: done on the branch.
- **Builder:** `DONE builder wt30: fix round 1 committed on workflow-tooling-30 at ecf3f94; rebase onto origin/master had one conflict (spec table, rows 29–30); selftest 894/894; ./wf check passes every step but build (fails in a worktree on this Mac mini, same on master)`.
- **Reviews (Sonnet, same-provider):** round 2, `DONE spec-review wt30-spec2: none`; `DONE standards-review wt30-std2: no findings` (every mutation of the proof rule, the step and `cli.mjs`'s no-tests check was caught; no `init -b`, `--initial-branch` or `git restore` left in `.agents/workflow/tests/`). Round 1: 1 + 3 (1 blocking, the stub), all fixed.
- **Summary:** the two stale `context-size.test.ts` tests now match the user's approved `.claude/settings.json` (unchanged); the macOS `h2h-judge` path test compares real paths; `config.json`'s `check.steps` gains a `workflow` step (`./wf selftest`, after `test`, not pre-commit) with a new `proof` field: an exit 0 fails unless the output matches `^wf selftest: [1-9]\d* tests passed, 0 failed$`; `./wf selftest` prints that line and fails when no test ran. `preflight.test.ts`'s `git init -b` calls are now `git init` + `git symbolic-ref`, with a guard test.
- **Evidence:** selftest 894/894; `./wf check` passes every step but build (known Mac mini worktree failure, same on master); scratch-branch proof in ticket Comments (a broken self-test fails `./wf check` at `workflow`).
- **Blast radius:** every `./wf check` and `./wf land` on every machine (about 16 s longer; red if a self-test fails); `check.mjs`/`check-summary.ts` (the new optional `proof` field). No one-way door; revert undoes it.
- **For the chief of staff:** ticket 13 (`ready-for-agent`) asks for the same check step; what is left of it is a summary naming the failing test file and its Removes line. Ticket 20's item 1 is done here (`Decided without the user`, `mac-coord7`'s report). The workflow-setup kit's copies of the tests (`.agents/skills/workflow-setup/kit/workflow/tests/`) still have `init -b` (untouched; not this ticket's).
- **Land from another machine:** `./wf land` runs `./wf check`, whose build step fails in a worktree on the Mac mini.

## Log

- About 11:20 EST: preflight OK, `./wf pull` at `b378295`. Pane labelled.
- About 11:21 EST: `wt30-spec2` (Sonnet) `prompted` first try, `w6:p1F`, moved into lane C (`w6:t8`). Same-provider line: "same-provider review: sonnet reviews a build from its own provider (anthropic) because every other provider's spec-review row is paused or out of usage (paused: [2] gemini-4-hydrogen-low until 2026-12-13T00:16:00-05:00, [3] gemini-4-hydrogen-medium until 2026-12-13T00:16:00-05:00; out of usage: [4] grok-4.7)".
- About 11:23 EST: cleanup. Worktrees removed: `neoApp-guided-tour-26`, `neoApp-guided-tour-27`, `neoApp-workflow-tooling-29`. Branches deleted (`git cherry origin/master` all `-`): `guided-tour-27`, `workflow-tooling-29`. Panes closed: `w6:p0` (gt26), `w6:pZ` (gt27), `w6:p5` (sr12). Kept: branch `guided-tour-26` (one commit, `6c7b360`, shows `+` under `git cherry`: it landed as `8950a5d` after a rebase, so not patch-equal); worktree `neoApp-scene-rebuild-12`, which holds untracked reviewer screenshots (`docs/plans/scene-rebuild/runtime-checks/2026-12-11-ticket-12/shots-spec1/`) that never landed; `neoApp-workflow-tooling-25` and `-26` (not named in my brief).
- 11:25 EST: `DONE spec-review wt30-spec2: none`. All four round-1 points hold: the `workflow` step now needs `^wf selftest: [1-9]\d* tests passed, 0 failed$` in its output (`config.json:32`, `check-summary.ts:74`), so a silent exit 0 fails, and `./wf selftest` fails when no test ran (tested: empty output, 0 passed, 1 failed); `pre-commit.mjs` ignores the proof rule, harmless while `workflow` is not a pre-commit step. Both `git init -b` calls in `preflight.test.ts` are now `git init` + `git symbolic-ref`, none left in the kit's tests; fix stays in tests, logged as `Decided without the user:`. Both comments now true. Comments say plainly nothing ran on the main PC and `./wf selftest` still needs a run there. Selftest 894/0; `./wf check` all but the known build failure. Pane closed.
- 11:26 EST: `wt30-std2` (Sonnet) `prompted` first try, `w6:p1G`, moved into lane C; same-provider line as above, with `standards-review`.
- 11:30 EST: `DONE standards-review wt30-std2: no findings`. Mutations all caught: stub back, zero passed, failures allowed, pattern unanchored, proof removed from `config.json`, `stepResult` ignoring proof, `check.mjs` not passing it, `cli.mjs` allowing a run with no tests or counting empty files. No `init -b`, `--initial-branch` or `git restore` in `.agents/workflow/tests/`; `git switch` (`baseline.test.ts:154`) and `branch --show-current` are in git since 2.23 and 2.22. The kit copy still has `init -b` (not this ticket's). Selftest 894/0; `./wf check` all but the known build failure. Scratch delete refused (under "Waits on the user"). Pane closed.
- 11:31 EST: zero blocking: 30 ready to land at `ecf3f94` (above). Fix rounds: 1 of 6. `wt30` (`w6:p1B`) left open, idle, until 30 lands.
- 11:31 EST: `wt32` (Opus, `--worktree workflow-tooling-32 --lane C`) `prompted` on the first try, `w6:p1H`, tab "Lane C: workflow-tooling 32 (opus)". No capacity refusal, no `--force`. Brief `…/briefs/wt32-builder.md` (branch from `workflow-tooling-30` while 30 is not landed). Review briefs written: `wt32-spec1.md`, `wt32-std1.md`.
- 11:33 EST: `DONE builder wt32-builder: 32 committed on workflow-tooling-32 at 5d77557 (built on workflow-tooling-30, since 30 is not on master); context-size test file 26/26, ./wf check green except the build step, which is the known worktree failure on this Mac`. `spawnSync` imported; amend test computes its author as `author-check.mjs` does (unchanged); 2 s timeout kept. Seen failing first: the cos37 end-to-end test and the amend test (expected "Test User", got "cookieninja799"). `./wf check`: test 906, workflow (selftest) 897. Not run: a real Herdr pane, only the stub. Must land after 30.
- 11:34 EST: `wt32-spec1` (Sonnet) `prompted` first try, `w6:p1J`, beside `wt32` in lane C (`w6:t8`); same-provider line as above.
- 11:34 EST: `DONE spec-review wt32-spec1: no findings`. All seven end-to-end cases run the hook script; cos label and the hanging stub (32 ms without the fix, under the 1.5 s floor; 2.04 s with it) fail first; the five hand-over cases cannot fail first (the broken hook always printed the hand-over line), and the ticket asks only for the cos case and the amend test. Amend test follows `AUTHOR_NAME`/`AUTHOR_EMAIL` from the config the module reads (`WF_CONFIG`), passed with the repo's config, the fixture config with other `GIT_AUTHOR_*` set, and a third author. Test file 26/26; selftest 897/0; `./wf check` all but the known build failure. Pane closed.
- 11:35 EST: `wt32-std1` (Sonnet) `prompted` first try, `w6:p1K`, beside `wt32`; same-provider line as above.
- 11:37 EST: `DONE standards-review wt32-std1: 1 finding (blocking: older hook tests reach the real herdr and 4 fail in a chief-of-staff pane)`. `context-size.test.ts:15`: `ENV` copies `process.env` (`HERDR_PANE_ID`, real PATH); with the import fixed, `run()` asks the real `herdr`. With `HERDR_PANE_ID` set and a cos stub: 22 pass, 4 fail (rounded size past 150k, last 256KB window, keeps previous count on api error, forgets count at compact boundary). Since 30 puts self-tests in `./wf check`, a chief of staff's check would go red on a correct tree. Fix: drop `HERDR_PANE_ID` from `ENV`. Mutations: import removed → 2 fail; `paneIsChiefOfStaff` always true → 6; label check always true → 6; timeout removed → hanging test fails (10.1 s). New tests isolated, temp dirs removed; amend test not weakened. Selftest 897/0; `./wf check` all but the known build failure. Scratch deleted. Pane closed.
- 11:38 EST: fix round 1 sent to `wt32` (`--resume`, Opus, `…/briefs/wt32-fix1.md`): test first in a cos-labelled stub pane, then drop `HERDR_PANE_ID` from `ENV`. Fix rounds: 1 of 6. Round-2 review: standards only (`wt32-std2.md`); spec had none and the fix is test isolation only.
- 11:38 EST: `DONE builder wt32-builder: 32 fix round 1 committed on workflow-tooling-32 at 50026bc (built on workflow-tooling-30); context-size test file 26/26, and 31/31 from a fake chief-of-staff pane; ./wf selftest 897 passed; ./wf check green except the build step, which is the known worktree failure on this Mac`. Seen failing first: the 4 named tests with `HERDR_PANE_ID=p1` and a cos stub.
- 11:39 EST: `wt32-std2` (Sonnet) `prompted` first try, `w6:p1M`, beside `wt32`; same-provider line as above.
- 11:40 EST: `wt32-std2` stopped on an approval card: a read-only `grep -nE "spawnSync|…|process\.env|PATH"` over `context-size.test.ts` and `preflight.test.ts`, caught by the shared settings rule `Bash(grep *.env*)`. My Yes (`herdr pane send-keys`) was refused by my own auto-mode check; under "Waits on the user".
- 11:40 EST: `wt31` (Opus, `--worktree workflow-tooling-31 --lane C`) `prompted` on the first try, `w6:p1N`, tab "Lane C: workflow-tooling 31 (opus)", while 32's review waits. Independent of 30 and 32 (from master). No `--force`.
- About 11:44 EST: from `cos37`: 30 landed (`4022d04`); main-PC selftest at `4022d04`: 890 passed, 4 failed (land.mjs end-to-end, branch names a ticket it lacks / builds a ticket; preflight.mjs, git identity FAIL locally / WARN in cloud; refuses a test hook env var outside `os.tmpdir()`; `scripts/push.mjs` end-to-end). Filed as workflow-tooling 33, queued after 31, Opus builder, review on the main PC. Retried the Yes on `wt32-std2`'s card: refused again.
- About 11:45 EST: hand-over at about 155k tokens (above).

## Waits on the user

- **An approval card in `wt32-std2`'s pane (`w6:p1M`, lane C), since 11:40 EST:** a read-only `grep` of two test files in the worktree for `spawnSync|…|process\.env|PATH`, held by the shared rule `Bash(grep *.env*)`. My Yes was refused by my own auto-mode check. Answer 1 (Yes) there, or tell me to.

Carried: `mac-coord7`'s and `mac-coord6`'s lists (guided-tour 24's camera layout question is there). New scratch copies a reviewer could not delete (`wt30-std2`): `/private/tmp/claude-501/s/111711910728/scratchpad/wt30-copy`, `…/wt30.tar`, `…/mutate.py`.

## Decided without the user

- 11:40 EST: started 31 while 32's review waits on a card (not in strict 30, 32, 31 order): 31 is independent and from master.
- 11:44 EST: 33 on the Opus builder row (diagnosis across two machines, causes unknown).
- 11:38 EST: 32's fix round 1 gets a standards re-review only, not a spec one: spec review 1 had no findings and the fix changes only the test file's environment.

## To file

## Friction

- 11:40 EST: a coordinator cannot answer a reviewer's approval card with `herdr pane send-keys`: my auto-mode check refuses it as undermining oversight, although `permissions.md` item 4 ("Before going away") grants it. Either the grant needs a mechanism the check accepts, or such cards go to the user.

## Models that ran

- Coordinator: Claude Opus 5.5 (`claude-opus-5-5`).
- `wt30-spec2`, `wt30-std2`, `wt32-spec1`, `wt32-std1`, `wt32-std2`: Claude Sonnet (review row 1, `--model sonnet`), same-provider review.
- `wt32`, `wt31`: Claude Opus (builder row, `--model opus`).

NEEDS coordinator mac-coord8: handed over at ~155k context; 30 landed (4022d04); 33 filed (main-PC selftest, 4 failures), queued after 31 on Opus; 32 fix round 1 at 50026bc, its round-2 standards review held on an approval card the user must answer (w6:p1M); 31 building (wt31, w6:p1N); guided-tour 24 held; a successor coordinator takes over from the hand-over.
