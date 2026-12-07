# Retro: the tenth chief-of-staff session, 2026-12-06

What went wrong and what worked in the tenth chief-of-staff session in neoApp, omarchy, 2026-12-06 (20:52:35 EST, a `/clear`, then `/chief-of-staff` at 20:52:42, to the last line read at 21:18:06; the transcript stores UTC, this page gives local EST, UTC-5; Claude Fable 5.2 per its commit trailer). It picked up the ninth session's handoff, relayed five user calls to the main PC coordinators, replaced the first coordinator (`pc-coord`, context past 280k) with `pc-coord2`, replaced `pc-coord2` after about eight minutes, had ticket 18 written, filed the owed tooling ticket (workflow-tooling 17), wrote its handoff and started a research agent. Connected-system 10 (`ec54540`) and 07 (`32c104a`) landed under it. Read it when you hand a coordinator over, brief a replacement, read a pane on the main PC, or write a time into a note. Every change below is a **candidate**: nothing here is decided, and none was pursued. Handoff: [2026-12-06j-chief-of-staff](../handoffs/2026-12-06j-chief-of-staff.md). Previous retro: [retro-2026-12-06-ninth-cos-session](retro-2026-12-06-ninth-cos-session.md).

Source: this session's transcript, `5c222baf-d670-4f62-8e98-a0759d663951.jsonl` (the task named `1ac948a7-...`, which is the id in this session's task-output paths; that id's own file is an earlier session's, last written 16:17 local; this session's lines live in `5c222baf-...`, the newest file), read with a script that prints user messages, tool calls, results, sizes and timestamps. Sizes are input, cache read and cache create tokens on each main-chain assistant message. Also `git log` on master from 20:45 for the commit times, the commits `a2d780b`, `fb51c89`, `159504b`, `487b517` and `a536d4a` for the coordinator's notes and the briefs, the Intervention definition in `docs/agents/workflow.md`, and the ninth retro. I did not read the subagents' transcripts, any pane live, or `pc-coord2`'s second context (nobody had by 21:18:06). The session was still running when I read it (the user's fifth message arrived at 21:17:27). Order is by what each item cost, highest first.

## What went wrong

### 1. Two coordinators filled their context in 9 min 26 s, and the second one on a brief that told it to read most of the repo

- `pc-coord`'s own report (read by the chief of staff at 20:52:54) said its context was past 280k, and the scout's hand-back (20:54:34) repeated it. The chief of staff relayed three user calls at 20:56:03 and told it to stop at a clean point; its hand-over commit is `a2d780b` (20:56:30), 27 s later.
- The replacement brief, `coordinate-pc-night.md` at `487b517` (committed 20:57:34), has a "Read first" of seven docs plus `AGENTS.md`, the whole of `pc-coord-report.md` (23,420 bytes at that commit, 110 lines), then `herdr agent list` and a read of each open pane. `pc-coord2` was prompted at 20:58:05. It landed 10 (`7b73720`, 21:00:20) and 07 (`7eea333`, 21:04:51) and, at 21:05:56 (pane text, read by the chief of staff), said "My context is past the limit". That is 7 min 51 s after its prompt and 9 min 26 s after `pc-coord`'s hand-over note. It had finished two landings in that time, so the work was not wasted; the cost is the second hand-over on a full context in about 14 minutes (`pc-coord`'s state note `159504b` at 20:51:58 to `pc-coord2`'s stop at 21:05:56).
- The chief of staff's fix: `a536d4a` (21:06:13) adds an Update section to the brief (read only the hand-over in `pc-coord2-report.md`, the card and the brief; give pane, findings and screenshot reads to its own subagents on haiku or sonnet), then `/clear` through `herdr agent prompt pc-coord2 "/clear"` (21:06:21) and a fresh prompt (21:06:31). The `/clear` worked. At 21:06:41 it told the user the stop was "mostly from reading". That cause is its inference: the coordinator said only that its context was past the limit, and no token size of the coordinator was read at any point. The tightened brief was untested at 21:18:06: at 21:12:06 the coordinator was "still in its first turn after the restart", and no one had read a later turn.
- At 20:58:21 the chief of staff put "a replacement on the same row (Sonnet, supervised) was my call" to the user, and again at 21:16:10 asked whether the coordinator should run on Opus; no answer by 21:18:06.
- Candidates: (a) a coordinator brief is written small from the start: its state file holds the hand-over (about 40 lines) and the recipes sit in a separate file read by search, so the first read of a replacement is a few thousand tokens, not the whole of the old coordinator's notes; (b) the chief of staff reads the coordinator's size (a number, not its own words) at each wake-up, and prompts a hand-over at 120k, not after it stops; (c) the brief says "do not read every pane": the scout's table already gives the state. (d) The open question to the user: Opus or Sonnet for the coordinator.

### 2. The main PC's panes in the chiefs' tab are unreadable, so state came from commits

- The scout (hand-back 20:54:34): "Main PC panes are very narrow, so pc-coord's pane text is fragmentary". The scout's table says "appears clean", "fragmentary", "not seen" for six review rows, and the chief of staff relayed "both appear clean" to the user at 20:54:46.
- The chief of staff's own read of `pc-coord` at 20:56:45 (`herdr agent read ... --lines 60`) returned two or three letters per line ("te / a / nd / st / ep / s)"). It read `git show a2d780b` instead (20:56:52), which gave the whole hand-over. The tab list at 20:57:45 shows tab 1 with 10 panes.
- The new tab for `pc-coord2` (`herdr tab create`, 20:57:48) gave a pane about 190 columns wide: its reads at 20:58:03, 21:01:27, 21:05:41 and 21:05:48 are whole lines. So the width is the number of panes in a tab, and the fix was already used once, without being named.
- Cost: one useless pane read, a scout report whose reviews column is guesswork, and the "appear clean" lines the user was told at 20:54:46 (the reviews were later confirmed clean by `a4c7b59`, 20:59:02, so no harm).
- Candidates: `./wf dispatch` (or the coordinator card) puts each agent in its own tab, or no more than three panes a tab; a brief says "read findings files and commits, a pane only for its done line"; the scout's brief says "a row you could not read is `unread`, not `appears`".

### 3. Times written ahead of the clock, seven notes, and the chief of staff called `date` once

The clock (omarchy `date` in the scout's report, 20:53:23; the main PC's `uptime` read 20:53:40; the coordinator panes' own "done 8:56 PM" at 20:56:48) agreed throughout, so it is not a skewed machine. The text written without a `date` call is what ran ahead. The chief of staff made one `date` call in the whole session (21:15:16).

| Written in | Committed or sent | Says | Actual by transcript or commit | Ahead |
|---|---|---|---|---|
| `pc-coord-report.md` state heading, `159504b` | 20:51:58 | "written about 21:00 EST" | no later than 20:51:58 | 8 min |
| `pc-coord-report.md` hand-over heading, `a2d780b` | 20:56:30 | "about 21:05 EST" | no later than 20:56:30 | 8.5 min |
| `pc-coord-report.md` update line, `fb51c89` | 20:56:54 | "Update, 21:08 EST" | no later than 20:56:54 | 11 min |
| the chief of staff's brief, `487b517` | 20:57:34 | "`pc-coord` ... stopped at about 21:05 EST" | 20:56:30 | 8.5 min, copied |
| `pc-coord2-report.md`, `eef68f8` | 21:05:42 | "Nothing blocks me (21:08 EST)" | 21:05 | about 3 min |
| the handoff, `b4002be` | 21:15:55 | "prompted it again at about 21:08" and "that worked once at about 21:08" | 21:06:31 | 1.5 min (and "Relayed at about 21:12" for the ticket 18 relay sent at 21:14:44: 2.5 min behind, not ahead) |
| the handoff update, `8aaac23` | 21:17:56 | "Update, about 21:25", "put to the user at about 21:22", "asked at about 21:24" | 21:17:54, 21:16:27 and 21:17:27 | 3 to 7 min |

- The chief of staff's first message (20:53:28) repeated "about 21:00 EST" from the coordinator's report as the time the coordinator reported, 7 min before it could have. The handoff's header "Written at 21:15 EST by omarchy's clock" is right: it follows the one `date` call. The second sentence of the same handoff had no call behind it.
- This is the same class as the ninth retro's item 5 (and the eighth's item 2, the sixth's and seventh's). Its candidate (a time in a note is quoted from a `date` call in the same turn, or `./wf now`) was not applied by the chief of staff or the coordinators; the coordinator brief at `487b517` asked for "by the clock: run `date`" only in the report's wait lines.
- Cost: low each; the next reader cannot order events (a "21:25" update committed at 21:17:56), and the coordinators' "about 21:05" is how the chief of staff's brief came to say a hand-over happened before it had.
- Candidates: as the ninth's: `./wf now` or a rule in the coordinator and chief-of-staff cards that a time in a note comes from a `date` call in the same turn; a pre-commit check on `docs/agents/handoffs/` that refuses an "about HH:MM" later than the commit's own time (a deterministic check: a mechanical pattern, not a judgement call).

### 4. The smart zone was crossed mid-work; what filled it

- First Bash call 20:52:46 at 62,783 tokens (the ninth session's was 62,818 at its first call: a floor of about 63k before any read, 42% of the ~150k line). The four parallel reads at 20:52:53 (handoff 8,792 characters, wiki index 8,384, chief-of-staff card 10,799, `pc-coord-report.md` 19,454) with the `git ls-files` listing of 12,073 characters (a search for the wiki index and handoff that the card names, read after the search; the skill names neither the card nor the folders) took it to 89,940 by 20:53:00 (+26,363 across two steps). Later jumps: +7,133 at 20:57:10 (`./wf dispatch --help`, the old brief of 5,046 characters, a 7,533-character grep), +5,467 for the herdr skill at 20:57:42 (it loaded the skill for `herdr tab create` syntax after a grep of `docs/agents/herdr.md` and two `--help` outputs).
- From 129,259 (20:57:42) to 150,765 (21:12:06) the growth was 21.5k tokens in 14 min with no step over 2.5k: pane tails, relays and the chief of staff's own messages.
- First size over 150,000: 150,765 at 21:12:06, 19 min 24 s after `/clear`. The hook's line spoke at 21:14:35 ("Context ~151k tokens: past the ~150k smart zone"), 2 min 29 s later, on the next event (a subagent's hand-back); it only runs on an event. The chief of staff then relayed ticket 18 (21:14:44), started the retro and the tooling ticket (21:14:58, 21:15:11), and wrote the handoff at 21:15:45 (157,813): 1 min 10 s after the line. The session went on to 170,412 at 21:18:06 because the user asked for research at 21:17:27 and it started it ("costs this session almost no context", 21:18:06) rather than leave it to the next one, as the user offered.
- The first `pc-coord-report.md` read, 19k characters, was stale 3.5 min later (the scout said so at 20:54:34; `a2d780b` replaced its head at 20:56:30).
- No `./wf preflight` call appears in the transcript, and the chief of staff itself read neither `workflow.md` nor `environments.md` (`AGENTS.md` says to run preflight at the start of every session). I cannot say what it would have changed.
- Candidates: the handoff's "Read first" names sections ("the report: its hand-over only"); the chief-of-staff skill points at the card, and the card carries the handoff folder and wiki index paths, so one read replaces the search (the ninth's candidate 6 and the second retro's navigation point); a floor of 63k is worth an owner: one look at what loads into a fresh session.

### 5. Three failed Bash calls in the first five minutes

- 20:52:46: the first call chained `./wf pull`, `tail`, `git log`, `ls` and `find` with `;` and pipes: refused by the one-command hook; split at 20:52:48.
- 20:52:49: the `find` with `\( ... \)` ran in zsh as "no matches found: ( -iname index.md ... )" (the retry dropped the backslashes); the chief of staff then used `git ls-files` (12k characters).
- 20:57:30: `git commit -- <path>` on a file just written and not yet tracked: "pathspec ... did not match any file(s) known to git"; `git add <path>` at 20:57:31, commit at 20:57:34.
- Every ssh to the main PC (21 calls) opens its output with the three-line post-quantum warning (about 280 characters each): about 6k characters of noise over the session; an `ssh -o LogLevel=ERROR` in the user's config or the wrapper would drop it.
- Candidates: as the eighth and ninth retros': one line at the top of the card, "one command per call: no `;`, `&&`, pipes, and `git add` before the first commit of a new file with `-- <path>`"; a `./wf` verb for the main PC (`./wf pc <cmd>`) that adds the zsh login shell and the log level.

## What went well, worth repeating

- **Every subagent had a model:** 6 of 6 `Agent` calls before the retro carry one (`sonnet` for the scout, the ticket 16 note, ticket 18, the retro, the tooling ticket and the research; `haiku` for the finish-line count). The research agent (21:17:48) had its role card and skill named and the user's words quoted.
- **It relayed each of the user's yeses itself, in their words, within seconds:** 20:55:51 to 20:56:03 (12 s), 21:05:30 to 21:05:34 (4 s). No subagent carried one and none was refused. No clock time was put into a relay this session, which avoided the item 3 error there.
- **It wrote the user's answer down fast:** ticket 16 at `d5b4ce0` (20:55:41), 55 s after the message; ticket 18 at `ed103fb` (21:14:22), 2 min 37 s after the yes, with the 15 and 16 blockers moved in the same commit.
- **It had `pc-coord` hand over in 27 s** by telling it at 20:56:03 to stop at a clean point if its context was full, and it checked the commit, not the pane (`git show a2d780b`, 20:56:52).
- **It said what it had not seen:** "I have not read that finding myself" (21:01:40); "nobody has read a turn of it yet" (21:16:10); the staffing choice was handed to the user as a decision (20:58:21).
- **It gave the user a recommendation with each question** (the Key button, the rung, the follow-up ticket, the quota question), and the user answered each in one line.
- **It filed the owed tooling ticket** (workflow-tooling 17, `de078b6`, 21:16:13) after the count showed the class in three sessions, as the finish-line rule says, and left it `needs-info` with a recommendation.
- **It wrote the handoff 1 min 10 s after the context line** and committed it with `-- <path>` (all four own commits used it: 20:57:34, 21:06:13, 21:15:55 and 21:17:56).

## Interventions: the handoff's line vs the transcript

Definitions are `docs/agents/workflow.md` ("Intervention"). The handoff's line (written 21:15): `staffing 3 · guidance 0 · product 2 · reserved 1 · counted yes`, with the user asked "any staffing or token calls I missed?" (21:16:10 and 21:18:06); no answer by 21:18:06. The user typed five messages (times from the transcript):

| Bucket (my reading) | Time | The user's words | Reading |
|---|---|---|---|
| Product | 20:54:46 | "yes to 16 phone only" | What the legend does on a phone (a "Key" button). Product. |
| Staffing | 20:54:46 | "keep neon paused" | Who runs: no Neon builders. The user set the pause earlier (until 21:10, `agy-builder-pause-2026-12-06`); the question was put at 20:53:28. Staffing, 1 (the handoff counts it too). |
| None (the rung's gate) | 20:55:51 | "yes land 12 and chores 01 when reviews pass" | A supervised row waits for the user's yes to land. The ninth retro read this as no bucket (its candidate 9). The handoff counts it staffing. |
| Reserved | 21:05:30 | "leave the rung alone" | Answer to the coordinator's promotion proposal for the two Hydrogen rows (11 clean landings at `supervised`): a rung is reserved. |
| None (the rung's gate) | 21:05:30 | "yes land 13 when reviews pass" | As 20:55:51. |
| Product | 21:11:45 | "yes write the follow-up ticket" | A yes to ticket 18 (the HUD over the rock, the wrong "Compressed" highlight on the phone). Product. |
| Product | 21:17:27 | "can you send a research agent to study this portfolio site so we can bring in inspiration on how to manage visual clutter? ..." | What the page should do about clutter. Product; the handoff update (21:17:56) adds it as "product 3". |

Counts as I read them: **staffing 1 (keep Neon paused), guidance 0, product 3 (the Key button, the follow-up ticket, the research request), reserved 1 (the rung), and two landing yeses with no bucket**. The handoff's line: staffing 3 (Neon and the two landing yeses), product 2 (before the research request, which it added by the update). The whole difference is the landing yeses: the same disagreement as the ninth retro, so one reading is still not written into the card or `workflow.md`. The session is a staffing session on either count (the regression run continues: the finish-line count at the start was 0 of 5 clean, regression 4 sessions, sixth to ninth, per the haiku subagent's count at 20:55:11).

## What came back from the ninth retro

- **Came back:** the first Bash call refused by the one-command hook (item 5); a handoff time that had not happened (item 3); a landing yes counted differently by handoff and retro (table above).
- **Did not come back:** a `./wf pull` blocked by a subagent's files (all four `./wf pull` calls, 20:52:48 to 21:05:50, ran clean); a capacity refusal queueing work (the scout read the main PC at 0.93 load per CPU at 20:53; the refusals were `pc-coord`'s earlier ones, with "19 agents active"); a commit without `--` (all four had it); a yes relayed through a subagent (none).
- **Still absent:** `./wf now`; a coordinator context size readable by the chief of staff; the card's thumbs-up as the done signal (not checked here); a stated reading of the landing yes bucket.

## Not shown

- How many tokens `pc-coord2`'s first context held when it stopped, and what filled it; whether the tightened brief carried it past 150k; anything in its second context.
- Whether the user answered the quota-pause question (workflow-tooling 17), the coordinator-on-Opus question, or "any staffing or token calls I missed?".
- What the research agent produced (started 21:17:48); anything after 21:18:06.
- Whether the user has seen the dev build on port 3000 (the handoff asks).
- The subagents' transcripts and the main PC panes (read live).

## Candidates, in order

1. A replacement coordinator's brief is small from the first: a hand-over of about 40 lines in its state file, recipes in a file it searches, no read-every-pane; the chief of staff reads its size each wake-up and prompts a hand-over at 120k; the Opus-or-Sonnet question is the user's (item 1).
2. Each agent gets its own tab, or at most three panes a tab, so `herdr agent read` returns whole lines; a scout or brief marks a row it could not read as `unread` (item 2).
3. A time in a note, brief or handoff comes from a `date` call in the same turn (`./wf now`), and a pre-commit check refuses an "about HH:MM" later than the commit's own time in `docs/agents/handoffs/` (item 3; the ninth retro's candidate 5).
4. The chief-of-staff skill points at the role card, and the card names the handoff folder and the wiki index so the opening search is one read; the handoff's "Read first" names the sections to read; one look at the 63k floor of a fresh session (item 4).
5. One line at the top of the card for the shell: one command per call; `git add` before `-- <path>` on a new file; zsh does not take `\( \)` in `find`; a `./wf` verb for the main PC that quiets the ssh warning (item 5).
6. The bucket calls: a landing yes at a supervised rung is no bucket (or its own), written once in `workflow.md` so retro and handoff agree (Interventions; the ninth retro's candidate 9).
