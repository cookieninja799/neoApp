# mac-coord4 report (Mac mini, `ai-server`, workspace `w6`, pane `w6:pE`)

Coordinator, Claude Opus (`claude-opus-5-5`), `supervised`. Brief: [coordinate-mac-4.md](coordinate-mac-4.md). Takes over from [mac-coord2-report.md](mac-coord2-report.md). Started 2026-12-11 about 08:40 EST.

Briefs I wrote: `/private/tmp/claude-501/s/042140979443/scratchpad/briefs/` on the Mac mini (lost on reboot). Dispatch retry: `…/scratchpad/retry-dispatch.sh` (retries a load refusal every 90 s; on a memory refusal reruns once with `--force`, the user's grant until 31 lands).

## Tickets

| Ticket | Builder | Round | Commit | Spec review | Standards review | State |
|---|---|---|---|---|---|---|
| 25 | `wt25`, Opus, `w6:p8`, lane C, worktree `~/projects/neoApp-workflow-tooling-25` | 3 | `7ae2f67` | round 3: `DONE spec-review wt25-spec3: no findings` | round 3: `DONE standards-review wt25-std3: 1 finding, not blocking (no test catches a wrong NUL split in land.mjs:223)` | zero blocking; builder rebasing onto `origin/master` and rechecking |
| 26 | Opus (to come) | | | | | waits on 25 |
| 29 | Sonnet (to come) | | | | | waits on 26 |
| 30 | Sonnet (to come) | | | | | waits on 29 |
| 31 | Sonnet (to come) | | | | | waits on 30 |

## Log

- 08:42 EST: preflight OK, `master` at `b6e5f30`. `w6` panes: `p1` (user), `p4` (`mac-coord1`, idle), `p5` (`sr12`), `p6` (`gt15`, blocked: `mac-coord3`'s), `p7` (`mac-coord2`, done), `p8` (`wt25`, done at `7ae2f67`), `pD` (`mac-coord3`). Left alone but `p8`.
- 08:43 EST: `wt25-spec3` (Sonnet) `prompted` on the first try, `w6:pG`, moved into lane C. `same-provider review: sonnet reviews a build from its own provider (anthropic) because every other provider's spec-review row is paused or out of usage (paused: [2] gemini-4-hydrogen-low until 2026-12-13T00:16:00-05:00, [3] gemini-4-hydrogen-medium until 2026-12-13T00:16:00-05:00; out of usage: [4] grok-4.7)`.
- 08:44 EST: `DONE spec-review wt25-spec3: no findings`. Both round-2 lows fixed; 785a150 and 6ef69f0 pass on their parents; code, code+docs and empty commits on an oddly named branch are refused; `./wf check` 824/824 tests, only the known build failure; a merge with current `origin/master` (34 behind) is clean. Its scratch clone could not be deleted: `/private/tmp/claude-501/s/615155403906/scratchpad/fx`. Pane closed.
- 08:45 EST: `wt25-std3` (Sonnet) `prompted` on the first try, `w6:pH`, moved into lane C. Same-provider line as above, with `standards-review`.
- About 08:48 EST: `DONE standards-review wt25-std3: 1 finding, not blocking (no test catches a wrong NUL split in land.mjs:223)`. Mutations: 9 tried, 8 caught, 1 survived (keeping `-z` but splitting on `\n`). Stubbed-empty git: `land --dry-run` refuses; `check-plans` with an empty `rev-list` fails closed. The finding goes under "To file" (code is correct today; a test-only fix would need one more review round). Scratch paths it could not delete: under "Waits on the user". Pane closed.
- 08:49 EST: zero blocking. Sent `wt25` (`--resume`, Opus) `…/briefs/wt25-rebase.md`: `./wf push --dry-run`, `git rebase origin/master`, `./wf check`, `./wf selftest`.

## Waits on the user

- **Scratch folders reviewers could not delete** (their harness refused the `rm`; not blocking any ticket). Carried from `mac-coord2`: see its report. New: `/private/tmp/claude-501/s/615155403906/scratchpad/fx` (`wt25-spec3`); `/private/tmp/claude-501/s/138036748799/scratchpad/{copy,bin,head.tar}` (`wt25-std3`; `copy/node_modules` is a symlink into the worktree, so delete the link, not through it). Who deletes them? (Ticket 23 is about a `./wf` command for this.)

## Decided without the user

None.

## To file

- **Workflow tooling 25 follow-up: no end-to-end test of the NUL split in `land.mjs:223`.** From `wt25-std3`: if `listed.split('\0')` became `split('\n')` while git keeps `-z`, every land test passes; the listing would read as one path, so a `<Plan> NN:` commit changing a `docs/` file and a later-sorting `src/` file would count as docs-only and its unfinished ticket would land. Correct today. Test asked: `./wf land --dry-run` end to end with such a commit on a branch not named `<plan>-NN` (the existing code+docs test calls `ticketRefs` directly).

## Friction

None yet.

## Models that ran

- Coordinator: Claude Opus 5.5 (`claude-opus-5-5`).
