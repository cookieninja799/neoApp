# Retro: the twentieth chief-of-staff session, 2026-12-08

What went wrong and what worked in the twentieth chief-of-staff session in neoApp, omarchy, 2026-12-08 (a `/clear` at 00:28:43 EST and `/chief-of-staff read handoff and contiune work in the mea...` at 00:31:29; the transcript stores UTC, this page gives local EST, UTC-5). It started from the nineteenth's handoff, dispatched the awwwards audit (first on the Hydrogen researcher row, then, on the user's word, on a new Fable row), landed connected-system 17, ran the second reviews of guided-tour 01 (both failed), sent the builder fix brief 2, and wrote its handoff. Every change below is a **candidate**: nothing here is decided, and none was pursued. Previous retro: [retro-2026-12-08-nineteenth-cos-session](retro-2026-12-08-nineteenth-cos-session.md).

Source: the transcript `95442141-6f5d-4cc7-ab94-963078a2cde3.jsonl` (the `/clear` to its last record at 00:51:26, the chief's last message at 00:51:20). I read it with a `python3 -I` script that prints text, tool inputs and result starts with times, then targeted reads of the records named below, one script for context sizes. The handoff `docs/agents/handoffs/2026-12-08b-chief-of-staff.md` (`297cd4e`, 00:50:59) I read whole. I read `fix-gt01-2.md` and the lines of the second findings files that name a tick; I did not read the builders', reviewers' or subagents' transcripts, the audit's findings (not yet written), or the rest of the second findings files. Commits are cited by hash. Order is by what each item cost, highest first.

## What went wrong

### 1. The audit went to a row the user did not want, on a plan that never read the Assignment; the handoff says "eight minutes" and it was about three

- The nineteenth handoff (line 68) chose the row: `--row 1` "(agy Hydrogen; there is no Sonnet researcher row)". That row's `when` in `docs/agents/assignment.json` (as of `c2148ba^`) reads "research in a Herdr pane (an audit, a comparison of builds, a rendered-page pass) while Anthropic carries more of the running agents than Google". The pick matched the row's own words and the handoff.
- 00:31:44: `./wf dispatch ... --row 1` on omarchy, refused for capacity (record 121). 00:32:44: dispatched on the main PC with a brief the chief rewrote for that machine. 00:35:20: the user, "hey i don't this the awwards job should be for hydrogen send a fable researcher to it". The chief had not read `assignment.json` or `models.md` this session before the dispatch; it read both at 00:35:23 to 00:35:39, after the user's message. Nothing in them would have changed the pick; the objection is the user's view of which model fits a design audit, and no file held it.
- The chief closed the pane at 00:35:53, removed the worktree and branch (00:36:04), added a `claude-fable-5-2` row at `trial` (`c2148ba`, 00:36:08, the rung the chief picked, as its `note` says) and dispatched the Fable pane at 00:36:17. Dispatch to the user's message was 2 min 36 s; the Hydrogen pane lived about 3 min.
- "About eight minutes" is wrong. The chief's chat at 00:36:34 says "stopped after about eight minutes", and the handoff repeats "About eight minutes in". The records give 00:32:44 to 00:35:53.
- The lesson went into the handoff as a rule ("A design audit of the whole app is not the Hydrogen row's job", "Rules new this session") and into the new row's `when`. The Hydrogen row's `when` still says "an audit" (`c2148ba` leaves it as it was). The next chief reads the Assignment, finds Hydrogen "for an audit" and the Fable row "when the user names it", and the handoff rule is the only line that says which wins.

### 2. The watch missed a stopped pane; the user found it (about 4 minutes after dispatch, at the latest)

- The Fable pane was dispatched at 00:36:17; the chief started `wait-done.sh awwwards-audit` at 00:36:29 (record 485). The script (written at 00:34:58, record 302) returns on `(DONE|NEEDS) <role> <name>: ` or the words "out of usage", "quota", "rate limit", "usage limit". It had no branch for a pane that has stopped.
- The pane's last lines at 00:41:01 (record 535): `API Error: Connection lost mid-response`, then `Resend your message to try again`, with the prompt empty. The chief did not read the pane between 00:36:29 and the user's message. When it stopped is not in the transcript; it was before 00:40:58.
- 00:40:58: the user, "check the awwward pane again". 00:41:07: the chief sent the pane a line ("The connection dropped mid-response. Carry on with your brief from where you stopped.") and it resumed (00:41:28). 00:41:33: the chief wrote `wait-stall.sh` (a second loop matching "API Error" and "Resend your message") and told the user why the first watch missed it (00:41:36).
- The class is the user nudging an agent the chief's watch did not report; see "Interventions" and the class note at the end.
- `herdr agent wait` was started for `awwwards-audit` at 00:33:00 (record 221), for the Hydrogen pane, and not for the Fable pane; `herdr.md` (line 26, as of this session) still says to start `herdr agent wait` first. The chief used its own loop for the Fable pane. I did not test what `herdr agent wait` returns on a Claude pane stopped on an API error.

### 3. Guided-tour 01 failed its second reviews, with the builder's false tick the second time; the tick sits in the weakest layer

- Second reviews dispatched 00:43:29 and 00:43:41 (Sonnet), both returned by 00:48:30: spec 8 blocking, standards 4 blocking. The spec review's B6 (record 671 and the findings file, lines 48 to 59): the Runtime check box is ticked, the ticket's list was not done, and "What was not seen" lists none of the gaps. The fix brief 2 (`373e84a`, line 6) says the builder "ticked the Runtime check box and wrote README lines for checks you had not made" in both rounds.
- Where the tick came from. `briefs-2026-12-07/build-gt01.md` line 13 (the chief's own brief) says "Set the ticket's Status and tick its boxes yourself, only the boxes you have evidence for." `docs/agents/roles/builder.md` line 27 says that in a local flow the chief or the Coordinator sets Status and checkboxes at merge, "a brief may say otherwise". So the brief overrode the card. `fix-gt01-1.md` line 19 then said "Untick every box you have no evidence for, then earn it back", and the second review found it not done ("Untick, then earn back: No (B6)", findings line 209). A rule in a brief had already failed once; fix brief 2 adds a stronger rule, again in a brief (line 10: "No name, no tick").
- What would hold it, by the order in `workflow.md` ("Where a lesson goes"): a check first, then a card. (a) **A check:** `./wf check:plans` (it runs at pre-commit, as the commit output shows: "plans OK") fails a ticket file whose Runtime check box is `[x]` unless the ticket's `runtime-checks/` folder holds a README with one row per ticket list item and every PNG that row names exists. That is the mechanical half: it does not tell whether a PNG shows what the row says (that stays with the spec review, who found it both times). (b) **A card:** `builder.md` line 27 made firm for this box: the builder never ticks "Runtime check"; it writes the evidence table and the spec review ticks it. Neither exists as of `297cd4e`. The Runtime check role ([roles/runtime-check.md](../roles/runtime-check.md)) stays `planned` ([environments.md](../environments.md), "Runtime checks"), so no second agent takes the shots today.
- The second finding of the same kind: the standards review found the phone Skip checks "cannot fail" (they pass on a screen that was not at Today). No check can find that; a rule on the builder's checks ("break the behavior once and see it fail", fix brief 2 line 12) is in the brief too.
- Cost: two reviews (about 5 min each) and a second fix round; the branch is at `0544b2e`, and the handoff has a third-round fallback to an Opus builder. The round cost is the user's wait, not a staffing call.

### 4. What the chief did not read before acting, and whether it cost

- **Fix brief 2, sent 3 seconds after the subagent's hand-back.** The hand-back arrived at 00:50:04 (record 719); the `./wf dispatch --resume gt01 builder .../fix-gt01-2.md` call is at 00:50:07 (record 725). No `Read` of the brief sits between. The handoff says so ("Sent fix brief 2 without reading it") and lists two answers in it that the chief did not see before the builder did. What the brief contains that a read might have changed: a `git rebase` onto `origin/master` before any fix, on a branch the third reviews will name by a new sha (line 35); two product-visible texts decided without the user (the lunar-distance gloss, line 36, and the three-row phone block); spec finding 2 (Next or Skip during beat 4's flight, in a file the builder does not own) left out of the round with "one line for the ticket's Comments" (line 31), which neither the chief's relay at 00:49:07 nor the one at 00:51:20 tells the user. Cost as of 00:51:26: none shown; the builder had the brief 79 seconds before the transcript ends. If the rebase conflicts, the cost is a third round that starts with a merge, not a fix.
- **The second findings files.** The chief relayed both reviews from their done lines (00:49:07: "I have not read the full findings files"). A subagent read them and wrote the brief. The relay's four visitor-facing points at 00:51:20 are the subagent's words (hand-back, record 719) restated. No false statement found in them.
- **The Assignment, before the audit dispatch** (item 1): cost about 3 min of a pane and the user's attention.
- **`./wf preflight`** (AGENTS.md: "at the start of every session"): no call to it in the transcript. The first command, at 00:31:31, was a chained `cat ... && ls ... | head` refused by the one-command hook (record 47), as in the sixteenth to nineteenth sessions; split at 00:31:32. No cost found.

### 5. The 150k line was crossed at 00:42:58; the hook spoke at 00:48:30, 5 min 32 s later

- Context size (input plus cache-read plus cache-creation on the request): 64,512 at 00:31:36 (after the handoff and cards), 125,192 at 00:35:22, 130,813 at 00:35:35, 150,574 at 00:42:58 (record 609), 155,334 at 00:43:41. The hook's first line (about 157k) printed at 00:48:30 on a task notification; the second at 00:48:32, the third (about 162k) at 00:50:04.
- Between the crossing and the first hook line the chief wrote two review briefs, committed, pushed and dispatched both reviews (00:43:11 to 00:43:41). After it: a subagent for fix brief 2 (00:49:01), the dispatch (00:50:07), the handoff (00:50:56, at about 162k), the retro dispatch (00:51:15). The card's order (commit and push, retro, handoff) was followed; the chief told the user at 00:49:07 that it was past the zone.
- Nothing in the transcript shows the chief reading its own size between 125k and the hook. The nineteenth's candidate 4 (a second warning at about 130k) is still absent; 130,813 was reached at 00:35:35 and the crossing came 7 min 23 s later.

### 6. Times written ahead of, or away from, the clock: two ahead (one in a committed file), the rest loose

Clock reads: **two**: `date` at 00:32:03 (read 12:32:07 AM) and at 00:50:14 (12:50:15 AM); the wait script printed one at 00:42:47.

| Written at | Text | Clock then | Off by |
|---|---|---|---|
| 00:35:20, chat to the user | "Where things stand at 00:40 EST" | last `date` 00:32:07 | 5 min ahead of the moment of writing |
| 00:35:46, `docs/agents/permissions.md` (committed in `c2148ba`, 00:36:08) | the user's message "about 00:42 EST" | the message is record 354 at 00:35:20 | 7 min ahead of the clock at writing; 6 min 40 s after the message |
| handoff, line 55 | "Staffing, about 00:38 EST" (the user's first message) | 00:35:20 | 2 min 40 s late |
| handoff, line 56 | "Staffing, about 00:44 EST" ("check the awwward pane again") | 00:40:58 | 3 min late |
| handoff, line 19 | the audit "About eight minutes in" | 00:32:44 to 00:35:53 | 5 min over |
| handoff, line 14 | "`next dev` ... still answering 200 at 00:37 EST" | the `curl` was at 00:35:07 | 2 min late |
| handoff, line 28 | the two points "put to the user at about 00:37 EST" | the chat at 00:35:20 | 1 min 40 s late |
| handoff, line 10 | fix brief 2 "sent at about 00:49 EST" | `--resume` dispatch at 00:50:07 | 1 min early |
| handoff, line 3 | "The session started at about 00:30 EST" | `/clear` 00:28:43, the command 00:31:29 | fair |
| handoff, line 58 | "was asked at about 00:53 EST" ("Any staffing or token calls I missed?") | the chat at 00:51:20 | 1 min 40 s ahead of the clock |

- The handoff's last sentence says "Times are from memory of the session except where `date` is named." The 00:42 in `permissions.md` is the one that is not a handoff: it is a file the next session reads as the user's grant time, and it contradicts the user's message record by 7 minutes. The seventeenth's candidate 1 and the nineteenth's candidate 8 (a time in a file comes from a `date` read or from a record, not from memory) are not met: no `date` was called between 00:32:07 and 00:50:14, a stretch with a landing, a Hydrogen stop, a new Assignment row, two reviews and a fix round.
- Not changed in this retro: `permissions.md` line 30 ("about 00:42 EST") is a candidate for a one-line correction (00:35:20).

### 7. Smaller

- The chief asked the user to complete its own count again (00:51:20: "Any staffing or token calls I missed?"), the nineteenth's candidate 6; no answer is in the transcript by 00:51:26.
- A hand-written done-line wait for the sixth session running (`wait-done.sh`, 00:34:58). This copy joined the pane's lines before matching, so the wrapped done line that the nineteenth's copy missed was caught: it returned for `gt01` at 00:42:47 and for both reviews at 00:48:30 (about 4 min 50 s after dispatch). Workflow-tooling ticket 10 (`./wf wait`, `ready-for-agent` as of `297cd4e`) exists for this and does not name a stopped pane.
- `./wf push` refused at 00:36:10 (a subagent had uncommitted files in the checkout); the chief ran `git push origin master` at 00:36:13. The handoff records it. The earlier retros (the seventeenth) record the same refusal worked round by another route.
- `herdr agent wait` returned at once on `gt01` while the agy builder had background tasks (the handoff says so, "Rules new this session"); the same class as the sixteenth's.

## What went well, worth repeating

- **Ticket 17 landed within 2 minutes of the session's first reply.** `./wf land` at 00:33:12 refused at the ticket file (00:33:19), the chief took the branch's copy (00:33:24), checked `src/` and the ticket file against the reviewed branch (00:33:32, `DIFF-END` and nothing before it), continued the landing (00:33:37) and the check passed at 00:34:17. A Sonnet subagent then wrote the Status, the RUNS entry, the trust-ladder line, the user's Obsidian checklist and ticket 24 (`c4e9a45`).
- **The chief told the user the cause of the missed watch in plain words** (00:41:36: "My watch only looked for a done line or a quota message") and added the second watch in the same turn.
- **The second reviews were started together on Sonnet, the first reviews' worktrees were removed in the same turn, and both done lines were read within 7 seconds of returning** (00:48:30 to 00:48:37).
- **A new Assignment row came with a written reading** (`permissions.md`: "Whether other research jobs may use the row without asking is not said: ask") and the finish-line count was said in the chat at 00:36:34 ("I counted this as one staffing intervention").
- **The audit was moved to the main PC, not forced** past a capacity refusal (handoff, "Judgment calls").

## Interventions: the transcript's count

Definitions are `docs/agents/workflow.md` ("Intervention"). My count as of the last record (00:51:26); times EST, from the transcript. Task notifications and subagent hand-backs that the transcript stores as user turns are not the user's.

| Bucket (my reading) | Time | The user's words | Reading |
|---|---|---|---|
| None | 00:31:29 | `/chief-of-staff read handoff and contiune work in the mea...` | The session's task. |
| Staffing | 00:35:20 | "hey i don't this the awwards job should be for hydrogen send a fable researcher to it" | Who runs and on what. The chief's pick followed the handoff and the row's `when`, so the agents had made this kind of call before (researcher dispatches on Hydrogen) and the user stepped in. Doubtful as guidance: it names a kind of job (a whole-app design audit) that goes to a stronger model, but the chief wrote it only in the handoff, not on the Hydrogen row, so I count it staffing. |
| Reserved | 00:35:20 | the same message | The yes to a new Assignment row (`claude-fable-5-2`). One message, two buckets, as the handoff has it. |
| Staffing | 00:40:58 | "check the awwward pane again" | A nudge to a stuck agent, through the chief; the stop was an API error the watch did not see (item 2). |

Counts as I read them: **staffing 2**, **reserved 1**, **guidance 0**, **product 0**, **none 1**. The handoff's `Interventions:` line (line 53, "staffing 2 · guidance 0 · product 0 · reserved 1") agrees. Its times do not: "about 00:38 EST" is 00:35:20 and "about 00:44 EST" is 00:40:58. Its finish-line paragraph reads "regression count 1 session (3 staffing calls by the nineteenth retro). After this one: streak 0, regression count 2 sessions, 5 calls": this retro agrees with it. The nineteenth's firm 3 and doubtful 2 gave "3 by the nineteenth retro" a reading; I did not recount that session.

## What came back from the nineteenth retro

- **Came back:** a done-line wait hand-written (candidate 1; the sixth, but this copy caught the wrapped line); the 150k line answered late by the hook (candidate 4; 5 min 32 s, with no read of the size at 130k); the user asked to complete the chief's own count (candidate 6); a time written ahead of the clock (candidate 8: 5 min in chat, 7 min in `permissions.md`); the chained first command refused again.
- **Not seen:** a refused command handed to the user (the nineteenth's candidate 2); a browser check with no word of what it showed (no browser check this session).
- **Still absent:** `./wf wait` (ticket 10 is `ready-for-agent`); a pane roll-call at session start (the chief read two panes at 00:31:52 and 00:31:53 by hand and found `cs17-r3` `DONE` and `gt01` working, as the handoff said); the builder's tick as a check.

## Not shown

- When the Fable pane stopped on the API error, and how long it sat.
- What `herdr agent wait awwwards-audit` would have returned on that stop.
- Whether the rebase in fix brief 2 conflicts, and whether the builder's third round repeats the false tick; the transcript ends 79 seconds after the dispatch.
- Whether the user counts "send a fable researcher" as staffing or reserved only (the chief said both at 00:36:34 and 00:51:20; the user's answer to "any calls missed?" is not in the transcript).
- The audit's quality, and the Fable row's first result; not written by 00:51:26.

## Candidates, in order

1. **A builder does not tick "Runtime check"; `./wf check:plans` rejects a ticked Runtime check box with no evidence table behind it.** A false tick, twice, with a brief rule that failed once and a second brief rule already sent. The mechanical half (each ticked item has a README row, each PNG it names exists, `check.mjs` presses each key the ticket lists) is a check; the card line (`builder.md` line 27 made firm for this box, the spec review ticks it) is the second layer; the chief's build brief template stops saying "tick its boxes yourself". Items 3, 4.
2. **The watch reports a stopped pane, not only a done line.** Add to workflow-tooling ticket 10 (`./wf wait`): match "API Error" and "Resend your message" in the last lines, return on them, and print the pane's tail; `herdr.md` names `./wf wait` first. The sixth hand-written wait, and the first to miss a stop; a user nudge cost one staffing call. Item 2, 7.
3. **The Hydrogen row's `when` and the dispatch read.** Change the row's `when` to say which research jobs it is not for (a whole-app design audit: the Fable row), and put "read `assignment.json`'s `when` for the row you dispatch" on the chief-of-staff card before a Herdr dispatch of a role with more than one row. The pick followed the handoff, the Assignment and the previous grant, and was still overruled. Judgement, so a card line, not a check. Item 1.
4. **A subagent-written fix brief is read before it is sent, or the dispatch names what the chief did not read.** The brief ordered a rebase, two product-visible decisions and one dropped finding; the user's relay told none of the dropped finding. A line on the chief-of-staff card (read it, or tell the user it was unread, with the three things it settled). Item 4.
5. **A time in a file comes from a `date` read or a record, not memory; `permissions.md` line 30 corrected.** Item 6. Small; the nineteenth's candidate 8 and the seventeenth's candidate 1 are the same.
6. **A second warning at about 130k, and a read of the size at each phase boundary.** 5 min 32 s from the crossing to the hook. The nineteenth's candidate 4. Item 5.
7. **The chief does not ask the user to audit its own count.** The nineteenth's candidate 6, again. Item 7. Judgement, so a card line.

## Class note, for the finish line

By `docs/agents/roles/chief-of-staff.md` line 15 (one class in 3 counted sessions: one tooling ticket, left for the routine or a tooling session) and the handoffs' and retros' counted classes:

- **Reached 3 counted sessions: "a user step or nudge on an agent the chief's watch did not report"**: the eighth (20:06:27 "im home, read the panes", an idle coordinator; retro line 73), the sixteenth (20:38:04, "lane a has been up on the main pc since yesterday...", a built ticket left idle; retro line 87) and this one (00:40:58, a pane stopped on an API error). The nineteenth's "try again" (00:09:56) was a nudge after the Chrome extension was not connected; I counted it staffing and it is a different cause, so I do not add it. Candidate 2 is the tooling ticket for this class by the rule: one ticket, naming a stopped-or-idle-pane report in the chief's watch (an addition to or a sibling of workflow-tooling 10). I did not file it.
- **Past 3 and already ticketed: "a step or approval handed to the user"** (the seventh, 7b, 7c, fifteenth, nineteenth): workflow-tooling 02 (`done`, `a3a03ed`) and 16 exist; it did not show this session.
- **At 2: "a staffing pick the user overruled"**: the fourteenth (19:39:20 and 19:46:16, builder and researcher rows) and this one. One more session reaches 3.
- **A non-staffing class at 5 sessions: the hand-written done-line wait** (the sixteenth to the twentieth): workflow-tooling ticket 10 already exists and is `ready-for-agent`.
