# 32: The context-size hook never detects a chief of staff, and its test file's amend test fails

Parent spec: [../spec.md](../spec.md). Filed 2026-12-11 from a standards review of `7903d77` (the chief-of-staff change to `.agents/workflow/context-size.mjs`, pushed to `master` without a ticket or review) and a run of `.agents/workflow/tests/context-size.test.ts`.

## What to build

**1. Blocking: `paneIsChiefOfStaff()` always returns false.** `.agents/workflow/context-size.mjs` calls `spawnSync` (line 74) but never imports it (its imports are `node:fs`, `node:buffer`, `node:url`). The `ReferenceError` is thrown inside the `try`, so the `catch` returns `false` and no pane is ever told to rely on compaction; every pane still gets the hand-over line. The new test passes anyway because it calls `smartZoneLine(200_000, 150_000, true)` directly and never goes through `paneIsChiefOfStaff()` or `main()`.

Fix: `import { spawnSync } from 'node:child_process';`. Then add a test that runs the hook script end to end (as the neighbouring tests do, with a transcript past 150k) with a stub `herdr` first on `PATH` that prints `{"result":{"pane":{"label":"cos37 (opus)"}}}` and `HERDR_PANE_ID` set, and expects the "rely on compaction" line; the same with a label `lead-coord1 (opus)`, with `HERDR_PANE_ID` unset, with a stub that exits 1 or prints junk, and with no `herdr` on `PATH`: each expects the hand-over line (`LINE_200K`), exit 0, and no stderr. Also a stub that sleeps past the 2-second timeout: the hook returns the hand-over line within about 3 seconds.

Other points the review checked and found fine: `herdr` missing, `HERDR_PANE_ID` unset, a failing command and bad JSON all fall to `false` inside the `try` or the early return; `spawnSync` has a 2 s timeout, and `herdr` is only run when the transcript is already past the threshold (`smartZoneLine(tokens) !== ''` guards it), so a normal prompt pays nothing. The one cost is up to 2 s on a prompt past 150k in a pane where `herdr` hangs; the builder may lower it to 1 s and says so in Comments.

**2. `the settings against the scheduled run commands` > "names an amend the shared settings allow" fails** (test line 286): it hard-codes `Test User <user@example.com>`, but `AUTHOR_AMEND` is built from the real user author (`cookieninja799 <thommy799@gmail.com>`) when `./wf selftest` runs on this machine. Fix the test to compute its expectation the way `author-check.mjs` does (or set the author env the module reads for the test), without changing `author-check.mjs`.

**3. Overlap with ticket 30.** The other two failures in this file (`Write(.git/**)` and the `./wf land --dry-run` / `-x` cases) and making `./wf check` run `./wf selftest` are ticket 30's. Build 30 first or together; this ticket does not repeat them. Run the file with `node --test .agents/workflow/tests/context-size.test.ts`; seen 2026-12-11: 21 tests, 18 pass, 3 fail (those three). After 30 and this ticket the file is green, and the file must be run by `./wf check` (30's part 2).

**Blocked by:** None.

**Stops at:** None.

**Where:** local

**Removes:** Nothing.

**Size:** S. One import, one end-to-end test with a stub `herdr`, one test expectation; Sonnet can build it.

**Status:** ready-for-agent

- [ ] Tests first, seen failing: the end-to-end test with the `cos` label stub fails on current `master` (it prints the hand-over line); the amend test fails with the text above.
- [ ] `spawnSync` is imported; the end-to-end tests pass for the cos label, a non-cos label, `HERDR_PANE_ID` unset, a failing or junk-printing `herdr`, no `herdr`, and a hanging `herdr` (hand-over line, exit 0, within about 3 s).
- [ ] The amend test passes on this machine and on a machine with a different git author.
- [ ] `node --test .agents/workflow/tests/context-size.test.ts` has no failure other than ticket 30's two, or none if 30 has landed.
- [ ] `./wf check` passes.

## Comments

- 2026-12-11, filing: the chief-of-staff change itself (docs, label rule `^(cos|chief)`, the line text) was read and raised no other blocking finding. It had no ticket and no review; the review above is its Standards pass.
