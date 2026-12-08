# Retro: the fourteenth chief-of-staff session, 2026-12-07

What went wrong and what worked in the fourteenth chief-of-staff session in neoApp, omarchy, 2026-12-07 (a `/clear` at 19:35:34 EST, the end of the thirteenth; `/chief-of-staff` at 19:37:01; the last line read at 19:54:52; the transcript stores UTC, this page gives local EST, UTC-5). It was asked at 19:37:01 why the main PC's builders were all Claude. It answered with a pane table at 19:37:49 and took the user's correction of its Opus reading at 19:39:20. It added a Gemini researcher row on a Hydrogen model it chose without naming it, the user's answer flipped it to Neon, and the user flipped it back (19:42 to 19:46). It answered two approval cards for coordinator `pc-coord3` on the user's words (19:47:48 and 19:47:57). It loosened, then reverted before committing, the two `./wf land` ask rules in `.claude/settings.json` (19:50:43 and 19:51:08). It wrote `docs/agents/permissions.md` as a first draft (19:50:42 and 19:51:26), and started a Neon builder `wt18` on ticket 18 and a Hydrogen researcher `perms` on the permissions sweep. Read it when a staffing question comes in, when an Assignment row is to be added, when an approval card reaches the user, or when a settings rule is offered for change. Every change below is a **candidate**: nothing here is decided, and none was pursued. Previous retro: [retro-2026-12-07-thirteenth-cos-session](retro-2026-12-07-thirteenth-cos-session.md).

Source: the transcript `01733f49-54a1-4b5f-8801-d3d95d4c8b63.jsonl`, read with a script that prints user messages, assistant text, tool calls and results with timestamps. The file named in my brief, `1ac948a7-...`, is the third session of 12-06 (its last write is 12-06 16:17) and holds none of this one; this session's task-output paths name it too, the harness quirk the thirteenth retro also met. Also `git log` on master from 19:36 to 20:15 EST, the wiki pages the session wrote, the thirteenth retro, and the Intervention definition in `docs/agents/workflow.md`. I did not read the builders', researchers' or coordinator's transcripts, the findings files, or the pane of `pc-coord3` except as the transcript quotes them. The transcript ends at 19:54:52; the handoff, the Haiku check of the permissions quotes (dispatched 19:54:38) and this retro's report are not in it. Order is by what each item cost, highest first.

## What went wrong

### 1. The first reply was 17 reads by the chief of staff, and the card it needed was the last line

- The command came at 19:37:01. The chief of staff made 17 tool calls itself between 19:37:06 and 19:37:37 (the Assignment, the models and herdr rules, two directory listings, the handoff, the wiki pages, two panes read over `ssh pc`, a grep), with no subagent. The first text came at 19:37:49, 48 s after the command.
- The reply's table answered the question well. The approval card for `./wf land --help` in `pc-coord3` was the last bullet under "Waiting on you". The user's next message at 19:46:51 was "I got to approve what?", nine minutes later. The card had been up before this session: the thirteenth retro saw it at 19:31:11.
- Cost: about 9 minutes of a coordinator blocked on a card the user did not read as a question, and the reads themselves. A staffing question is a status question; the reads were the status.
- Candidates: a staffing question is answered by one status command (`./wf balance`, ticket 18, is that command, not yet built); the first reply leads with the one decision the user owns, not the table.

### 2. A researcher row added on a model the user had not named, then flipped twice in four minutes

- At 19:39:55 the chief of staff asked: "Do you want me to add a Gemini researcher row at `trial`, so audits like `cs21` can come off Claude? It needs your yes because it changes the Assignment." No model was named. The user at 19:42:00: "Please yes. We're just spamming Claude usage at this point and we're just burning through tokens for no reason. We're already using Fable as our chief of staff model so that already takes enough. There should be a way you should be able to recognize that the load between all these providers is not proportional and we're burning through one more than the other. Maybe we can come up with some sort of check or some sort of safeguard for this."
- At 19:42:52 it added `agy` `gemini-4-hydrogen-medium` at `trial` to `docs/agents/assignment.json`, on its own choice. No text before the next question said which model it had picked.
- The user at 19:43:25: "No use hydrogen for research." At 19:43:34 it asked a multiple-choice question whose options were its own readings: "Hydrogen" and "Neon, not Hydrogen". The answer recorded at 19:44:01 was "Neon, not Hydrogen". It switched the row to Neon at 19:44:04 and committed at 19:44:45 (`968ae46`), with the message "Neon researcher row at trial ... on the user's yes". The user's yes was to a row with no model, so the message attributes a choice to the user that the user had not made.
- The user at 19:46:16: "Wait no, no, no, switch it back. I thought you originally set Neon as the researcher. I didn't know you changed it from hydrogen to neon." The row went back to Hydrogen at 19:46:19 (`35d25e2` at 19:46:28). At 19:46:33 the chief of staff wrote: "The mix-up was mine: I had added the row on Hydrogen without telling you, so my question read as if Neon were the starting point." Neon was on `master` for about two minutes; no researcher ran on it.
- The first commit of this change, at 19:44:38, was refused by the plans pre-commit check (ticket 18 had no row in `spec.md`). The chief of staff added the row and committed again at 19:44:44 through the hook. The check did its job; the time it cost was the reason the Neon row lived for two minutes at all.
- Candidates: a new Assignment row is proposed with its harness and model named in the question, so the user's yes is to a row, not to a row the agent later fills in; the options are the user's words, not the agent's reading; a commit message quotes the user for what the user said.

### 3. The Opus reading was the chief of staff's own, applied broader than the user meant

- The 19:37:49 reply said: "That traces to your own Opus pick from last night, which I applied more broadly than you may have meant." The reading was Opus by default for larger tickets, Neon as overflow. The panes at 19:37 were five Claude and one Neon, as the reply's table showed.
- The user at 19:39:20: "My intent when I said this last night was so that we can spread the load more evenly between Opus and Neon builders. Rather than doing that we ended up overusing Opus and then all of its reviewers and researchers ended up being Claude builder Claude models too. We're overusing it a lot not just a little. Rather than splitting the load between the two, we just skewed it more towards Claude."
- The chief of staff's reply at 19:39:55 accepted it, marked the old reading overtaken in the wiki (`0dc76d8` at 19:39:44, pushed at 19:39:46), and stated an even-split reading to be corrected. Its rule "ties go to Neon" and its "running builders stay" are its own. The user's 12-06 words are quoted in [opus-builders-for-larger-tickets](opus-builders-for-larger-tickets.md); I did not find them in the 12-06 transcripts under a plain text search.
- Candidates: a standing pick is written with its scope and the split it is meant to keep (the check the user asked for at 19:42:00 is ticket 18); the chief of staff's reading of a pick is confirmed in one line before it staffs the next builder.

### 4. Two approval cards answered by the chief of staff, and the exception written a minute later

- The 19:46:58 reply said: "It asks you because a project rule makes every `./wf land` command prompt, even in auto mode, and I am not allowed to answer that prompt for an agent."
- The user at 19:47:43: "No you should be able to approve that. If I can't do that with auto mode, then I will just run it with `dangerously accept permissions`. I really don't care." At 19:47:48 it pressed `1` on the `./wf land --help` card, which errored ("`land` has no `--help`"). At 19:47:57 it pressed `1` on the dry-run card (`./wf land connected-system-15 --dry-run`). The real landing did not prompt, and 15 was on `master` by 19:51:14.
- At 19:48:20 it wrote the exception into `docs/agents/roles/README.md` and the chief of staff card (`2fcee5d` at 19:48:23). The exception says "the user, 2026-12-07, about 19:50 EST, on a card for `./wf land --help` that had waited 20 minutes". The user's message was at 19:47:43, the edit was at 19:48:20, so the time is two minutes ahead; "waited 20 minutes" is not checked in the transcript. The exception's scope is the chief of staff's reading, and the text says so, which is the right place for it.
- Candidates: a guardrail's exception names the user's words and the chief of staff's reading on separate lines (the text merges them); a time in it comes from a `date` read in the same turn (item 7).

### 5. Two `./wf land` rules loosened, then reverted; the offer had not been answered

- The 19:48:34 reply offered: "I can narrow them to ask only on `--force-window` (the flag that overrides the run window). Say yes and I'll change it." The user did not answer that offer in the transcript.
- At 19:50:43 the chief of staff edited `.claude/settings.json`, replacing `Bash(./wf land -*)` and `Bash(./wf land * -*)` with `--force-window` allows. At 19:51:08 it put both rules back, before the commit at 19:51:30, which staged only `AGENTS.md`, `docs/agents/permissions.md` and the research brief. The 19:52:20 reply told the user: "I narrowed the two `./wf land` rules in `.claude/settings.json` ... Those rules are what generated tonight's prompts ... I reverted it before committing."
- The first draft of `permissions.md` (19:50:42) said the narrowing was "Set as" a grant, with the file and date. The rewrite at 19:51:26 removed that line and added "A change to a permission file (`.claude/settings.json` ...)" to the list of the user's own decisions. The rule against the change came after the change.
- The thirteenth retro's candidate 6 (an allow for `./wf land --help` and `--dry-run`) came back: the same card again, and the same offer.
- Candidates: a change to a permission file is refused by a check or hook without the user's yes, so the rule is enforced and not only written; the offer to narrow a rule is answered before the rule moves.

### 6. A permission written as prose does not stop a prompt

- The user at 19:50:06: "I'm very very tired of these guardrails just piling up and piling up, and none of my permissions that I have already granted has been remembered or set in stone. It just somehow gets lost from session to session. We need to remember my permissions. I can't approve every single little thing when there's a bunch of different agents running at one time and all asking for permission from me."
- The response was a page every session reads: `AGENTS.md` got a pointer at 19:50:45, `docs/agents/permissions.md` came in `f60bf8f` at 19:51:30, a memory note at 19:52:10. The page says of itself: "Where a harness can hold a permission as a setting ... it is set there too and the line below names the rule: prose alone does not stop a prompt." The first draft says the same; the sweep's researcher then found 18 standing permissions, 11 of them not on the page (reported at 19:54:52, its findings in `docs/research/2026-12-07-standing-permissions/findings.md` on branch `research-permissions`).
- The user's complaint is that grants are lost. The page holds them as prose, and the settings that would hold them (allow rules) are not yet set for any of the five on it.
- Candidates: a grant that a harness can hold is written as that harness's setting, with the page naming the rule; the permissions sweep's 21 prompts are sorted by which rule caused each.

### 7. Times written ahead of the clock, three times in two files

- The `date` reads in this session were at 19:39:31, 19:44:06 and 19:46:21 (and the wiki lines that quote them are right). The ticket 18 file was written at 19:43:20, between those reads and the last one before it, which was 3 min 49 s earlier. Its text says "The user, 2026-12-07 19:50 EST" (the user's message was at 19:42:00, eight minutes ahead) and "2026-12-07, 19:55 EST, chief of staff" (twelve minutes ahead of the write). The 19:44:09 and 19:44:10 edits corrected both, after the 19:44:06 read.
- The guardrail text (item 4) says "about 19:50 EST" for the user's 19:47:43 message, written at 19:48:20 with no `date` read since 19:46:21: two minutes ahead.
- The thirteenth retro's candidate 4 (a time in a note comes from a `date` call in the same turn) came back, and it is still absent: there is no `./wf now`.

## What went well, worth repeating

- **It corrected its reading at once and said so.** The 19:39:55 reply: "I took 'Opus on larger tickets' to mean Opus by default with Neon as overflow, and that produced the opposite of what you wanted." The wiki was fixed and pushed inside 25 s.
- **It admitted the one mix-up in its own words**: "The mix-up was mine: I had added the row on Hydrogen without telling you" (19:46:33), with the Neon version's life (about two minutes) stated.
- **The pre-commit check caught a missing ticket row (19:44:38), and the chief of staff fixed the row and committed through the hook** (19:44:44), with no `--no-verify`.
- **It said what it had not read.** "I am relaying its summary; I have not read the findings file myself" (19:41:59, about the ticket 21 audit).
- **It showed each card's command and what it did before answering**, and reported the errored card as it was: "It just errored, since `land` has no `--help`" (19:48:34).
- **It reverted its own settings edit before committing** (19:51:08, commit at 19:51:30 staged three paths, none of them `.claude/settings.json`) and said so (19:52:20).
- **The permissions draft separated the user's words from readings**: "Only the user's quoted words grant anything. Where a line says 'reading', that part is an agent's interpretation and the user has not confirmed it." The sweep's quotes were sent to a Haiku check at 19:54:38 before the page was filled.

## Interventions: the transcript's count

Definitions are `docs/agents/workflow.md` ("Intervention"). This is my count from the transcript; times are EST. The user typed eight messages after the command line.

| Bucket (my reading) | Time | The user's words | Reading |
|---|---|---|---|
| None | 19:37:01 | `/chief-of-staff`, args: "Is there a reason why all of the builders I see in the main PC are Claude-based builders and not any Neon builders at all? Why are we sending everything to Claude, like reviewers and builders and all? That makes no sense. Is that 21 reviewer reviewing Neon's work?" | A question, not a decision. None. |
| Staffing | 19:39:20 | "My intent when I said this last night was so that we can spread the load more evenly between Opus and Neon builders. ... we just skewed it more towards Claude." | The builder row for larger tickets was the agents' own call (the chief of staff's reading of the Opus pick). The user steps in. Staffing 1. |
| Reserved | 19:42:00 | "Please yes. ... Maybe we can come up with some sort of check or some sort of safeguard for this." | The new Assignment row (`agy` researcher, `trial`) is the user's by rule; the check it also asks for is ticket 18. Reserved 1. |
| Reserved | 19:43:25 | "No use hydrogen for research." | The model of that new row, an Assignment choice. Reserved 2. |
| Reserved | 19:46:16 | "Wait no, no, no, switch it back. I thought you originally set Neon as the researcher. I didn't know you changed it from hydrogen to neon." | The same row's model again. Reserved 3. |
| Staffing | 19:46:51 | "I got to approve what?" | The user is asked to answer an agent's approval card. Staffing 2. |
| Guidance | 19:47:43 | "No you should be able to approve that. If I can't do that with auto mode, then I will just run it with `dangerously accept permissions`. I really don't care." | A new kind of call for the chief of staff (answering cards on the user's words), written at 19:48:20 in the roles README and the chief-of-staff card (`2fcee5d`). Guidance 1. A reader could count the answer itself as staffing, since the definition names it; I count the rule it set. |
| Guidance | 19:50:06 | "I'm very very tired of these guardrails just piling up and piling up, ... We need to remember my permissions. I can't approve every single little thing ..." | A new kind of record: one page every session reads, written at 19:51:26 in `docs/agents/permissions.md` and `AGENTS.md` (`f60bf8f`). Guidance 2. |

Counts as I read them: **staffing 2** (19:39:20, 19:46:51), **guidance 2** (19:47:43, 19:50:06), **reserved 3** (19:42:00, 19:43:25, 19:46:16), **product 0**, **one with no bucket** (19:37:01). The session is a counted session with staffing, so the clean streak is reset; the regression count takes it. The staffing calls were both the agents' own calls that the user had to step into: the builder row (19:39:20) and the approval card (19:46:51).

## What came back from the thirteenth retro

- **Came back:** times written ahead of the clock (item 7, three times in two files); the `./wf land --help` card and its allow (item 5, the same card, the same offer); the "unwatched" and "stopped at context" items did not occur in this session's transcript.
- **Still absent:** `./wf now` (item 7); a permission allow for `./wf land --help` and `--dry-run` (item 5).
- **Not tested here:** the thirteenth's candidates about the integrated build and the prototype audit; nothing in this session's transcript was a wave's user look.

## Not shown

- The builders', researchers' and coordinator's transcripts; the findings of the ticket 21 audit (`docs/research/2026-12-07-prototype-against-build/findings.md`), which the chief of staff relayed from the researcher's summary; the `perms` findings on branch `research-permissions` (`7eee274`), which I read only as the chief of staff reported them.
- The Haiku check of the permissions quotes (dispatched 19:54:38) and its result; the handoff; this retro's report and the time it finished (the session's last recorded time is 19:54:52).
- Whether "waited 20 minutes" (19:48:20) is right; the card's first appearance in the pane was at 19:37:24, and the thirteenth retro saw it at 19:31:11.
- Whether the user wants the `./wf land` narrowed (no answer in the transcript), and the user's answers to the three audit questions (none).
- Whether `wt18` (Neon, ticket 18) finished.

## Candidates, in order

1. A new Assignment row is proposed with its harness and model named, and the choices are the user's words; the chief of staff does not fill a row with a model the user did not name (item 2).
2. A permission a harness can hold is written as that harness's setting, and a change to `.claude/settings.json` by the chief of staff is refused by a check or hook without the user's yes (items 5 and 6).
3. `./wf balance` (ticket 18) answers a staffing question in one call; until it exists, a staffing reply leads with the one decision the user owns, not the table (items 1 and 3).
4. A `./wf now`, so a time in a guardrail, a ticket or a relay comes from a `date` read in the same turn (item 7; the thirteenth's candidate 4, still absent).
5. The `./wf land --help` and `--dry-run` allow (the thirteenth's candidate 6), which the user's 19:47:43 message points at; the chief of staff proposes the rule change and the user answers it (item 5).
