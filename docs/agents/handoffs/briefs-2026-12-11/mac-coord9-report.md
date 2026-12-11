# mac-coord9 report (Mac mini, `ai-server`, workspace `w6`, pane `w6:p1P`)

Coordinator, Claude Opus (`claude-opus-5-5`), `supervised`. Brief: [coordinate-mac-9.md](coordinate-mac-9.md). Takes over [mac-coord8-report.md](mac-coord8-report.md) (workflow-tooling 32, 31, 33; guided-tour 24 held). Started 2026-12-11 about 11:46 EST.

Briefs, `retry-dispatch.sh`, `wait.sh`: `/private/tmp/claude-501/s/309613779588/scratchpad/` on the Mac mini (lost on reboot), copied from `mac-coord8`'s.

## Hand-over (about 11:58 EST)

Wrapped up on the user's word (via `cos37`, 11:56): nothing in flight, nothing new started.

- **31 and 32: ready to land** (below), both rebased onto `origin/master` at about 11:57, selftest 898/898 and 897/897. Land from another machine (the Mac mini's worktree build fails).
- **33: stopped**, `NEEDS`: this Mac cannot `ssh pc` (three failures). Branch `workflow-tooling-33` at `8d584ce` holds only notes in the ticket (likely causes). The builder recommends a builder on the main PC (or omarchy) starting from those notes; the other way is an ssh key from the Mac to the PC, which only the user can add. Brief `…/briefs/wt33-builder.md` assumes ssh; rewrite it for a builder on the PC.
- **34: filed** (`ready-for-agent`, after 33, Sonnet). Not started.
- **Guided-tour 24: held.** The user's answer ("Yes, side-lit layout") is logged on its branch (`f2d140f`, not pushed). Waits only on connected-system 20 landing; then rebase, `--resume gt24` (Sonnet) with the side-lit layout at the head-on rocks, then Opus spec and standards reviews.
- **Panes left open** (lane C, `w6:t8` and its own tabs): `wt31` (`w6:p1N`), `wt32` (`w6:p1H`), `wt33` (`w6:p1S`), all idle; `gt24` (`w6:p14`). Reviews all closed. Close the builders' panes and worktrees after their tickets land.
- **Cleanup left:** `neoApp-scene-rebuild-12` worktree (see "Waits on the user"); branch `guided-tour-26` (landed after a rebase, kept); reviewer `wt31-std1`'s scratch in `/private/tmp/claude-501/s/019414357536/scratchpad/`.

## Tickets

| Ticket | Builder | Round | Commit | Spec review | Standards review | State |
|---|---|---|---|---|---|---|
| workflow-tooling 32 | `wt32`, Opus, `w6:p1H`, lane C, `~/projects/neoApp-workflow-tooling-32` | fix 1 | `d69bcbf` (rebased) | round 1: none | round 2: none | **ready to land** |
| workflow-tooling 31 | `wt31`, Opus, `w6:p1N`, lane C, `~/projects/neoApp-workflow-tooling-31` | build | `22f5e86` (rebased) | round 1: none | round 1: none | **ready to land** |
| workflow-tooling 33 | `wt33`, Opus, `w6:p1S`, lane C, `~/projects/neoApp-workflow-tooling-33` | build | `8d584ce` (notes only) | | | stopped: `NEEDS` (the Mac cannot reach the main PC over ssh) |
| guided-tour 24 | `gt24`, Sonnet, `w6:p14`, lane A | build 1 | `f2d140f` (answer logged) | | | held: connected-system 20 landing (the user answered: side-lit layout) |
| workflow-tooling 34 | Sonnet (to come) | | | | | filed, queued after 33 |

## Ready to land

### Workflow tooling 31: dispatch's capacity check reads macOS memory correctly

- **Merge danger:** none of the one-way doors. **Removes:** when it lands, the user's `--force` grant on ai-server ends; moving that entry of `docs/agents/permissions.md` to the history is the chief of staff's.
- **Branch** `workflow-tooling-31` at `22f5e86` (one commit), rebased onto `origin/master` after 30 landed (one conflict, the spec table, both rows `done`). Not pushed. Worktree `~/projects/neoApp-workflow-tooling-31`. Ticket Status: done on the branch.
- **Builder:** `DONE builder workflow-tooling-31: rebased onto origin/master, head 22f5e86 (spec.md conflict resolved, 30 and 31 both done); ./wf selftest 898 passed, 0 failed; ./wf check fails only on build (known on this Mac)`.
- **Reviews (Sonnet, same-provider: the gemini rows paused, grok out of usage):** `DONE spec-review wt31-spec1: none`; `DONE standards-review wt31-std1: none` (three mutations caught; the darwin reader falls back on empty output, exit 1, missing binary and a hang).
- **Summary:** on `darwin`, `readSystemCapacitySnapshot` reads `/usr/bin/memory_pressure -Q` (free percentage × total, pure parser `parseMemoryPressureAvailableGiB`, injectable reader and platform, 5 s timeout); Linux still reads `/proc/meminfo` `MemAvailable`; `os.freemem()` is the last fallback on both. Chose `memory_pressure` over the ticket's recommended `vm_stat` (Comments): the spec review accepts it and notes it is about 14 GiB more lenient than the `vm_stat` sum today.
- **Evidence:** live on ai-server, builder and spec review each: snapshot 60.16 GiB = 94% of 64 GiB, against `os.freemem()` about 32.5 GiB. Capacity-check tests 19/19; selftest 898/898.
- **Blast radius:** `./wf dispatch`'s capacity gate on macOS only. Revert undoes it.
- **Land from another machine:** `./wf land` runs `./wf check`, whose build step fails in a worktree on the Mac mini.

### Workflow tooling 32: the context-size hook detects a chief of staff, and its test file passes

- **Merge danger:** none of the one-way doors. Behaviour change to know: past 150k tokens, a pane labelled as a chief of staff now gets "rely on compaction" instead of the hand-over line (that was the intent of `7903d77`, which never worked: `spawnSync` was not imported). Every other pane, coordinators included, still gets the hand-over line.
- **Branch** `workflow-tooling-32` at `d69bcbf` (three commits: `b4c6659`, `9df5d35`, `d69bcbf`), rebased onto `origin/master` after 30 landed (30's commits dropped out; one conflict, the spec table, both sides kept). Not pushed. Worktree `~/projects/neoApp-workflow-tooling-32`. Ticket Status: done on the branch. 31 and 32 each change one row of `spec.md`; whichever lands second rebases past the other.
- **Builder:** `DONE builder wt32-builder: 32 rebased onto origin/master, head d69bcbf (d69bcbf, 9df5d35, b4c6659); only spec.md conflicted, both sides kept; ./wf selftest 897 passed, 0 failed; ./wf check green except the build step, which is the known worktree failure on this Mac`.
- **Reviews (Sonnet, same-provider):** spec round 1: none. Standards round 1: 1 blocking (the tests reached the real `herdr` through an inherited `HERDR_PANE_ID`), fixed in round 1; round 2 `DONE standards-review wt32-std2: no findings`. Fix rounds: 1 of 6. No spec re-review (`mac-coord8`'s "Decided without the user").
- **Summary:** `context-size.mjs` imports `spawnSync`; end-to-end tests run the hook with a stub `herdr` (cos label, `lead-coord1` label, no `HERDR_PANE_ID`, a failing stub, junk output, no `herdr`, a hang past the timeout); the amend test computes its author as `author-check.mjs` does; the tests drop `HERDR_PANE_ID` so they pass in any pane. `d69bcbf` corrects the Comments' stubbed-rerun figure to 26.
- **Blast radius:** the `UserPromptSubmit` context-size hook in every pane (one `herdr` call, 2 s timeout, only past 150k). Revert undoes it.
- **Land from another machine:** `./wf land` runs `./wf check`, whose build step fails in a worktree on the Mac mini.

## Log

- 11:46 EST: started; preflight OK, master at `6d14054`. Pane labelled.
- 11:47 EST: `wt31` had finished at 11:43: `DONE builder workflow-tooling-31: 31 committed on workflow-tooling-31 at cfd5ee4; capacity-check tests 19/19; ./wf check fails only on build (known on this Mac); selftest fails only the known context-size ×2 and h2h-judge` (the branch sits before 30 landed). Chose `memory_pressure -Q` over `vm_stat` (its Comments); live figure 60.16 GiB, 94% of 64 GiB, against `os.freemem()` 32.60 GiB. Its pane shows Claude Code's "Teach auto mode about your environment?" dialog; left alone.
- 11:48 EST: `wt31-spec1` and `wt31-std1` (Sonnet, `--builder-provider anthropic`, same-provider: the gemini rows paused, grok out of usage) `prompted` on the first try, moved into lane C tab `w6:t8`. No `--force`. Briefs `…/briefs/wt31-spec1.md`, `wt31-std1.md`.
- 11:48 EST: closed `wt30`'s pane (`w6:p1B`, landed).
- 11:48 EST: my Yes on `wt32-std2`'s card was refused by auto mode (see "Waits on the user").
- 11:49 EST: `wt33` (Opus, `--worktree workflow-tooling-33 --lane C`) `prompted` on the first try, `w6:p1S`, tab "Lane C: workflow-tooling 33 (opus)". Brief `…/briefs/wt33-builder.md` (reproduce and check over `ssh pc` in its own detached temp worktree; reviews to run on the main PC). Started while 31 is in review: 31's build is done and the two are independent (see "Decided without the user").
- 11:49 EST: `DONE spec-review wt31-spec1: none`. Its own live run matched the Comments (`memory_pressure -Q` 94%, snapshot 60.16 GiB, `os.freemem()` 32.33 GiB); accepts `memory_pressure` over `vm_stat`, noting a trade-off the Comments omit: about 14 GiB more lenient than the `vm_stat` sum today. `capacity-check.test.ts` alone 15/16 (a post-slot refusal case fails the same on master without selftest's fixture `WF_CONFIG`; 16/16 with it). `./wf check` all but the known build failure (906 tests); selftest the 3 known (pre-30 base). Pane closed.
- 11:50 EST: `DONE standards-review wt31-std1: none`. Mutations: parser ignoring the percentage, always null, and memory_pressure on linux each caught (2 tests fail per mutation). Darwin reader: `/usr/bin/memory_pressure -Q` via `execFileSync`, no shell, 5 s timeout; empty output, exit 1, missing binary and a hang each fall back to `os.freemem()` without throwing. No assertion loosened. Scratch delete refused: `/private/tmp/claude-501/s/019414357536/scratchpad/` (`mut.3pAwNF`, `mutate.mjs`, `reader.mjs`). Pane closed.
- 11:52 EST: zero blocking on 31. Sent `wt31` (`--resume`, Opus, `…/briefs/wt31-rebase.md`): rebase onto `origin/master`, `./wf check`, `./wf selftest`. The first send went into Claude Code's "Teach auto mode" dialog (selected Yes); I cancelled it with Escape and resent: `prompted`.
- 11:54 EST: from `cos37`, the user's answers ([permissions.md](../../permissions.md), "On return, 2026-12-11"). (1) Guided-tour 24: "Yes, side-lit layout"; logged in the ticket's Comments on its branch (`f2d140f` on `guided-tour-24`, not pushed). Still held: connected-system 20 has not landed. (2) Filed [workflow-tooling 34](../../../plans/workflow-tooling/issues/34-land-rebases-past-docs-only-commits.md) (`ready-for-agent`, queued after 33, Sonnet builder): after its check, `./wf land` rebases past new `origin/master` commits that `codeFiles()` finds docs-only, reruns only the plan check, at most 3 looks; otherwise refuses as today.
- 11:55 EST: `wt32-std2`'s card was answered by `cos37`: `DONE standards-review wt32-std2: no findings` (tests reach no real `herdr`; `./wf check` all but the known build failure, workflow step 897; note: the builder's "31 pass" in a stubbed rerun was 26 for the reviewer). Pane closed. Zero blocking: sent `wt32` (`--resume`, Opus, `…/briefs/wt32-rebase.md`): rebase onto `origin/master`, `./wf check`, `./wf selftest`, correct the 31/26 figure.
- 11:56 EST: from `cos37`, the user: wrap up, finish what is in flight, start nothing new (no 33, no 34 build, no gt24 resume).
- 11:57 EST: `wt33` had already stopped at 11:51: `NEEDS builder wt33-builder: How should ticket 33 reach the main PC from here? I recommend giving it to a builder on the main PC or omarchy, starting from my notes in the ticket. The other way is for you to set up an ssh key from the Mac to the PC, which only you can do because it means adding the key to the PC's authorized_keys.` Three ssh failures; no tests run. Commit `8d584ce` on `workflow-tooling-33` adds only notes (likely causes) to the ticket. My wait missed it; stopped.
- 11:57 EST: `wt31` done (see "Ready to land"); its wait also missed the line; stopped.
- 11:58 EST: `wt32` done (see "Ready to land").
- 11:49 EST: cleanup: removed worktrees `neoApp-workflow-tooling-30`, `-25`, `-26` (clean; all landed, 26 after a rebase, same subjects on master). Branches kept.

## Waits on the user

- ~~`wt32-std2` approval card~~: answered by `cos37` at about 11:50.
- **`neoApp-scene-rebuild-12` worktree:** landed; holds untracked reviewer screenshots (`docs/plans/scene-rebuild/runtime-checks/2026-12-11-ticket-12/shots-spec1/`). `git worktree remove --force` was refused by auto mode. Remove it, or say to keep the screenshots.

## Decided without the user

- `wt33` started before 31 is ready to land: the hand-over queued it "after 31" for builder order; 31's build is done, the tickets touch different files, and memory is ample (60 GiB available).

## Friction

- Claude Code's "Teach auto mode about your environment?" dialog sits on idle agent panes; a `--resume` prompt sent into it selects Yes and starts its setup flow (`unconfirmed`). Escape clears it. `./wf dispatch --resume` could check for it.
- Auto mode refuses coordinators' Yes on cards that permissions item 4 grants (third coordinator today). The user chose a fix: (b), coordinators answer cards (permissions.md, "On return", item 4).
- `wait.sh` missed the done lines of `wt31` and `wt33` (both ended while the Teach-auto-mode dialog or a narrow pane wrapped the line); reading the pane caught them. Fourth and fifth miss today.
- This Mac cannot `ssh pc`; ticket 33's "Where" assumed it could.

## Models that ran

- `mac-coord9`: Claude Opus 5.5, coordinator.
- `wt31`, `wt32`, `wt33`: Claude Opus, builders.
- `wt31-spec1`, `wt31-std1`, `wt32-std2`: Claude Sonnet, reviews (same-provider).

DONE coordinator mac-coord9: 31 and 32 ready to land (22f5e86, d69bcbf); 33 stopped, NEEDS a builder on the main PC or an ssh key from the Mac; 34 filed; guided-tour 24 held for connected-system 20 (the user's answer logged); wrapped up on the user's word
