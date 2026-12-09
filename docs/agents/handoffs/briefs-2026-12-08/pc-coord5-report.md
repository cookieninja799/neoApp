# pc-coord5 report (main PC, 2026-12-08)

What came before: [pc-coord4-report.md](pc-coord4-report.md). Coordinator (Claude Opus 5.5, `supervised`), pane `wM:pW` (tab `wM:t9`), started from [coordinate-pc-5.md](coordinate-pc-5.md). It lands nothing. Times are the main PC's clock (EST).

## Tickets

| Ticket | Round | Commit | Spec review | Standards review | State |
|---|---|---|---|---|---|
| guided-tour 02 | re-review of round 4 | `bc12d7c` | `gt02-spec5` (`wM:pZ`, Sonnet) dispatched 03:26 (brief `/tmp/claude-1000/s/277778657204/scratchpad/briefs/rereview5-gt02-spec.md`); `blocked` 03:26:58 on the card under "Waits on the user" | `gt02-std5` (`wM:p0`, Sonnet) dispatched 03:26 (`rereview5-gt02-standards.md`); working. Both moved into `wM:t5`. | builder done line 03:25:57: "DONE builder gt02: fix round 4 at bc12d7c on guided-tour-02 (not pushed). ./wf check OK, 722 tests; runtime check 252/252 twice (second under four CPU hogs). Open: Earth's first showing at 667×375 and 640×360 is about 3 s, not 2 s, because the disc covers every place until then." Its report: one mutation (inside places before outside) fails no test; the held Moon caption may cross a NEO's name row during a drag's easing, unchecked; branch 5 ahead, 37 behind `origin/master`. Earlier: | `gt02` (`wM:p8`) interrupted mid-round (see the restart below; `./wf check` had passed at 722 tests, mutation batches were running); told at 01:22 to go on, working. 02:57: runtime run 1 passed 252/252 on the final code; run 2 under four `yes` hogs going |
| guided-tour 03 | re-review of round 4 | `51bf361` | `gt03-spec4` (`wM:pR`), 01:27:28: "DONE spec-review gt03-rereview4: 4 findings (1 blocking: item 1 fixed only for the named cases, slider focus and fold lost, and a fold reopens, at 1024 px far and 1150 px close; 3 not blocking: pill needs `pointerType` touch so old iOS shows none, coarse-pointer readout fold slider 24 px and Closest today 33 px, Shift+Tab note); runtime check 499 passed, 0 failed". Blocking: crossing the fold point by the visitor's own PageDown/PageUp unmounts the open fold and drops focus to body; a hidden fold reopens by itself (`DimLine.tsx:486-489`). Notes: `/tmp/claude-1000/s/277778657204/scratchpad/gt03-spec4-findings.md`. Pane closed after its full report was read. | `gt03-std4` (`wM:pS`), 01:42 by its pane: "DONE standards-review: gt03-fix4: 5 findings (item 3 not fixed, blocking; the other four non-blocking); scratch copy not deleted, `rm -rf` refused". `./wf check` 634 green; items 1, 2, 5 fixed; item 4 works in the browser, no unit test. Blocking: eight mutations of the new rules (effect deps `[]`, `observe()` removed, `tappedAfterPick` call removed, `data-neo-id` removed, `scenePicks` unrecorded, `useCoarsePointer` false, copy never removed, copy not inert) all leave the 634 tests green; only `check.mjs` (outside `./wf check`) catches most. Pane closed after its full report was read. | **fix round 5 sent 02:42** (`/tmp/claude-1000/s/277778657204/scratchpad/briefs/fix-gt03-5.md`; 2 blocking: the fold crossing / focus rule, the eight mutations guarded inside `./wf check` with no new dependency; 3 not blocking: `pointerType` fallback, 44 px in the full line's fold on coarse pointers, `copy.remove()` in `finally`). `gt03` working. Round 6 would be the stop line. 02:57: its Comments for round 5 are written (all five items, one `Decided without the user:` line: "Distance from Earth" and Key have no place on the compact line; held while the line folds, focus goes to More, opened, and back); runtime run 1 going. Its pane shows 2% until auto-compact (chief of staff): read its done line against the brief item by item. |

## Restart (seen 01:22 EST, 2026-12-09)

All panes in `wM` came back with new terminal ids, every agent `idle`, every background run gone ("2 background shell command tasks didn't finish before the previous session ended"); gt02's last mark is "done Tuesday 10:41 PM". My three waits died too. No pane had a done line. At 01:22 each of `gt02`, `gt03-spec4`, `gt03-std4` was told by `herdr agent prompt` to rerun its lost runs and carry on to its done line (reviewers: no `.env` in a grep, delete scratch before the done line). New waits started.

## From the user (via the chief of staff)

- pc-coord4's 22:02 decision (tablets and touch screens put all three guided-tour 02 captions on the bottom edge once distances compress): "yes to both". `gt02` was told at 01:22 to add "(confirmed by the user, 2026-12-09: yes to both)" beside that `Decided without the user:` line on the ticket in this round's commit. Check it is there at ready to land.

## Waits on the user

- **03:26:58 `gt02-spec5` (`wM:pZ`, tab `wM:t5`) is `blocked`** on: "Rule Bash(grep *.env*) from shared project settings overrides auto mode. Do you want to proceed? 1. Yes 2. No", for `grep -n "writeFile\|mkdir\|process.argv\|process.env\|BASE\|localhost\|__dirname\|import.meta" docs/plans/guided-tour/runtime-checks/2026-12-08-ticket-02/check.mjs | head -40` (reads no `.env` file; its brief said never to put `.env` in a pattern). Left for the user; Yes lets it go on. Guided-tour 02's spec re-review waits on it.
- Cleared: `gt03-std4`'s scratch copy `/tmp/claude-1000/s/487768237232/scratchpad/mut` (deleted by the user, per the chief of staff); `gt03-std4`'s `Bash(grep *.env*)` card (answered before the restart); `gt03-spec4`'s scratch folders and the three in pc-coord4's report (deleted by the user, per the chief of staff).

## Where the briefs are

`/tmp/claude-1000/s/277778657204/scratchpad/briefs/` (a copy of pc-coord4's, plus mine). Wait script: `/tmp/claude-1000/s/277778657204/scratchpad/waitline2.sh`.

## To file

## Decided without the user (pc-coord5)

- 02:42, guided-tour 03 fix round 5, item 2: the tests asked for must not add a dependency (no jsdom, happy-dom or testing-library; the builder card: no new dependency without a ticket and the user's yes). The builder guards the rules with `react-dom/server` and injected-fake seams, or sends `NEEDS` naming the dependency it would need.
- 02:42, item 1: when the layout changes under the visitor (their key press crosses the fold point, or a resize), the focused control stays focused with its container open in the new layout; a fold the layout hides is closed, not reopened later. From the ticket's keyboard criterion and round 4's rule.

## Friction

- About 02:50 EST my own session restarted (new session id, waits gone; the harness says my scratchpad "is no longer available", though its files are still on disk and no new one was named). Waits on `gt02` and `gt03` started again at 02:58 from the same script; my briefs stay in `/tmp/claude-1000/s/277778657204/scratchpad/briefs/`.

- **My wait on `gt03-std4` missed its done line (found by the chief of staff at 02:42).** The line was `DONE standards-review: gt03-fix4: ...`; the wait script's pattern `^[[:space:]]*(● )?(DONE|NEEDS) [a-z-]+ ` needs a space after the role word, and here a colon came first, so it never matched and the script went back to waiting for `working`, which never came. Changed to `(DONE|NEEDS)[[:space:]:]` in `/tmp/claude-1000/s/277778657204/scratchpad/waitline2.sh`; the old wait stopped. The `gt02` wait still runs the old pattern; a builder line `DONE builder gt02: ...` matches it.

- About 22:41 to 01:22 EST: a restart (machine or Herdr) killed every session's background runs; reviewers and the builder had to be prompted to go on, and lost runs are rerun.
- `gt03-std4` tried `tail -f` on a background task's output and a Monitor with `until ... do sleep` loops; the one-command hook refused the Monitor forms. Told to wait for the completion notification instead.

## Models that ran

- Coordinator: Claude Opus 5.5 (this session).
