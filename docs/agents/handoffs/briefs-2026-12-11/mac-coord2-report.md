# mac-coord2 report (Mac mini, `ai-server`, workspace `w6`, pane `w6:p7`)

Coordinator, Claude Opus (`claude-opus-5-5`), `supervised`. Brief: [coordinate-mac-2.md](coordinate-mac-2.md). Started 2026-12-11 about 00:58 EST.

Briefs I wrote: `/private/tmp/claude-501/s/678656741870/scratchpad/briefs/` on the Mac mini (this session's scratchpad, as the pc-coord8 brief says; lost on reboot).

## Hand-over (03:26 EST)

I stopped at about 154k tokens of context, at a phase boundary. Nothing is ready to land.

- **25:** `wt25` (Opus, `w6:p8`, lane C tab `w6:t8`, worktree `~/projects/neoApp-workflow-tooling-25`) finished fix round 2 at `7ae2f67` ("an empty file listing is not docs-only, paths read with -z, cat-file refusals tested"); idle, leave it open. **Next:** round 3 reviews, Sonnet, one at a time, `--cwd ~/projects/neoApp-workflow-tooling-25 --builder-provider anthropic`: a spec review (round 2's two lows: the ticket's `Decided without the user:` line, `-z`) and a standards review (round 2's blocker: stubbed-empty `diff-tree`; and its two test gaps: mixed code+docs commit, `cat-file` refusals), each mutating what changed. Briefs `wt25-spec2.md` / `wt25-std2.md` and the fix briefs `wt25-fix1.md` / `wt25-fix2.md` in the folder above show the shape. Then, at zero blocking: the builder brings the branch up to `origin/master` (`./wf push --dry-run`, then `git rebase origin/master`), reruns `./wf check`, and the coordinator writes ready to land. This is fix round 2 of 6.
- **26** (Opus, branched from `workflow-tooling-25`), then **29** (Sonnet builder, the user's word via the chief of staff), then **30** (Sonnet builder): not started. 26 is docs-only: build it on the branch `workflow-tooling-26` so 25's land gate finds its ticket by branch name. 29 edits `dispatch-core.ts` (PANE_ENV change at `870d355`). Reviews for a Sonnet build: per models.md (not Sonnet).
- **27 and 28:** not built, the user's "dont delete 27".
- **Open panes I started:** `w6:p8` (`wt25`) only. All reviewer panes are closed.
- **Expect capacity refusals:** see "To file", the macOS memory count, and the `--force` question under "Waits on the user". My retry loop: `/private/tmp/claude-501/s/678656741870/scratchpad/retry-dispatch.sh <dispatch args>` (every 90 s, 40 tries).
- **Pushing from the Mac mini** needs the per-command credential workaround under "Friction".

## Tickets

| Ticket | Builder | Round | Commit | Spec review | Standards review | State |
|---|---|---|---|---|---|---|
| 25 | `wt25`, Opus, `w6:p8`, lane C, worktree `~/projects/neoApp-workflow-tooling-25` | 3 | `7ae2f67` (round 3; round 2 `b6f32e7`, round 1 `1704850`) | round 1: `DONE spec-review wt25-spec1: 1 finding (medium: a docs-only commit prefixed <Plan> NN: is refused at land)` | round 1: `NEEDS standards-review wt25-std1: 2 findings (1 blocking) are reported above; will you delete, or allow me to delete, the scratch folders …/mut and …/tools?` | fix round 1 done 01:20 EST; round 2 reviews: spec 2 low, standards 1 blocking + 2; fix round 2 done 03:26 EST at `7ae2f67`; round 3 reviews not started (hand-over) |
| 26 | | | | | | waits on 25 |
| 29 | Sonnet (to come) | | | | | queued after 26: the chief of staff relayed the user's approval, 2026-12-11 ("sonnet for well specified smaller tickets", permissions.md); 29 edits `dispatch-core.ts` (PANE_ENV change landed at `870d355`); reviews per models.md |
| 30 | Sonnet (to come) | | | | | queued after 29: the chief of staff, 2026-12-11 (selftest failures; `./wf check` does not run `./wf selftest`); ready-for-agent on `master` at `941c009`; reviews per models.md |
| 27 | | | | | | not built: the chief of staff relayed the user, 2026-12-11, "dont delete 27"; set to wontfix on `master` by the chief of staff; ticket file left alone (28 not built either) |

## Log

- 01:00 EST: preflight OK, `master` at `df44335`. `w6` had `p1` (user), `p4` (`mac-coord1`), `p5` (`sr12`), `p6` (`gt15`); left alone. `wt25` dispatched: `prompted`, `w6:p8`, tab "Lane C: workflow-tooling 25 (opus)", label `wt25: builder (opus, trusted)`.
- About 01:05 EST: the chief of staff relayed the user's "dont delete 27": 27 and 28 are not built here; 27 set to wontfix on `master` by the chief of staff.
- 01:09 EST: `DONE builder wt25: workflow-tooling 25 committed on workflow-tooling-25 at 1704850; check passes but for build, which fails the same on master on the Mac mini`. The builder logged one `Decided without the user:` in the ticket (the coordinator-report done-line rule starts at `reportLintFrom: 2026-12-12`, so today's reports are not blocked). `./wf selftest` has three failures (`context-size.test.ts` ×2, `h2h-judge.test.ts`) that fail the same on `master`.
- 01:10 EST, spec-review dispatch: `same-provider review: sonnet reviews a build from its own provider (anthropic) because every other provider's spec-review row is paused or out of usage (paused: [2] gemini-4-hydrogen-low until 2026-12-13T00:16:00-05:00, [3] gemini-4-hydrogen-medium until 2026-12-13T00:16:00-05:00; out of usage: [4] grok-4.7)`. Then refused for capacity: `Insufficient capacity: 1m load 15.56 across 15 CPUs (1.04/CPU) exceeds max 1.00/CPU (… activeAgents=6)`. Retrying every 90 s, no `--force`.
- 01:09 EST: the retry went through on its first try: `wt25-spec1` `prompted` in `w6:p9` (Sonnet), moved into lane C's tab `w6:t8` beside `wt25`.
- 01:12 EST: spec review done, 1 finding (medium): `.agents/workflow/land-decision.ts:133,148` treats any `<Plan> NN:` commit subject as building ticket NN, so a docs-only branch that files a ticket or records an answer (as `785a150`, `6ef69f0` on `master`) is refused, against the ticket's "a docs commit lands as today"; reproduced by the reviewer in a scratch clone. The reviewer also notes the builder's `reportLintFrom` sentence misleads (reports are dated by folder, so `briefs-2026-12-11/` reports are never linted), and leaves pointers for 26 (builder.md and coordinator.md still say who sets Status; `zz02`-style branch names escape ticket detection; `--dry-run` ignores open boxes on done tickets). `wt25-spec1`'s pane closed after its report was read. Same-provider line for the standards review is the same as the spec review's, with `standards-review`. `wt25-std1` `prompted` at 01:12 in `w6:pA`, moved into lane C.
- 01:16 EST: standards review done. Blocking: `.agents/workflow/land.mjs:223-225`, the land gate passes when the ticket lookup is empty (`git ls-tree` stubbed to exit 0 with no output: `./wf land p-02 --dry-run` says "Dry run OK" with no `ticket:` line; a non-zero `ls-tree` exit is read as "no such ticket"). Not blocking: no test covers `check-plans.mjs:65` passing the trunk's commits to `done-commit-not-on-trunk` (removing `trunkCommits(repoRoot)` leaves all tests green). Every other mutation (land refusal ×5, `done-commit-not-on-trunk` ×4, `report-done-line` ×3) was caught by a named test. Pane `w6:pA` closed after its report was read.
- 01:17 EST: fix round 1 sent to `wt25` (`./wf dispatch --resume wt25 builder …/briefs/wt25-fix1.md --model opus`, `prompted`): both reviews' findings plus the misleading `reportLintFrom` sentence.
- 01:20 EST: `DONE builder wt25: workflow-tooling 25 fix round 1 committed on workflow-tooling-25 at b6f32e7; all four findings fixed test-first; check passes but for build, which fails the same on master on the Mac mini`. New `Decided without the user:` in the ticket: a `<Plan> NN:` commit subject names a ticket only when that commit changes a file outside `docs/`, judged per commit; the `<plan>-NN` branch name counts whatever changes.
- 01:21 to 01:30 EST and on: the spec re-review (`wt25-spec2`) refused for capacity on every try, now on memory: `Insufficient capacity: projected available memory 1.54 GiB (3.04 GiB available - 1.50 GiB per agent) is below …` (available memory fell from 25.6 GiB at 01:10 to about 3 GiB; no single process stands out in `ps`; my only live agent is the idle `wt25`). Retrying every 90 s for up to an hour, no `--force`.
- 02:19 EST: gave up after 40 tries (01:21 to 02:19), every one refused for memory (last: `projected available memory 0.82 GiB (2.32 GiB available - 1.50 GiB per agent)`). Cause found: on macOS `capacity-check.ts:128` falls back to `os.freemem()`, which counts only free pages. `vm_stat` at 02:20: free 155,759 pages (2.4 GiB) but inactive 1,185,695 pages (18.1 GiB) and speculative 7,642; `memory_pressure -Q`: "System-wide memory free percentage: 58%" of 64 GiB. So the machine has room; the check undercounts. `--force` is the user's call, so I did not use it. Retrying again from 02:21.
- 03:17 EST: after 37 more refusals (02:21 to 03:15; the check's "available" fell to 0.32 GiB at 03:09), try 38 went through: `wt25-spec2` (Sonnet) `prompted` in `w6:pB`, moved into lane C. The `--force` question stands for the next dispatches.
- About 03:35 EST: `DONE spec-review wt25-spec2: 2 findings, both low (a docs-only build on an unconventionally named branch passes the gate; a non-ASCII docs path is wrongly refused)`. The round-1 finding and the land-gate fix both hold (785a150 and 6ef69f0 pass on their parents; a code commit on an oddly named branch is refused). Low 1: the ticket's `Decided without the user:` says "a real build always has a commit outside docs/", false for a docs-only ticket on a branch not named `<plan>-NN` (fixture: "Workflow tooling 26: trim the builder card" on `trim-prose` passed while 26 said ready-for-agent); fix asked: correct that line. Low 2: `land.mjs:221` runs `diff-tree --name-only` without `-z`, so a non-ASCII docs path is quoted and refused (errs safe); fix asked: `-z`, split on NUL. Both go to the builder with the standards re-review's findings. Pane `w6:pB` closed. Standards re-review `wt25-std2` (Sonnet) `prompted` 03:19 on the first try, `w6:pC`, moved into lane C.
- About 03:22 EST: `DONE standards-review wt25-std2: 3 findings, 1 blocking (the land gate passes when git diff-tree returns nothing)`. Round-1 blocker fixed. Blocking: `land.mjs:221` / `land-decision.ts:153`, a stubbed `diff-tree` that exits 0 with no output makes `./wf land some-work --dry-run` say "Dry run OK". Not blocking: no test for a commit touching both code and docs; no test for the `cat-file` refusals at `land.mjs:130-134`. Mutations: 10 tried, 3 survived (the three findings). Scratch copy not deleted (its `rm` was refused): see "Waits on the user". Pane `w6:pC` closed.
- 03:23 EST: fix round 2 sent to `wt25` (`…/briefs/wt25-fix2.md`, `prompted`): the standards blocker and two test gaps, and the spec re-review's two lows.
- About 01:12 EST: the chief of staff queued 29 (Sonnet builder) after 26, and 30 (Sonnet builder) after 29.

## Waits on the user

- **`--force` for review dispatches on the Mac mini while the capacity check undercounts (asked 02:21 EST).** Ticket 25's re-reviews cannot start: dispatch has refused for memory since 01:21, but the refusal is the macOS measuring bug under "To file", not real pressure (58% of 64 GiB free; load is fine). May I pass `--force` to `./wf dispatch` on this machine until that is fixed? Without it, 25, 26, 29 and 30 wait until free pages happen to rise above about 3 GiB. Retries keep running meanwhile.

- **Two scratch folders left by `wt25-std1`.** Its `rm -rf` of its mutation copy was refused by its permission check, so it ended `NEEDS` asking who deletes `/private/tmp/claude-501/s/989047099002/scratchpad/mut` and `/private/tmp/claude-501/s/989047099002/scratchpad/tools` on the Mac mini. They are a `git archive` of tracked files (no `.env.local`). I did not delete them in its place: a delete the reviewer's permissions refused is the user's call. Not blocking any ticket. `wt25-std2` left the same kind: `/private/tmp/claude-501/s/213177207407/scratchpad/{mut,mut.tar,mutate.py,stubs.py}`. (The same thing happened on the main PC on 2026-12-08: permissions.md, the coordinator grant; ticket 23 is about a `./wf` command for it.)

## Decided without the user

None.

## To file

- **Dispatch's capacity check undercounts memory on macOS.** `.agents/workflow/capacity-check.ts:120-128` reads Linux `MemAvailable`, else `os.freemem()`; on macOS that is free pages only, without inactive, speculative or purgeable pages, which macOS reclaims at once. On the Mac mini at 02:20 EST: 2.4 GiB "available" by the check, 58% free by `memory_pressure`. Every dispatch was refused for an hour with 64 GiB and no real pressure. Fix: on darwin, read `vm_stat` and count free + inactive + speculative + purgeable (as Activity Monitor's "available" does), with a test on a captured `vm_stat` sample.

- **The build fails in a worktree on the Mac mini.** `npm run build` (the build step of `./wf check`) fails on `master` too (`./wf baseline -- npm run build`, run by `wt25`): Next.js loads `next` from `~/projects/neoApp/node_modules` and cannot find `next/package.json` from the worktree. So `./wf land` from this machine would fail at its check; land from another machine, or fix how worktrees get `node_modules` here.
- **`./wf selftest` red on `master` on the Mac mini:** `context-size.test.ts` (2) and `h2h-judge.test.ts` (1), per `wt25`.

## Friction

- 01:02 EST, `./wf push` on the Mac mini: `Push refused: git push failed: fatal: could not read Username for 'https://github.com': terminal prompts disabled.` Fetch works, push does not: the only credential helper is the system `osxkeychain`, which has no stored token, and `gh` is signed in but not set as git's helper (`gh auth setup-git` was never run; it would edit the user's global `~/.gitconfig`, so I did not). Worked around per command, no file changed: `GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=credential.https://github.com.helper GIT_CONFIG_VALUE_0='!gh auth git-credential' ./wf push` pushed (it also prints `fatal: failed to store: -25308`, the keychain refusing to save from a non-GUI session; harmless). For the user: running `gh auth setup-git` once on the Mac mini would make plain `./wf push` work; worth a line in `environments.md`.

## Models that ran

- Coordinator: Claude Opus 5.5 (`claude-opus-5-5`).
- `wt25`: Claude Opus (Assignment builder row 4, `--model opus`).
- `wt25-spec1`, `wt25-spec2`: Claude Sonnet (spec-review row 1), same-provider review.
- `wt25-std1`, `wt25-std2`: Claude Sonnet (standards-review row 1), same-provider review.
- Report extraction: four Claude Haiku subagents of this session.

NEEDS coordinator mac-coord2: handed over at ~154k context with 25 at 7ae2f67 awaiting round-3 reviews and 26, 29, 30 not started; may the next coordinator pass --force to ./wf dispatch on the Mac mini while the capacity check undercounts macOS memory?
