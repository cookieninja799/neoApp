# Retro: the twenty-third chief-of-staff session, 2026-12-08

What went wrong and what worked in the twenty-third chief-of-staff session in neoApp, omarchy, 2026-12-08 (a `/clear` at 11:41:13 EST and `/chief-of-staff read handoff and continue ping me if you need me` at 11:41:46; the transcript stores UTC, this page gives local EST, UTC-5; a `date` in the transcript reads 11:42:09 and the stored time converts to the same). It picked up the twenty-second session's two Opus builders (`gt02`, `gt03`, guided-tour 02 and 03), watched them to their done lines (12:10 and 12:21), ran two Sonnet reviews on each (same-provider, under workflow-tooling 19), sent each builder one combined fix round (12:25:21 and 12:37:01), lost every background command to a low-memory reaper at about 12:12, wrote the handoff at 12:37:45, pushed it and dispatched this retro at 12:38:06. The last record is 12:38:17. Every change below is a **candidate**: nothing here is decided, and none was pursued. Previous retro: [retro-2026-12-08-twentysecond-cos-session](retro-2026-12-08-twentysecond-cos-session.md).

Source: the transcript `8b83d0bb-f080-4331-8252-ebc06617e7c2.jsonl` (about 690 records, 11:41:13 to 12:38:17; the id `1ac948a7` in its task-output paths is another session's folder). I read it with a `jq` filter that prints each record's time, speaker and the start of each text, tool input and result (686 lines), then the full text of the records named below, and the context size on each assistant request (input plus cache-read plus cache-creation). I read the handoff `docs/agents/handoffs/2026-12-08e-chief-of-staff.md` whole and the previous retro whole. I did not read the builders', reviewers' or subagents' transcripts, any ticket's text, or any diff; the reviewers' reports I saw are the two the chief read in its own transcript (`gt02-spec` as a pane read, `gt03-std` from its session file; the `gt03-spec` file at 12:36:33 I did not open). Order is by what each item cost, highest first.

## What went wrong

### 1. Six wake-ups spent reading panes of builders with no done line, 17 minutes of them

- 11:48:24 `gt03` (80 lines), 11:50:11 `gt02` (70), 11:55:08 `gt03` (45), 11:56:24 `gt02` (45), 12:03:23 `gt02` (45), 12:05:15 `gt03` (40). Each was a `herdr agent wait` returning on **idle**, because a builder that waits on its own background browser check shows `done`; each read found "no done line yet" and each re-armed the same wait. The chief's message at 11:55:15 says so ("Still no done line from either builder"), and at 12:05:25 it changed `gt03`'s wait to a loop that returns only when the pane shows `DONE|NEEDS builder`.
- The count is six wakes (eight pane reads with the two at 11:42), not about ten. The context cost was about 15,000 tokens (117,213 at 11:48:25 to 132,499 at 12:05:25) and the chief's replies after the wakes were one short status each.
- The loop came 17 min in and for `gt03` only; `gt02` stayed on the plain wait (re-armed 12:03:29) and its real done line woke the chief at 12:10:33. The handoff turns it into a rule ("One wait that loops until the pane shows `DONE|NEEDS <role>` saves a wake per turn"). Both builders had told the chief up front they were rerunning their checks (the 11:42:59 reply: `gt02` "is rerunning its full browser check before it reports"); the plain wait was armed anyway at 11:42:15, 44 s before that reply. This is the twenty-first retro's `./wf wait` gap (workflow-tooling 10), seen from the other side: a wait that returns on idle needs the done-line pattern in it, and the chief wrote it by hand after five wakes.

### 2. The low-memory reaper killed five background commands at 12:11:59; the user was not told in chat

- 12:11:59 to 12:12:00: five task notifications "stopped because the system is running low on memory", each with the harness's note ("Do not start it again on your own ... Report what was stopped and why"). Two were this session's: the `gt03` done-line loop (`b7ozc3wbf`, armed 12:05:23) and the review watch (`bz730qsbh`, 12:10:59). The other three (`bwlo9ss4y`, `boplv1871`, `bmrputcug`) are not armed in this transcript; the handoff names them as two waits from earlier sessions and the `next dev` server on port 3000 that the twenty-second session kept on the user's word.
- What the chief did, in 15 s: `free -m` (12:12:02: 7,779 MB total, 968 available), a pane read of `gt03`, `gt02-spec`, `gt02-std` (12:12:03), `herdr agent list`, then `ps -eo rss,comm,args --sort=-rss --cols 150` (12:12:07). The `ps` result was about 12,500 tokens (139,990 to 152,487 at 12:12:12): the 150k smart-zone line was crossed on that one call. It then restarted nothing and moved to foreground waits: `herdr agent wait gt02-std --timeout 540000` (12:12:16, returned 12:13:31), `gt02-spec ... --timeout 540000` (12:13:43, ended 12:22:46, 9 min 3 s: a timeout), `gt02-spec --timeout 560000` (12:23:16, returned 12:24:55), `gt03-std` (12:25:27), a done-line `while` loop on `gt03-spec` (12:25:55, moved to the background by the harness at 12:35:53 at 598 s, completed 12:36:31). That is the harness rule the handoff records: a call past ten minutes goes to the background and still reports.
- The handoff says "None was restarted; the user was told." The transcript has no chat message to the user between 12:11:03 and the end that mentions memory (the replies are 12:25:01, 12:25:25, 12:35:57, 12:37:48, none of them). The user was told in the handoff's "For you to look over" item 1 only, which the user reads when they open the next session. The dev server on port 3000 was kept on the user's word; its death was the reaper's, and it is reported nowhere the user was reading. Correction below.
- Cost of the kill, as far as the transcript shows: the `gt03` loop died at 12:12 and `gt03`'s done line (12:21) was found at 12:22:51 by a read, 1 min 51 s late, because the chief was inside the 9-minute `gt02-spec` wait and not in a position to notice it. Small. Nothing was lost.
- The `ps` call is the tool-economy finding: one result of 12.5k tokens, to learn that a browser held 1.1 GB per process and the user's browser about 2.5 GB in all. The hook refuses a pipe (`| head`), so the chief had no cheap way to cut it.
- A fourth instance of "leftover background commands after a `/clear`" if the three unknown commands were earlier sessions' (the twenty-second retro's class note stands at three, no ticket). Here the reaper cleaned them; no `kill` was needed and none refused.

### 3. The 150k line crossed at 12:12:12 and spoken at 12:36:32, 24 min 20 s later; the handoff went before the retro

- Context size: 58,844 at 11:41:47; 103,632 at 11:42:07 (the start-up reads: the previous handoff, the chief card, `herdr.md`, `workflow.md`, `environments.md` whole, `roles/README.md`, `merge-danger.md`: 45k in 20 s); 116,516 at 11:42:59; 130,241 at 12:03:30 (no 130k warning); 139,990 at 12:12:07; **152,487 at 12:12:12**; 165,622 at 12:25:01; 175,817 at 12:35:57; the hook on the 12:36:32 prompt (the harness's own prompt after a background call finished): "Context ~176k tokens: past the ~150k smart zone. At the next phase boundary, commit and push, then write the retro and the handoff". After it: the `gt03` fix brief 12:36:56, sent 12:37:01; `date` 12:37:12; the handoff Write 12:37:45; commit 12:37:49; `./wf push` 12:37:51; the retro dispatch 12:38:06.
- The hook's own order and the card's ("commit and push the session's work first, then the retro, then the handoff") were kept for the push and broken for the handoff: it was written 21 s before the retro was dispatched. The handoff says so ("Wrote this handoff before the retro, against the card's order, to get it committed while both builders run") and the 12:37:48 message says "I'm committing the handoff because this session is past its context limit". The card also says "Nothing running holds the handoff back", so the reason given (two builders running) is the case the card already settles. Cost: the handoff carries no finish-line score and one wrong claim about the closing question (corrections below); this page's update bullet carries both. The twenty-second session kept the order.
- The 24 min 20 s between crossing and hook is the harness's: the hook runs on a user prompt and the session had none. Same as the twenty-first (70 min 31 s); the twenty-second's 49 s was luck of a hand-back. The 130k warning (twentieth candidate 6, twenty-first 7, twenty-second 6) is still absent: 130,241 at 12:03:30, nothing printed on the way to 152k.

### 4. The first command was a chain again, and a directory was `Read`

- 11:41:48: `git show --stat HEAD | head -20 && ls docs/agents docs/agents/roles && cat docs/agents/permissions.md` was refused by the one-command hook; re-sent as separate calls at 11:41:50. Fourth session running (the twentieth to this one). My own first call in this retro was refused the same way.
- 11:42:16: `Read` on `docs/agents/roles/briefs` (a directory): EISDIR, re-sent as `ls` 2 s later. 12:37:13: `ls -t` on the project folder, which the shell's `ls` replacement rejects (`--time` field); re-sent as `ls --sort=modified` at 12:37:14. Each costs one call. Not a cost worth a ticket.
- `./wf preflight` ran as the SessionStart hook ("OK ... branch: master at 4def8fb", 11:41:46), so the AGENTS.md line is met without a call.

### 5. Smaller

- The gt02 fix round waited for the spec review. The standards review of `gt02` was in at 12:13:35 and its pane closed 12:13:43; the spec review came at 12:24:55; one combined fix round went out at 12:25:21, 11 min 46 s after the standards findings were in hand. A single round is what the chief wanted; the builder was idle for those 11 minutes and the review of `gt03` (dispatched 12:22:55) ran beside it, so the builder's idle time was not the chief's bottleneck.
- `gt03`'s review pair finished 2 min 8 s apart (standards 12:25:40, spec 12:36:31 by the loop): the spec review took 13 min and the standards review under 3. The spec reviewer ran the browser evidence, which is why it took 13 minutes (item below).
- A reviewer pane was opened in the builder's lane tab (the handoff's last "rule": `wM:t6` is lane D's tab, 02's reviewers opened there). "Not looked into" in the handoff; nothing in the transcript shows it, and I did not either.
- The harness's "The user hasn't heard from you in a while" arrived once (11:42:55) and was answered at 11:42:59 with a status that named each builder.

## What went well, worth repeating

- **Asking the reviewers to run the evidence found what the builders' checks passed.** Both builders' own checks were green at their done lines (`gt02`: 652 tests, `./wf check` OK, 87 of 87 browser checks at both sizes; `gt03`: 621 tests, `./wf check` OK, a runtime check on both days and both sizes, "Three sections were not rerun after a CSS-only text-wrap fix to the folds"). The `gt02` spec reviewer, from the report the chief read (12:24:55): the caption of the closest NEO takes another NEO's name pill's place on the close day (it measured both boxes: pill x 720 to 937, caption x 661 to 917); a 400 px drag leaves the caption beside empty space; four desktop shots the README called the 4, 8 and 12 s frames were byte-identical (`md5sum`) and landed at about 14, 21 and 30 s in its own run; the builder's "step during the pull-back" was pressed at the end of the beat; the README claims a 40 px check the script does not make. The `gt03` fixes the handoff lists (the line running off both edges between 640 and about 1075 px, a phone label printing into "More", a tap leaving a pill up, two texts at about 3.3:1 contrast) come from a report I did not read in full; their source is the handoff and the chief's 12:35:57 message. The standards reviews found nothing against a written rule on `gt03` (7 findings, "none breaks a written rule") and 4 on `gt02`. So the defects came from the spec reviewer running the evidence and probing beyond it, not from the builders' green checks and not from the standards pass. The four review briefs were written at 11:42:38 to 11:42:53 (I did not read them); the chief's 12:11:03 message says "The spec reviewer is told to run the browser evidence itself". The twenty-first retro's finding (two reviews that ran none of the evidence) is what that bullet answers.
- **Same-provider reviews worked under ticket 19.** Four dispatches (12:10:39, 12:10:48, 12:22:55, 12:23:06) with `--model sonnet --builder-provider anthropic`; the two gt03 results show `"status": "prompted"` and `"model": "sonnet"` with the right label. The twenty-second session's open question (a review path while Gemini is paused) is answered by the first four dispatches. The fix rounds went with `--resume ... --model opus` and the label came out `opus` and `prompted` (12:25:24, 12:37:04): the twenty-second's candidate 3 (a resume with no model labelled Neon) was avoided by naming the model, as the handoff records.
- **The chief did not accept a builder's "Decided without the user" on the drag** and held the ticket's "one tap" rule, and the briefs say which of the builder's decisions stand (handoff, "Judgment calls"). Not read: the briefs.
- **Four reviewer panes were closed as each reviewer finished** (12:13:43, 12:25:21, 12:25:49 and the `gt03-spec` pane at its end) and `wM:p1` was left alone; the handoff lists the panes still running and says no wait is armed.
- **No intervention, no question to the user.** The user wrote once, as the session's task; the chief put no question to the user and the user wrote nothing else. The twenty-second session's "chief asks the user to complete its count" habit (four sessions running) did not happen; the handoff's line to the contrary is wrong (corrections).
- **The handoff names its own unfinished steps** (to-do 1 first dispatch; the fix briefs' paths; the wait rule) and the retro's source id, correct this time.

## Interventions: the transcript's count

Definitions are `docs/agents/workflow.md` ("Intervention"). My count as of the last record (12:38:17); times EST, from the transcript. Task notifications and the harness's hook lines that the transcript stores as user turns are not the user's.

| Bucket (my reading) | Time | The user's words | Reading |
|---|---|---|---|
| None | 11:41:46 | `/chief-of-staff read handoff and continue ping me if you need me` | The session's task. |

The transcript holds no other user message. Counts as I read them: **staffing 0**, **guidance 0**, **product 0**, **reserved 0**. The handoff's line (`staffing 0 · guidance 0 · product 0 · reserved 0 · counted yes`) matches. The handoff's sentence that "Any staffing or token calls I missed?" was asked in the session's last message is wrong: that sentence appears in no chat message in this transcript (the last is 12:37:48, "Both builders are now on fix rounds; I'm committing the handoff ..."). The count is therefore not confirmed by the user, and the chief did not ask; I count from the transcript and need no confirmation.

The finish line (`docs/agents/workflow.md`): the start was **clean streak 0 of 5, regression count 4 sessions** (the twenty-second retro's score). A session with no staffing intervention is clean: this session ends at **clean streak 1 of 5** and the **regression count back to 0**. The streak needs five and a spread over at least 3 calendar days; all of this is 2026-12-08, so the spread is 1 day of 3 and the gate is far. If a later reading of the twenty-second session moves its doubtful staffing to guidance, this changes nothing here.

## Corrections to the handoff

| Handoff says | Transcript says |
|---|---|
| `gt02` fix round 1 "sent 12:27 EST" | `./wf dispatch --resume gt02 ...` at 12:25:21 (reply at 12:25:24 "prompted"); 2 min early |
| `gt03` fix round 1 "sent 12:36 EST" | the `--resume gt03` at 12:37:01 (result 12:37:04); 1 min late |
| "The context hook reported about 176k tokens at about 12:35 EST" | the hook line is on the 12:36:32 prompt; the 176k context was reached at 12:35:57 and 150k at 12:12:12 |
| "None was restarted; the user was told" (memory stop) | none restarted: true. The user was not told in chat; only the handoff's "For you to look over" item 1 names it |
| "'Any staffing or token calls I missed?' was asked in the session's last message" | no chat message asks it; the last message is 12:37:48 and is a status line |
| "Written at 12:38 EST ... (`date` read 12:37:12 just before)" | the Write is at 12:37:45, committed 12:37:49: 15 s of the minute is ahead of the write; harmless, no correction beyond this |
| "Both reviews found what the builders' own checks passed" | holds for the spec reviews; the standards reviews found nothing against a written rule on `gt03` and I did not read the `gt03` spec report |

The "about ten" wake-ups in the brief to this retro are six in the transcript (item 1).

## What came back from the twenty-second retro

- **Came back:** a chained first command refused by the one-command hook (fourth session); a 12.5k-token tool result near the line; the 130k warning absent; the handoff dated ahead of the clock by seconds (not 1 min 19 s: near-clean); a `--resume` that does not carry the row (avoided by naming the model: the handoff rule).
- **Did not come back:** the chief asking the user to complete its count (the first session in five where it did not ask); a permission entry late (nothing was granted); an order the user reversed (the user said nothing); a dispatch that spent a builder on an unconfirmed yes (every dispatch was on the handoff's own list); times written as "ten minutes" and "11:20" (the handoff's times are within 2 minutes, item corrections).
- **Still absent:** `./wf wait` (workflow-tooling 10); a warning at 130k; a pane roll-call at session start.

## Not shown

- Whether the fix rounds fix what the reviewers found; both builders were at round 1 when the session ended, and no re-review has run.
- What `gt03`'s spec report says beyond the handoff's summary (I did not open it), and whether the three unknown killed commands were earlier sessions' waits or something else.
- Whether the reviewer-pane tab (`wM:t6`) is a defect or a lane-label difference.
- What the user looked at between 11:42 and the end; the user wrote no message, and the chief put no question.
- Memory: whether the user's browser or this session's own panes (two builders, two reviewers, a dev server on port 3043 in the `gt02` worktree) caused the pressure on the main PC; the 968 MB reading is omarchy's, where the chief runs.

## Candidates, in order

1. **A done-line wait that returns only on the pattern, as a `./wf` command (workflow-tooling 10 again), or the card line "a wait on a builder is armed as a loop on its done line from the first dispatch".** Six wakes (11:48 to 12:05) read panes with no done line; the loop came at 12:05:23 for one of two builders. Items 1 and the handoff's own rule.
2. **Tell the user in chat, once, when the reaper kills background commands the user kept on purpose (the dev server on port 3000).** The harness's note says "Report what was stopped and why"; the chief wrote it into the handoff only. A card line: "report a reaper kill in your next reply, with the memory reading." Item 2.
3. **A memory reading that is cheap: `./wf mem` printing available memory and the top five processes by resident size, or a `ps` form the hook allows.** One 12.5k-token `ps` result crossed the 150k line and told two numbers. Items 2 and 3.
4. **The 130k warning, and a hook that speaks on a background-task notification, not only on a user prompt.** The 150k line was spoken 24 min 20 s after it was crossed, and only because the harness's own prompt after a finished call fired it; 130k printed nothing. Same as the twentieth's candidate 6 to the twenty-second's 6. Item 3.
5. **When the card says "push, retro, then handoff" and builders are running, the card says whether the handoff may go first.** The card's "Nothing running holds the handoff back" already settles it; the chief broke it with a reason the card names. If the handoff first is wanted for a session at 191k, the card line is "dispatch the retro, then write the handoff": the retro runs on the transcript and does not need the handoff. Item 3.
6. **A one-command first call: a SessionStart text line "one command per call"** (fourth session; by the class rule this is one ticket, not filed). Item 4.
7. **Keep, in re-review and first-review briefs, the bullet that tells the spec reviewer to run the evidence and probe beyond it, and add "compare shots by checksum".** It found the identical-shot and mid-beat defects both builders' checks passed. The `gt02` builder's own README claims checks the script does not make; a `check`-style test that the shots differ is a mechanical guard. Item "What went well".
8. **The handoff's "closing question" sentence is written only if the question was asked** (the sentence now is false); a card line, or the handoff template drops it. Corrections.

## Class note, for the finish line

By `docs/agents/roles/chief-of-staff.md` line 15 (one class in 3 counted sessions: one tooling ticket, left for the routine or a tooling session):

- **"A chained first command refused by the one-command hook": four sessions** (the twentieth to this one), each costing one call. Over the 3-session bar since the twenty-second; no ticket exists and none was filed here. A SessionStart text line is the cheapest fix.
- **"A chief of staff asking the user to complete its count": four sessions, then none in the twenty-third** (the chief asked nothing). The handoff claims it did; the transcript says no.
- **"A file dated ahead of the clock": a near-miss** (15 s, within the minute); not an instance.
- **"A finished or stopped pane the chief's watch did not report": no instance** in the transcript; the one late finding (1 min 51 s) was after the reaper killed the watch. Workflow-tooling 10 stays unbuilt.
- **"A staffing pick the user overruled": no instance.**
- **"Leftover background commands after a `/clear`": a possible fourth instance** (three commands of unknown origin killed by the reaper at 12:12; no `kill` was refused). Not ticketed.
- **"A background watch that dies and is not replaced by a loop": new, one session** (the memory reaper's kill of `b7ozc3wbf` and `bz730qsbh`).
