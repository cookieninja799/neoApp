# Retro: the thirty-seventh chief-of-staff session, 2026-12-11

The first long-haul chief-of-staff session in neoApp ([shape](long-haul-chief-of-staff-2026-12-11.md)), omarchy, 2026-12-11, about 09:56 to 12:00 EST, pane `w7:p1`, `cos37 (opus)`. The user was away until about noon. Every change below is a **candidate**: nothing is decided. Previous retro: [retro-2026-12-08-twentysixth-cos-session](retro-2026-12-08-twentysixth-cos-session.md).

Source: the session's own handoff, [2026-12-11d](../handoffs/2026-12-11d-chief-of-staff.md) (its "Retro candidates" list), the long-haul wiki page, and `git log` on master up to `4304363`. **I did not read the transcript, the lead digest or any coordinator's report**, so causes below are the handoff's, not checked. Time stamps are the handoff's.

## What went well

- **Seven tickets landed through Sonnet subagents while the user was away**: guided-tour 15 (`d7d0b01`), workflow-tooling 26 (`acf04c6`), scene-rebuild 12 (`92efe27`), guided-tour 27 (`862f98f`), guided-tour 26 (`8bd9ee1`), workflow-tooling 29 (`63c3559`), workflow-tooling 30 (`4022d04`).
- **The lead coordinator swapped Mac coordinators three times without the chief of staff's help**: `mac-coord7` to `mac-coord8` (brief `b378295`, report `d823b36`), `mac-coord8` to `mac-coord9` (brief `6d14054`, hand-over ticket `d70fc71`). The chief of staff read the digest, not each report; the shape the user asked for worked on day one. (Handoff says `lead-coord2` started them; the lead was itself swapped from `lead-coord1`.)
- **Held what needed the user instead of landing a partial**: the guided-tour 24 fill fix `6724bd9` waited for the side-lit camera question, answered about 11:54 (`4304363`).
- **The user's words went into `permissions.md` with the quote** (`da2ef90`, `4304363`).
- **Compaction question stays open**: the wiki page asks the first long session to record whether it held. The handoff does not say it was tested; the session ended at about two hours, short of a day.

## What went wrong, with the strongest fix

### 1. Unreviewed tooling from a subagent shipped a dead code path (`7903d77`)

The context hook's chief-of-staff detection never ran (missing `spawnSync` import), so past 150k it still said "hand over", the opposite of the long-haul rule. It went to master from a subagent with no ticket and no review; a later review found one blocking bug. Fixed by workflow-tooling 32 (`a3d4f16`), still in review at the handoff.

- **Fix, code and check:** a self-test for `context-size.mjs` that runs it once with a `cos…` label and once without and asserts the two lines differ (it would have failed on the missing import). In `./wf selftest`; `./wf check` already runs it since workflow-tooling 30.
- **Fix, card:** the chief-of-staff card says a change to `.agents/workflow/`, `.claude/settings.json` or a hook gets a ticket and a review even when the user's words make it urgent. A judgment call recorded in the handoff is not a substitute.

### 2. Mac coordinators filled to 150k in 25 to 40 minutes (mac-coord3, 5, 7)

Three of the Mac coordinators swapped on the context limit, not on done tickets. Each swap costs a brief, a hand-over report and a new pane, and the lead coordinator pays it every time.

- **Fix, code:** a `./wf` command the coordinator runs to print its own pane's token count (the thirteenth retro's "readable coordinator context size", still open), so the hand-over is planned at 100k, not hit at 150k.
- **Fix, card:** the coordinator card says heavy reads (reviews, diffs, test output) go to Haiku or Sonnet subagents and only the verdict comes back. It already says this in the 12-08 brief; make it a card line. Not tested whether it was followed here: unread.

### 3. `./wf land` refused for master moving during its check (sr12 once, guided-tour 27 three times, workflow-tooling 30 once)

Five refusals, each a retry of a check that had already passed. Guided-tour 27 was refused three times because only `docs/` commits (reports and digests, every few minutes from the running coordinators) had arrived.

- **Fix, code:** `./wf land` skips the re-run when the commits that arrived touch only `docs/`. The user said yes on return (`4304363`, "wf land docs-only ticket"); mac-coord9 files it. Worth the ticket: the reports themselves cause the refusal.
- **Also:** keep coordinator reports and digests off `master`'s landing path (a separate branch or a path the land check ignores), which removes the cause. Needs a design decision; not decided here.

### 4. The digest watch woke on wording changes until narrowed

`watch-digest.sh` woke the chief of staff when the lead coordinator reworded a line. Each wake is context in a session meant to stay long.

- **Fix, code:** ship the watch as `./wf watch-digest`, matching only new NEEDS cells and new "Waits on the user" lines, so the next chief of staff does not rebuild it in the scratchpad. The narrowed version exists in `/tmp/claude-1000/s/266827346537/scratchpad/watch-digest.sh`, which a reboot or cleanup can clear.
- **Fix, wiki:** the long-haul page says the digest has a fixed line format so a watch can match it (today only a line per ticket is said).

### 5. The landing subagent misreported guided-tour 15's hash

It gave the gap-ticket commit, not the landing commit (the handoff has `d7d0b01` for 15, `485b192` is the gap tickets). The chief of staff relies on the subagent's report.

- **Fix, check:** `./wf land` prints the landing commit hash as its last line and the landing brief tells the subagent to quote that line, not `git log`. Better: the chief of staff verifies with `git branch --contains <hash>` plus the ticket id in the subject before it writes the hash anywhere. A card line; the code fix is the print.

### 6. The triage subagent closed guided-tour 25 as `wontfix` on a question already put to the user

The user then said "no it should be click drag like prototype" and 25 was reopened (`ready-for-agent` after connected-system 20). Closing was reversible here, but a `wontfix` hides the ticket from every queue the digest reads.

- **Fix, card or code:** the triage brief says a ticket with an open user question gets `needs-info` (see [triage-labels](../triage-labels.md)), never `wontfix`. Stronger: `./wf` refuses `wontfix` without a line "closed at the user's word: <quote>". Check this against the labels doc before ticketing; I did not.

## Interventions: my count

From the handoff only (no transcript read): the user's interventions were staffing 1 (the grant extended to session end, asked by the chief of staff), guidance 1 (the long-haul shape), reserved 1 (approval cards within limits), product 1 (the click-drag words, reopening 25). The handoff's header counts the same. This is the first session of the long-haul shape; the finish line at the start was a clean streak 0 and regression count 5 sessions, 9 staffing calls. This session adds no new staffing call by that list beyond the grant. I did not re-count.

## Candidates, in order

1. **`./wf land` skips the re-run on a docs-only arrival.** Item 3; five refusals; the user has said yes; mac-coord9 files it.
2. **A hook self-test and a "tooling gets a ticket and a review" card line.** Item 1; a dead path shipped on the one hook the long-haul shape depends on.
3. **A readable coordinator context size (`./wf` command).** Item 2; open since the thirteenth retro, three more 25 to 40 minute swaps.
4. **`./wf watch-digest` and a fixed digest line format.** Item 4; it exists only in a scratch file.
5. **`./wf land` prints the landing hash; the chief of staff verifies before writing it.** Item 5.
6. **Triage may not close a ticket with an open user question.** Item 6.

## Not shown

- The transcript, the digest and every coordinator report: nothing here is checked against them.
- Whether compaction held: the session was about two hours.
- The four failing self-tests (land, preflight identity, test-hook env, push) on the main PC at `4022d04`: filed as workflow-tooling 33 (`d70fc71`); this retro does not cover them.
