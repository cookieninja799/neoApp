# Retro: the eighteenth chief-of-staff session, 2026-12-07

What went wrong and what worked in the eighteenth chief-of-staff session in neoApp, omarchy, 2026-12-07 (a `/clear` at 22:35:28 EST and `/chief-of-staff` at 22:35:31; the transcript stores UTC, this page gives local EST, UTC-5). It started from the seventeenth's handoff, ran the second spec and standards reviews of connected-system 17 (neither passed), waited out Google's quota for the guided-tour 01 builder and resumed it, put the user's "earth wins" into a ninth brief for 17, filed two follow-up tickets, and sent the guided-tour builder back to put its evidence on the branch. Every change below is a **candidate**: nothing here is decided, and none was pursued. Previous retro: [retro-2026-12-07-seventeenth-cos-session](retro-2026-12-07-seventeenth-cos-session.md).

Source: the transcript `607efdc9-ad11-474a-9fcf-55a6872728d0.jsonl` (records 7 to 566, the `/clear` to the retro dispatch at 23:15:15; last written 23:15). I read it with a `python3 -I` script that prints text, tool inputs and result starts with times, plus `grep` for the context hook lines and the clock reads. "Context size" is input plus cache-read plus cache-creation tokens on the request that carried the call. The handoff `docs/agents/handoffs/2026-12-07f-chief-of-staff.md` (commit `8a38ed4`, 23:15:57) exists; I read only the lines that name a time, the user's words and the `Interventions:` line. I did not read the builders', the reviewers' or the ticket-filing subagent's transcripts, the two new tickets, or the guided-tour 01 diff. The session was still going at the end of the transcript: the `cs17` round 9 and the `gt01` evidence round had not reported. Commits `5b24a91..2fa8928` are cited by hash. Order is by what each item cost, highest first.

## What went wrong

### 1. Two calls the seventeenth session made without the user came back as the user's, and cost a ninth brief; the retro's own candidates for exactly this were not yet in place

- `fix-cs17-7.md` (camera on the rock's sun-facing side) and `fix-cs17-8.md` (drop ticket 07's "Earth under 65 degrees off axis" bound, "overtaken by the user's yes to all three reversals") were both marked "not the user" by the seventeenth chief of staff. This session's chief wrote the second review briefs (22:36:35 and 22:36:44, `5b24a91`) to tell both reviewers to judge those two calls and not accept them (its first reply, 22:37:32: "Both are told to judge my two calls from last session ... rather than accept them").
- That worked: the spec review's B2 (`review-cs17-spec-r2-findings.md`) is "BLOCKING, needs the user. Both chief-of-staff decisions should go to the user before this lands", with the cost named: 7 of the 8 fixture rocks share one view direction, Earth can sit 133 degrees off the look axis, and it "probably blocks guided-tour 05". The chief put it to the user at 22:42:03 with its recommendation ("Earth wins"), as the first thing in the message, and the user answered 30 min 8 s later (23:12:11): "earth wins, go with your rec. close the 3030 prototype". Fix brief 9 went at 23:13:12, 61 s after.
- The chief's own line at 22:42:03 says the second call "was wrong": the user's "yes to all three reversals" asked for Earth in frame, not for dropping the bound. The seventeenth retro's candidate 2 (a brief that removes something carries the builder's reason and the cost, or asks first) and candidate 8 (check an answer against the tests of the tickets it touches) name this shape. Neither was a rule yet, and no rule makes the loosening of an earlier ticket's test the user's call. The standards review lists the same bound under "weakened" (`review-cs17-standards-r2-findings.md`; the spec review's "Weakened: `neoView.test.ts`, the `< 65` bound (B2)").
- Cost: a ninth brief for ticket 17 (`fix-cs17-9.md`, `121ad80`) that takes the camera and the test back to `master`'s; two follow-up tickets (connected-system 22, rock pop-in, and 23, pale line, `2fa8928`); the rock "pops in at the end of the move" on `master` too, and the camera change "made it worse" (22:42:03).

### 2. The ticket 17 fix round waited 30 minutes for one answer, though part of it did not depend on it

- 22:42:03: "no fix round goes out until you answer, since the camera question decides what the round contains". Round 9 left at 23:13:12. The `cs17` builder was idle for the whole 31 minutes (its last done line was 21:38, brief 8).
- Part of the findings do not depend on the camera: the standards blocker (the README says "Next NEO" has no jump but the check script never performs one; an Earth terminator not visible in the shot; build-time figures for the old mesh) and the missing before-and-after pairs. The chief's first reply (22:37:32) also named a reason to hold: "if a review of 17 fails before the reset, its fix round waits on the same Google quota", the reset being at about 23:05. That covers 22:42 to 23:05; it does not cover 23:05 to 23:12. Whether the README fixes could have been sent alone, I did not check against the findings file.

### 3. The guided-tour 01 builder sat stopped for about 69 minutes, and the evidence was not on the branch when it reported done

- The pane read at 22:35:50 showed "Individual quota reached ... Resets in 1h10m2s"; the file stat at 22:36:09 showed `TourHud.tsx` last written 21:54:35. From these the chief wrote "about 21:55 EST" (first reply, 22:37:32) and a reset "at about 23:05". Neither time was read as a time of the stop: 21:55 is the last edit and 23:05 is 21:55 plus 1 h 10 m. They agree with each other and with the resume, which worked (record 343, `working: true` at 23:04:38).
- Nobody could have seen the stop earlier: the seventeenth's handoff (`2026-12-07e`, line 15) says its two waits "end with it", and the stop came after its last edit at 21:38. This session found it at its first pane read (22:35:47), 40 minutes into the stop, and set a `sleep 1620` wake in the background (22:37:23, fired 23:04:24), then resumed the same builder at 23:04:36 with a brief that says to commit as soon as the check passes (`resume-gt01.md`, `46fbffb`). The builder reported done at 23:13:21, 8 min 45 s after the resume.
- The done line was accepted as a report and then the chief looked at what a reviewer could open: the screenshots were in the builder's scratch folder (`~/.gemini/antigravity-cli/brain/.../scratch/shots`, record 559), not on the branch. A round was spent on it (`evidence-gt01.md`, sent 23:13:49, 20 s after the chief read the done line; the builder was still running `check.mjs` at the end of the transcript). `build-gt01.md` line 11 says what shots to take and to "read each PNG before you describe it" but not where they go; `grep` finds no `runtime-checks` in `roles/builder.md`, `roles/chief-of-staff.md`, `environments.md` or ticket 01. The place exists as a precedent on one branch only: `docs/plans/connected-system/runtime-checks/2026-12-06-ticket-17/`. The second reviews of 17 were also about evidence (README claims, no pairs, no build time).
- Not shown: whether the builder's reason for not committing before the runtime checks was written anywhere. The resume brief now says to commit as soon as the check passes; I did not read the builder card for a rule.

### 4. A done-line wait was hand-rolled a fourth time; the reviewers' waits worked with `herdr agent wait`

- 22:37:10 and 22:37:22: `herdr agent wait cs17-spec` and `cs17-standards` over ssh in the background, `--timeout 3000000`. They returned at 22:41:24 and 22:40:45, with the findings written (the pane reads at 22:40:47 and 22:41:25 showed the reviews' last lines). No early return, on Sonnet review panes.
- 23:04:43: `wait-done.sh` written for the Neon builder: sleep 150, then `herdr agent read <agent> --source recent-unwrapped --lines 25` over ssh every 90 s, return on `(DONE|NEEDS) <role> <agent>` or `quota reached|out of usage`. Used three times (`gt01` 23:04:45, `cs17` 23:13:15, `gt01` 23:13:54). The first returned at 23:13:21 with the right done line (record 459). This is the fourth hand-written wait in four sessions (the sixteenth's loop, the seventeenth's three versions, this one); the card and `herdr.md` still name `herdr agent wait` first, and the seventeenth's handoff (line 31) says the class has met "one class in 3 counted sessions: file the ticket". No `./wf wait` or ticket exists as of the transcript.
- The new script adds the quota case, which is what this session needed. It does not anchor the match after the brief's name, as the seventeenth's did: it looks in the last 25 lines for any `DONE builder gt01`. The second `gt01` wait (23:13:54) started 33 s after the first done line was read, so a stale line is possible in principle; the 150-second first sleep and the pane's new output (record 559 shows many new lines) make an early return unlikely. Whether either wait returned early is not in the transcript (neither had returned by 23:15:17).
- Not found: the lead that a wait left over from the seventeenth fired in this session. All three task notifications (22:40:45, 22:41:24, 23:04:24) belong to waits started here (22:37:10, 22:37:22, 22:37:23). The `1ac948a7-...` in every task output path is the harness's folder id, as in the seventeenth's retro, not a sign of a leftover. The seventeenth's handoff said its waits die with it.

### 5. 150k crossed at about 23:13:40; the hook spoke at 23:14:54; the retro was dispatched at 23:15:15

- Context size: 148,668 at 23:13:33 and 150,735 at 23:13:46, so the line was crossed in that 13-second gap, 38 minutes after the session started (22:35:31). The hook line ("Context ~153k tokens: past the ~150k smart zone", record 516) arrived at 23:14:54 on the prompt the ticket-filing subagent's hand-back made: 68 to 81 seconds after the crossing. Between the two the chief wrote the evidence brief (23:13:46), sent it to `gt01` (23:13:49), started the third wait (23:13:54) and answered the user (23:13:56). A second line, ~161k, came at record 598.
- After the hook: commit and push of the tickets and brief 23:14:56 to 23:15:00 (`2fa8928`), the retro dispatch at 23:15:15 (21 s from the hook), the handoff committed at 23:15:57 (`8a38ed4`, 63 s later). The ticket-filing subagent had been started at 23:13:27 at 144,609, under the line. Answered fast and in the card's order; the warning at the crossing is still absent (the fifteenth's to seventeenth's candidate).

### 6. Times written into files: none ahead of the clock; one a minute behind the user's message; one estimate for the clear

Clock reads: **six**: 22:35:47 (laptop), 22:36:11 (main PC, same command as a `stat`), 22:37:24, 23:04:26 and 23:04:31, 23:12:23 (result 23:12:26) and 23:15:16 (result 23:15:17).

| Written at (transcript) | Text | Clock then | Off by |
|---|---|---|---|
| 22:37:32, first reply | "reviews started at 22:36 EST" | dispatch at 22:36:56 and 22:37:09; read 22:35:47 and 22:37:24 | 0 |
| 22:37:23 / 22:37:32 | `sleep 1620`, "a wake is set for 23:04" | read 22:37:24 in the same batch | 0 (woke 23:04:24) |
| 23:04:31 to 23:04:48, brief and commit message | "21:55 to 23:04 EST" | read 23:04:26 and 23:04:31 | 0 (21:55 is derived, item 3) |
| 23:12:39 to 23:13:04, wiki heading and `fix-cs17-9.md` line 14 | "23:11 EST" for the user's "earth wins" | user message recorded 23:12:11; read 23:12:26 | 1 min behind the record |
| 23:15:57, handoff line 14 | the `/clear` "about 22:33 EST" | transcript `/clear` at 22:35:28 | about 2.5 min early |

- The seventeenth's five-retro candidate (a time in a file comes from a `date` read in the same turn) was met in practice: the chief read the clock three times near writes and wrote no time ahead of it. The misses are two quieter ones: "23:11" appears in the wiki, `fix-cs17-9.md` and the handoff (line 20) against a message record at 23:12:11, which may be the time the message was typed and not the time it reached the session (not established); and the handoff's "about 22:33" for the `/clear` was not read from anywhere in the transcript. The retro brief repeated the 22:33.
- The seventeenth's wrong "about 21:35" in `fix-cs17-8.md` was already corrected on `master` ("between 21:20 and 21:31 EST; first written as 'about 21:35', ahead of the clock", record 168).

### 7. Two refused chained shell commands, one failed flag

- 22:35:34: one Bash call with `&&` and `|` (`cat permissions.md && ls ... && git log ... | head -40`): "One command per call". Split into three calls the next turn. The sixteenth and seventeenth sessions each had one at the start.
- 23:12:39: a `cat >> file <<'EOF'` heredoc: "One command per call ... Write with the Edit or Write tool, no heredoc". The chief used `Edit` for the same text 25 s later (23:13:04). The ticket-filing subagent's brief carried the one-command rule and I saw no refusal from it.
- 22:36:44: `./wf push --help` failed ("unknown argument --help (flags: --force-window, --dry-run)"). One call. The same turn's other calls were not affected.
- Cost: three calls, about 30 seconds. The `ls`-is-`eza` trap from the seventeenth's item 7 did not recur in this session's own commands (no `--sort` flag was used by the chief).

## What went well, worth repeating

- **It asked the reviewers to judge its own calls.** The second review briefs named the two seventeenth-session decisions as to be judged, not accepted; B2 is the review doing that job. The user was handed the question with a recommendation and a one-line cost, first in the message (22:42:03), and answered in six words.
- **Reviews started at 85 seconds.** First reply 22:36:46 (75 s), first dispatch 22:36:56, both reviews running by 22:37:20, back at 22:40:45 and 22:41:24, findings committed 22:41:46 and the user told at 22:42:03, 39 seconds after the second read. Context at the first reply was 113,378; about 53k tokens of reading, all of it used.
- **It acted before it answered, again.** The user's "earth wins" (23:12:11) went into the wiki and `fix-cs17-9.md` in the same turn and the brief left 61 seconds later; the done line of `gt01` (23:13:21) was answered with a brief at 23:13:49.
- **A quota stop was a plan, not a stall.** The chief read the pane (22:35:47), stated the reset time with the reason for waiting for the same builder (not a half-finished hand-over to a Sonnet builder), set a wake, and made the resume brief say "commit as soon as the check passes" so a second stop loses nothing. The resume went in 32 seconds after the wake.
- **Decisions on the user's yes were recorded with their words and the earlier calls named as the seventeenth's** (wiki section "Earth wins over a sunlit rock", `121ad80`), not smoothed over.
- **No refused `./wf push`.** The ticket-filing subagent wrote under `docs/plans` in the shared checkout and was committed after it finished (23:14:56); the chief's push at 23:13:06 came before it started. The seventeenth's candidate 4 was not tested, because no push was due while a subagent was writing.

## Interventions: the transcript's count

Definitions are `docs/agents/workflow.md` ("Intervention"). My count; times EST. The user sent one message after the command (23:12:11). The subagent hand-back that the transcript stores as "Another Claude session sent a message" (23:14:54) is not the user's.

| Bucket (my reading) | Time | The user's words | Reading |
|---|---|---|---|
| Product | 23:12:11 | "earth wins, go with your rec." | The answer to the chief's question (22:42:03) on a sunlit rock against Earth in the sky. What the product shows. |
| None | 23:12:11 | "close the 3030 prototype" | A yes to the chief's question in its first reply ("is the HUD prototype on port 3030 still wanted?"). The pane had been kept for the user's own pick of a variant, so asking was the user's to answer; I read it as no bucket, not staffing. |

Counts as I read them: **staffing 0**, **guidance 0**, **reserved 0**, **product 1**, **none 1**. The handoff's `Interventions:` line (line 52) reads "staffing 0 · guidance 0 · product 1 · reserved 0 · counted yes", which agrees; the "close the 3030 prototype" yes has no count there. The clean streak is the handoff's to state (1 of 5 going in, per the chief's first reply).

## What came back from the seventeenth retro

- **Came back:** the clock read in the same turn as a written time (candidate 1, in practice, not as a rule); the done-line wait hand-written (candidate 3), now with a quota branch.
- **Still absent:** `./wf wait` (item 4); a warning at the 150k crossing (item 5, 68 to 81 s late); `./wf balance` marking idle panes (the first balance at 22:35:59 still counted `proto-hud`, weight 5, which ended when the user said to close it); a brief that carries the removed thing's reason and cost (item 1, no instance this session, the same shape had already cost a round).
- **Not tested:** subagents in a worktree (candidate 4, no refused push); the `ls`/`eza` line (candidate 7); an answer to a `NEEDS` checked against neighbouring tests (candidate 8, no `NEEDS` this session).
- **Gone:** the chief's times written ahead of the clock.

## Not shown

- What the `cs17` and `gt01` panes said between the resume and the done lines, and whether `gt01`'s evidence round returned a clean branch (still running at 23:15:18). Whether the new waits for `cs17` and `gt01` returned early or on time.
- Whether the README fixes in the standards findings were independent of the camera question (item 2).
- What the user did between 22:42 and 23:12 and whether they read the 22:37 reply's question on port 3030 before the 22:42 message.
- Whether a stop on the Google quota is per account or per pane: the chief's "its fix round waits on the same Google quota" is its reading and I did not test it.
- The two new tickets (22, 23) and the guided-tour 05 comment (written by a Sonnet subagent; its report said it ran no browser and no code).
- The user's message time, 23:11 against the record's 23:12:11 (item 6).

## Candidates, in order

1. **Say where the runtime evidence goes, in the builder card or the brief template, and name the folder shape (`docs/plans/<plan>/runtime-checks/<date>-ticket-NN/` with `shots/`, the check scripts and a README).** A builder's scratch folder is not reachable by a reviewer; this session spent a round on it, and 17's second reviews were also about what the README claims against what the script does. A filesystem check that every PNG a README names exists, and every behaviour it names has a step in the script, is the mechanical half. Item 3.
2. **A decision that loosens or drops an earlier ticket's test, or reverses what a ticket's builder chose, is the user's unless their words name it.** The user's "yes to all three reversals" was read as cover for dropping a bound; the second spec review caught it and the user reversed both calls. A line in the chief-of-staff card, or a Standards review item that lists any test weakened by a brief and asks for the user's quoted words. The seventeenth's candidates 2 and 8 are the same shape. Item 1.
3. **`./wf wait <name> <brief>`, anchored on the brief's name, returning on `DONE|NEEDS <role>` and on `quota reached|out of usage`.** Hand-written a fourth time; this one found the quota case that `herdr agent wait` and the earlier loops did not. The card and `herdr.md` should name it before `herdr agent wait` for `agy` panes. Item 4.
4. **A pane roll-call at session start: each agent pane's status line and any quota marker in one command.** The chief read two panes by hand (22:35:46) and found a builder that had been stopped for 40 minutes; the handoff had no way to know, since it was written before the stop. Smaller than candidate 3 if `./wf wait` exists. Item 3.
5. **Send the parts of a fix round that do not depend on a pending user answer.** 31 minutes of an idle builder while one question was open. Judgement, not a check; one line in the card's fix-round text. Item 2.
6. **A warning at the 150k crossing, not on the next prompt.** Unchanged from the fifteenth through the seventeenth: here 68 to 81 seconds, with a brief, a script and a reply in between. Item 5.
7. **The time of a user's message comes from the record or a `date` read after it, not from the chief's memory of the wait.** One minute behind here; "about 22:33" for the `/clear` was an estimate in a handoff. Small. Item 6.
