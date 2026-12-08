# Retro: the twenty-sixth chief-of-staff session, 2026-12-08

What went wrong and what worked in the twenty-sixth chief-of-staff session in neoApp, omarchy, 2026-12-08 (`/clear` 18:37:47 EST, `/chief-of-staff` 18:38:13; the transcript stores UTC, this page gives local EST, UTC-5). It could not be cleared until it stopped two background waits and a ticket-filing subagent (18:39:21), took the user's "start a coodinator task or something on the main pc" (18:40:49), had an `rm -rf` refused (18:41:04) and hand-started a coordinator `pc-coord4` on the main PC (18:42:38), first on Sonnet, then on Opus. Every change below is a **candidate**: nothing is decided or pursued. Previous retro: [retro-2026-12-08-twentyfourth-cos-session](retro-2026-12-08-twentyfourth-cos-session.md).

Source: **not the transcript named in the request.** `1ac948a7-...jsonl` ends 2026-12-06 21:17 (the third session of that day); this session is `25fc75fc-7fbd-4e5e-89c6-f91b039b863b.jsonl` (its first record is the `/clear`). I read it with `jq` (times, tool calls, every assistant text, user turns) up to my read at 18:43:57 EST, and the handoff update, the brief `briefs-2026-12-08/coordinate-pc.md` and the `permissions.md` diff of `8f0c749`. The session was still running when I read, so the later user words below ("no coodinator need to be smart opus and up", "remember this choice ...") I know only from `permissions.md`, not from the transcript. I did not read the twenty-fifth session beyond its user turns, or any subagent's or pane's transcript. Order is by cost.

## What went wrong

### 1. A subagent and two waits kept the user from `/clear` and `/exit`

- The twenty-fifth session sent fix round 3 to `gt02` through a subagent (`a8c76e8d258f698f9`, 66 s, 7 tool uses). The user's attempts, from the twenty-fifth's file and this one: "can i run clear then?" 18:37:13, `/clear` 18:37:47, `/exit` 18:38:01 (three; the request says "three times"). The subagent's report landed at 18:38:01.755, 111 ms after the `/exit`, into the cleared session, which answered at 18:38:13.
- This session then did what the card says not to: at 18:38:37 and 18:38:38 it armed plain background `herdr agent wait gt02` and `gt03` over `ssh pc` (tasks `b0qrqvru3`, `bdvyijbu1`) and at 18:39:15 started a ticket-filing subagent (`ae09ec38e61a44102`, a default background `Agent`). All three had to be stopped with `TaskStop` at 18:39:21 to 18:39:22. The ticket subagent had written nothing (`git status` clean, 18:39:23). Handoff and message say "at the user's word"; the transcript has no user text between the `/exit` (18:38:01) and 18:40:49: the chief stopped them on its own at 18:39:20 ("so `/clear` and `/exit` stay quiet").
- The card's "Smart zone" (`chief-of-staff.md` line 17) says work that may outlast the session runs in a Herdr pane, never as a subagent, and its "Watching" bullet (line 18) says to arm a wait for every pane and again after each wake. Together they pull against each other at a session's end: the user was trying to leave, and the chief armed waits as the card says. Same cause as the twenty-fifth's subagent.

### 2. Slow first words; the finish line given at the end, not the start

- `/chief-of-staff` at 18:38:13.651; first words to the user after it at 18:39:20.483 (67 s: 14 tool calls, nine reads/commands before it); the finish line at 18:40:00.919 (107 s): "this session counts as one staffing intervention ... the clean streak stays at 0 of 5". The card (line 15) says at session start, count both numbers from the `Interventions:` lines and tell the user. No `Interventions:` grep ran; the streak was taken from the handoff. The regression count was never said. The 18:38:13 message before the command was the answer to the subagent's report, not a start-up message.
- The first command was a chain (`ls ... && cat ... && git show ... | head`, 18:38:16), refused by the one-command hook; re-sent split at 18:38:18. Same as the twentieth to twenty-fourth (five sessions); the twenty-fifth I did not read.

### 3. A "copy of `.env.local`" that was a symlink, handed to the user as a secret and then `rm -rf`'d

- The subagent's report (18:38:13 relay) said the reviewer's scratch copy "holds a copy of `.env.local` (the NASA key)". The chief wrote that into the handoff (18:39:35) and told the user at 18:40:00 "needs your yes". The user said "yes on the sratchpad" (18:40:49). `ls -la` at 18:40:55 showed `.env.local -> /home/cookieninja/projects/neoApp/.env.local`, a symlink, not a copy; the chief ran `ssh pc "rm -rf .../scratchpad/copy"` nine seconds later (18:41:04) and the auto-mode classifier refused it ("Undermining Oversight"). It did not retry. At 18:41:05 it listed the real file (126 bytes, Dec 6 20:26) and the scratch dir, both intact. I infer, not tested, that `rm -rf` would have removed the link and not its target.
- So the handoff, the 18:40:00 message and the user's "yes" rested on a wrong description, and the user was handed a step ("say yes") the card says is the chief's own (line 29). The copy is still there; `permissions.md` and the brief tell the coordinator not to delete it. The refusal is probably the same one the reviewer met: the second `rm -rf` of a path already refused, after the user's "yes" the classifier does not see as an approval of that command (inferred).

### 4. The coordinator was hand-started, first on the wrong model, with no `./wf dispatch` role

- `./wf dispatch --help` (18:40:54): roles are builder, runtime-check, standards-review, spec-review, researcher; no coordinator, and the Assignment has no coordinator row (`jq` at 18:40:57). The chief copied the 12-07 hand-start (18:42:25 to 18:42:38: `herdr tab create`, `herdr agent start pc-coord4 --model sonnet`, `herdr agent prompt`). The Sonnet pane was closed at 18:43:10, about 30 s after it started; the Opus restart (`wM:pQ`, tab "Coordinator 4 (opus, supervised)") followed on the user's later word. The 2026-12-06 handoff (line 59) proposed a coordinator row so dispatch could start one; it was "a job for next cos" and is still open.
- The model is a new fact: nothing written said a coordinator must be Opus; the Sonnet coordinators of 12-06 and 12-07 were the precedent the chief followed. `permissions.md` now says "Opus or above".

## What went well

- **Stop, then say plainly.** 18:39:20 "Stopping everything this session has running in the background", `TaskStop` on all three within 2 s, `git status` checked, and an 18:40:00 message that says what held the user, what is unaffected (both builders working in their panes), what was left.
- **The brief answers part of the tenth, twelfth and thirteenth retros** (a coordinator filling its context unwatched, `pc-coord3` stopped about 41 min in): "Keep your context small" (heavy reads to Haiku/Sonnet subagents, one background wait per pane, `idle` is not a done line, the loop that held); a hand-over at about 100k tokens; a state file `pc-coord4-report.md` committed and pushed at every change; no landing, no push of ticket branches, a sixth fix round stops. It does not answer: the coordinator has no way to read its own token count (the thirteenth retro's "readable coordinator context size" is still absent), the "start your own successor before stopping" candidate, a watcher on the PC, or any word to the user about when the coordinator may stop ("Nobody watches your pane" is said to the coordinator, not the user). Filling the tenth's 25 to 40 min lies ahead of this coordinator: it started 18:42.
- **The user's words were written down at once**: the grant entry is in `permissions.md` (`8f0c749`) with the quote, the chief's reading marked as its own, and "Not said: the coordinator's rung".

## Interventions: my count

Buckets: `docs/agents/workflow.md` ("Intervention"). Task notifications and the subagent report are not the user's.

| Bucket | Time | The user's words | Reading |
|---|---|---|---|
| Staffing | 18:37:13 to 18:38:01 | "can i run clear then?"; `/clear`; `/exit` | The user stepped in because the session could not end (a subagent and then waits held it). The handoff counts this one. |
| Staffing | 18:40:49 | "start a coodinator task or something on the main pc to take over for you or somethign yes on the sratchpad" | Who runs the work after the chief leaves, and an approval of a delete. The card already says a pane, not a subagent. |
| Guidance (doubtful) | about 18:44, from `permissions.md` | "no coodinator need to be smart opus and up" | A model floor for coordinators, new; written to `permissions.md` (`8f0c749`). Staffing if the Sonnet start counts as an agent call the user corrected. |

My count: **staffing 2, guidance 1 (doubtful), product 0, reserved 0.** The handoff says staffing 1. The start was clean streak 0 of 5, regression count 1 (the twenty-fourth's end; I did not score the twenty-fifth). This session is counted: **streak 0 of 5, regression count at least 2** (24th: 1 call; 26th: 2). The gate is far.

## Corrections to the handoff

- "Both waits and a ticket-filing subagent were stopped at the user's word": no user text between 18:38:01 and 18:40:49; the chief stopped them at 18:39:20.
- "A copy of `.env.local`": a symlink to the real file (`ls -la`, 18:40:55); nothing secret sat in the copy.
- "Interventions: staffing 1": my count is 2, with the 18:40:49 message.

## Candidates, in order

1. **The card says: at a session's end, or when the user is clearing, no wait and no subagent; the exception to "arm a wait for every pane" is a session that is handing off.** Item 1; the 25th's subagent and this session's waits. A card line, or the SessionStart text after a `/clear`. Better: a `./wf dispatch` that starts the round-sender as a pane.
2. **A `coordinator` role in `./wf dispatch` and a coordinator row in the Assignment on Opus, with a floor line "never Sonnet".** The hand-start twice (12-07, 12-08), the wrong model once, a `herdr` call chain by hand. Needs the user (a new Assignment row is reserved).
3. **A first-words rule: say the streak and the regression count from the `Interventions:` lines in the first message.** 67 s to first words and 107 s to the numbers; no grep ran. A one-line `./wf` that prints both.
4. **Reviewer scratch copies exclude `.env.local` (no symlink) and the reviewer's brief says so; and a chief checks a claimed secret with `ls -la` before it writes it to a handoff.** Item 3. The 12-08 brief already tells the next reviewer; the 18:00 one did not.
5. **A coordinator that can read its own context size, and a successor start at the hand-over.** Open since the thirteenth retro; item "What went well".
6. **The one-command hook note in SessionStart (sixth session by the class count, if the twenty-fifth also did it).** Item 2; over the bar since the twenty-second.
7. **When the auto-mode classifier refuses a command the user said yes to, the card says: do not re-run, write the exact command and the user's words into the handoff, and let a pane do it.** Item 3. The chief did not retry (right), but nothing says where it goes.

## Not shown

- The twenty-fifth session beyond its user turns, and whether it counted this as its staffing call.
- The coordinator's work (started 18:42): no report read; whether it fills its context.
- What the user said after 18:43:57 (the "no coodinator need to be smart opus and up" quote and the "thumbs up" request are from `permissions.md`, not seen in the transcript at my read).
