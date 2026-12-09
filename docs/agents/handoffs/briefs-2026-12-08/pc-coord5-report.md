# pc-coord5 report (main PC, 2026-12-08)

What came before: [pc-coord4-report.md](pc-coord4-report.md). Coordinator (Claude Opus 5.5, `supervised`), pane `wM:pW` (tab `wM:t9`), started from [coordinate-pc-5.md](coordinate-pc-5.md). It lands nothing. Times are the main PC's clock (EST).

## Tickets

| Ticket | Round | Commit | Spec review | Standards review | State |
|---|---|---|---|---|---|
| guided-tour 02 | fix round 4 (`fix-gt02-4.md`) | `bf6ec3c` (round 3) | — | — | `gt02` (`wM:p8`) interrupted mid-round (see the restart below; `./wf check` had passed at 722 tests, mutation batches were running); told at 01:22 to go on, working |
| guided-tour 03 | re-review of round 4 | `51bf361` | `gt03-spec4` (`wM:pR`), 01:27:28: "DONE spec-review gt03-rereview4: 4 findings (1 blocking: item 1 fixed only for the named cases, slider focus and fold lost, and a fold reopens, at 1024 px far and 1150 px close; 3 not blocking: pill needs `pointerType` touch so old iOS shows none, coarse-pointer readout fold slider 24 px and Closest today 33 px, Shift+Tab note); runtime check 499 passed, 0 failed". Blocking: crossing the fold point by the visitor's own PageDown/PageUp unmounts the open fold and drops focus to body; a hidden fold reopens by itself (`DimLine.tsx:486-489`). Notes: `/tmp/claude-1000/s/277778657204/scratchpad/gt03-spec4-findings.md`. Pane closed after its full report was read. | `gt03-std4` (`wM:pS`): the card was answered, it then ran until interrupted, no done line; told at 01:22 to go on | waits on both reviews |

## Restart (seen 01:22 EST, 2026-12-09)

All panes in `wM` came back with new terminal ids, every agent `idle`, every background run gone ("2 background shell command tasks didn't finish before the previous session ended"); gt02's last mark is "done Tuesday 10:41 PM". My three waits died too. No pane had a done line. At 01:22 each of `gt02`, `gt03-spec4`, `gt03-std4` was told by `herdr agent prompt` to rerun its lost runs and carry on to its done line (reviewers: no `.env` in a grep, delete scratch before the done line). New waits started.

## From the user (via the chief of staff)

- pc-coord4's 22:02 decision (tablets and touch screens put all three guided-tour 02 captions on the bottom edge once distances compress): "yes to both". `gt02` was told at 01:22 to add "(confirmed by the user, 2026-12-09: yes to both)" beside that `Decided without the user:` line on the ticket in this round's commit. Check it is there at ready to land.

## Waits on the user

- **Scratch folders for the user to delete**: `gt03-spec4` was refused its delete and left `/tmp/claude-1000/s/944897457341/scratchpad/` `probe/`, `check-copy/`, `old/`, `old.tar` (it says no `.env.local`). Not deleted by this coordinator.
- 22:15 `gt03-std4` was `blocked` on the `Bash(grep *.env*)` card; answered before the restart (its pane shows it ran on). Nothing open.
- The scratch folders under "Waits on the user" in pc-coord4's report: still the user's, untouched.

## Where the briefs are

`/tmp/claude-1000/s/277778657204/scratchpad/briefs/` (a copy of pc-coord4's, plus mine). Wait script: `/tmp/claude-1000/s/277778657204/scratchpad/waitline2.sh`.

## Decided without the user

## To file

## Friction

- About 22:41 to 01:22 EST: a restart (machine or Herdr) killed every session's background runs; reviewers and the builder had to be prompted to go on, and lost runs are rerun.
- `gt03-std4` tried `tail -f` on a background task's output and a Monitor with `until ... do sleep` loops; the one-command hook refused the Monitor forms. Told to wait for the completion notification instead.

## Models that ran

- Coordinator: Claude Opus 5.5 (this session).
