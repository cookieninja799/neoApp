# Retro: the second chief-of-staff session, 2026-12-06

What went wrong and what worked in the second chief-of-staff session in neoApp, omarchy, 2026-12-06 (11:36 to 13:21 UTC, Claude Fable 5.2; local time is UTC-5, so 06:36 to 08:21). It landed scene-rebuild tickets 01 to 08 and the Antigravity `.git` fix. Read it when briefing a builder, watching a pane, dispatching into a tight memory budget, landing, or deciding when to hand off. Every change below is a **candidate**: nothing here is decided, and none was pursued. Handoff: [2026-12-06b-chief-of-staff](../handoffs/2026-12-06b-chief-of-staff.md). Previous retro: [retro-2026-12-06-first-cos-session](retro-2026-12-06-first-cos-session.md).

Source: this session's transcript, `294f1403-094b-4c51-a38f-e58c50fd8068.jsonl`, from the `/clear` and `/chief-of-staff` at 11:36:52 and 11:36:58 to the handoff write at 13:21:29, and the briefs and reports it produced. Times are UTC. User messages typed while the chief of staff was working are recorded in the transcript as `queued_command` attachments, not as user rows: a count made from user rows alone misses four of them. Already written by the session and cited, not repeated: [agy-sandbox-and-worktrees](agy-sandbox-and-worktrees.md), `docs/plans/scene-rebuild/RUNS.md`, the briefs in `docs/agents/handoffs/briefs-2026-12-06/`, [scene-rebuild-decisions](scene-rebuild-decisions.md), `docs/agents/standards.md` ("Rules"). Order is by what each item cost, highest first.

## What went wrong

### 1. The session passed the smart zone unseen, again, and the first size read hit the wrong file, again

- 11:37:00: the session started at 56,609 input tokens (skill, `CLAUDE.md`, handoff reads). Sum of `input_tokens` + cache read + cache create of each main-chain assistant message, the sum `.agents/workflow/context-size.mjs` uses: 100,303 at 11:43:24; 150,240 at 11:58:46 (the first over the 150k line, 22 minutes in); 200,949 at 12:12:18; 250,461 at 12:24:12; 300,016 at 12:54:27; 352,800 at 13:18:06; 360,088 at 13:20:07.
- The growth was spread over about 430 assistant messages. The largest single step was 9.5k at 11:37:08 (the startup reads); after that none passed 5.1k. No one read dominated: the cost is many pane reads and diffs, each 1k to 4k.
- The size was first read at 13:19:53, three seconds after the user asked at 13:19:50 ("what context window here?"). The chief of staff read no size at any ticket boundary (landings at 11:49, 12:09, 12:15, 12:17, 12:25, 12:31, 13:14, 13:17), although the card says to and the first retro's candidate 2 said the same.
- The transcript holds no hook line: no attachment of type `hook_*` or for UserPromptSubmit anywhere in it. Same finding as the first retro (item 6): whether the hook ran and its line was not recorded, or did not run, is not shown.
- 13:19:56: the first read command, `ls -t <dir>/*.jsonl | head -1`, failed because `ls` is an eza alias on this machine (`invalid value ... for '--time <FIELD>'`). 13:20:01: the second took the file named after the tasks directory in the task-output paths, `e46a63cd-...jsonl` (last written 04:29 local), and read 167,820 tokens. 13:20:06: a third, with `command ls -t`, found `294f1403-...jsonl` and read 360,088. The user was told the right figure at 13:20:35. The first handoff (`2026-12-06-chief-of-staff.md`, line 3), read at 11:37:03, records the same wrong-file mistake but says only that the file was the `workflow-setup` session's, not how to find the live one.
- Cost: about 210k tokens past the line, 81 minutes of work in the over-zone range, and a handoff written on the user's prompt. The Claude plan limit note arrived at 13:14:39 and the user's "try now" at 13:16:42; the transcript does not tie the limit to the size, but the second handoff records the plan at 98% of its 5-hour limit at 13:09.
- Candidates:
  - `./wf context` that finds the newest `.jsonl` of this project itself (no `ls`, no path guessing) and prints the size and the line; the card says to run it after each landing. The script already reads a transcript; it needs a mode that finds one.
  - A one-time check that a UserPromptSubmit hook's output reaches the session in this Claude Code version (first retro, item 6).
  - The handoff rule "newest transcript file" (written in the second handoff, "Rules") belongs next to the card's size step, with the eza trap named.

### 2. `node_modules` three ways: the main checkout emptied, the landing check stale, and four `npm ci` runs in the main checkout

- 12:16:05 (`ee9ea38`): the builder briefs for tickets 04 and 06 said: "Next 16's Turbopack build fails on the `node_modules` symlink `./wf worktree:deps` makes: replace it with `npm ci` in this worktree before the first `./wf check`." Both builders started at 12:16.
- 12:17:35 to 12:19:34: the chief of staff started a dev server for the user ("can we bring up a dev server i can look at?", 12:17:10), found port 3000 held by a hung `next-server` from an earlier session, killed it at the user's "close the old one that was still up" (12:18:32), and the new server failed with `next: command not found`. The main checkout's `node_modules` held 0 entries; the worktrees of 04, 06 and 08 held real directories (398, 398, 400).
- The directory's modified time was 07:17 local (12:17 UTC), one minute after 04 and 06 started. `npm ci` deletes `node_modules` before installing, and through a symlink it deletes the main checkout's. That fits the chief of staff's reading at 12:20:20 ("most likely a builder ran `npm ci` through the worktree's symlink"). It is not proven: no transcript shows the builder's command. Tickets 02 and 03 (briefs without the wording) had already replaced the symlink on their own, at about 12:03 and 12:08, and nothing was emptied then.
- 12:19:42: `npm ci` in the main checkout, 9 s; the dev server answered 200 at 12:19:57. Cost: about 2.5 minutes and a dev server the user was waiting for. From ticket 07 on (12:31:41, `build-sr07.md`, and later `build-sr05.md`, `build-sr09.md`) the brief says `rm node_modules` first and never to run `npm ci` or `npm install` while it is a symlink. The session's own wiki page says the cause is not fixed in `./wf` as of `cookieninja799/neoApp@c9171e1`.
- Landing 01, 11:47:59: `./wf land` runs `./wf check` in the main checkout, which still held Next 14's `node_modules`. Check failed: typecheck (`.next/types/app/page.ts` not found), lint (ESLint 8.57.1 against the ESLint 9 config), test (`vitest: command not found`). The stale build rewrote `tsconfig.json` and `package-lock.json` in the main checkout, and the cleanup refused to switch branches. 11:48:30: the chief of staff discarded the rewrites, ran `npm ci`, deleted the `land/` branch, landed at 11:49:07 (`db29fcb`). From then on it ran `npm install --no-save <package>` before a landing that added a package (13:12:55, ticket 07) and `npm ci` after, and no later landing failed this way.
- `npm ci` in the main checkout ran at 11:48:30, 12:09:57, 12:19:42, 12:31:05 and 13:14:35: each time a landing changed dependencies under the user's dev server.
- Candidates:
  - `./wf worktree:deps` makes a real install in the worktree (not a symlink) when the worktree's `package-lock.json` differs from the main checkout's, or always, since Next 16 cannot build through the link. Then the brief needs no line about it.
  - Until then, the builder brief template (`docs/agents/roles/briefs/builder.md`) carries the `rm node_modules` first line, so a new brief does not need the chief of staff to remember it.
  - `./wf land` runs `npm ci` in the main checkout when the landing diff touches `package-lock.json`, or says so before the check runs.

### 3. Memory capacity stalled reviews for up to 15 minutes, and one `--force` attempt after "without forcing it"

- 11:56:43: the chief of staff told the user that if dispatch refused for capacity it would start the next agent when a builder's pane closed, "without forcing it". 13:06:39: it ran `./wf dispatch spec-review sr05-spec ... --force`; the auto-mode classifier refused it (reason "Undermining Oversight"). It fell back to a retry loop at 13:06:45. At 13:06:50 it told the user "I shouldn't have tried".
- The refusals: 12:05:23 (both ticket 02 reviewers, haiku row), 12:07:48 (by 0.03 GiB: 2.97 GiB available, 3.0 needed), 12:44:14 (ticket 05 builder, 2.99 GiB), 13:06:31 (05's spec review and 07's recheck, 2.94 GiB). `./wf dispatch` prints the numbers but not who holds the memory; the chief of staff found it by hand (`free -m`, `herdr pane list`, `ps`) each time.
- Ticket 05's builder reached its done line at 12:54:23; its spec review ran at 13:08:56 and finished at 13:10:04, about 15 minutes of waiting. Ticket 02's reviews waited 2 minutes (12:05:23 to 12:07:44), and the user nudged twice ("start the 02 reviews when memory frees up" at 12:07:17, "check now" at 12:07:36). The memory was held by idle builder panes (`sr05`, `sr07` kept for fix rounds) and two dev servers.
- 13:08:27: the user answered the chief of staff's question with "close the port 3000 one"; 3.2 GiB was then available and the queue ran.
- Candidates:
  - `./wf dispatch` capacity refusal prints the top memory consumers and names the user's choices (first retro, candidate 5, came back).
  - `./wf dispatch --wait` retries on capacity only, exits on any other status, and prints the pane. The chief of staff wrote six hand-made retry loops this session (12:44:19, 12:44:36, 12:45:28, 12:55:08, 13:05:54, 13:06:45); one of them was wrong (item 8).
  - The chief of staff's card: after a done line, a builder pane waiting for fix rounds is a memory cost; say whether to close it (a fix round on `--resume` starts a fresh builder) or keep it.
  - Never `--force`: the card line exists in the second handoff ("Rules"); it belongs in `docs/agents/herdr.md` or the dispatch help, where a chief of staff looks before dispatching.

### 4. Ticket 01's builder ran its own reviews, and then both were run again

- 11:37:09 to 11:39:04: the chief of staff watched `sr01`, an Antigravity builder on the `standard` rung. At 11:39:04 its pane showed `claude -p --model sonnet` reviews it had started itself (the pane's log line reads 06:38:40 local, 11:38:40 UTC); the standards one had come back with no code violation and one stale `standards.md` reference.
- The builder card says a builder below `trusted` does not start its own reviews (`docs/agents/roles/builder.md`, Tools), but the same card's Output line asks for "the model each reviewer ran on", and the brief template line 8 (`docs/agents/roles/briefs/builder.md`) reads "Reviews: on <the Assignment's ... rows>". The brief for `sr01` (written in the first session) said "Reviews: on the Assignment's local standards-review and spec-review rows on claude/sonnet". The builder did what the brief said. The chief of staff read it as an ambiguous brief at 11:39:19 ("Its brief was ambiguous on this").
- 11:39:19: it let the builder finish rather than interrupt, then ran both reviews again in panes (11:43:22). The second pair was the same work again on the same plan, which reached its 5-hour limit at 13:14:39 (the transcript does not say how much of the limit the first pair used).
- Briefs after that say "do not start a reviewer yourself", and no builder did.
- Candidate: the builder brief template's Reviews line says who starts them, by rung (below `trusted`: "the chief of staff starts them after your done line; do not start a reviewer"). One source of truth with the card.

### 5. Watching: `herdr agent wait` woke the chief of staff while builders only waited on their own `./wf check`

- At least six wake-ups with the builder still working: 12:02:26 (ticket 02), 12:08:46 (03), 12:20:46 (04 and 06), 12:20:59 ("False alarm"), 12:39:53 and 12:41:03 (07). Each cost a turn and a pane read (60 to 120 lines).
- 12:40:57: the chief of staff found `herdr pane wait-output --regex '(DONE|NEEDS) builder' --source visible <pane>` and used it from 12:41:00 on, with no false wake-up after. Its limit is written in the second handoff: it does not wake on an approval card.
- This is the first retro's candidate 4 (item 4 there: a short wait is not an end), unchanged in `docs/agents/herdr.md`, which was not edited between the two sessions.
- Candidate: `docs/agents/herdr.md`, Watch: for a builder, wait on the done line, not on idle; look at the pane now and then for a card.

### 6. The first Earth texture's license claim was wrong, and only a review caught it

- 12:39 to 12:45: ticket 07's builder committed `public/textures/earth-blue-marble.jpg` with the README saying "Public domain (work of the U.S. federal government / NASA)". The ticket asks that the license be confirmed. The chief of staff looked at the builder's screenshots (12:45:04), ran `./wf check` (12:45:29, green, 42 tests) and a grep for CDN strings; it did not check the license.
- 12:55:17: the standards review (sonnet) fetched the file's Wikimedia Commons page, matched sha1 and size to the committed file, and found CC BY-SA 3.0 with attribution required and no attribution in the README. The spec review (12:56:56) and the recheck (13:08:59) agreed; the recheck found NASA's own page (same bytes) and a missing second credit sentence.
- Fix: texture re-sourced from NASA's page; at 13:09:19 the chief of staff had the branch squashed so the CC BY-SA file never reached `master` (`cookieninja799/neoApp@4f3245b`, one commit). The repo is public.
- Cost: one fix round and a second recheck (about 15 minutes), plus the squash. No wrong license reached `master`.
- Candidates:
  - A deterministic check: every file under `public/` that is not code has a README "Asset provenance" entry with a URL; a missing entry fails `./wf check`. This catches the absence, not the wrong claim.
  - `docs/agents/standards.md`, "Rules": an asset's license is read from the source's own page, and the README quotes it with the URL (judgement; the reviewer found this one).

### 7. Landing 01 refused by the auto-mode classifier

- 11:44:09: `./wf land scene-rebuild-01` was denied (reason "Destructive or Unwanted Actions") in a command that also ran `herdr pane close` and `git status`. The chief of staff stopped, told the user at 11:44:22, committed the two untracked review briefs (11:47:52) and waited for the user ("land it when the reviews pass", 11:47:39); the landing then ran at 11:47:59.
- The user-working-style page already says a landing may be followed by a push without a separate yes while nothing is deployed; the classifier does not read the wiki. After the user's "land each one when its reviews pass" (12:00:33), `./wf land` passed for 02, 03, 08, 06, 04, 07 and 05 without a refusal.
- Cost: about 3.5 minutes waiting for the user, one extra turn.
- Candidate: at session start, ask once for a standing yes to `./wf land` after reviews pass, or the user adds a Bash permission rule for `./wf land *` (the classifier's message offers it; it is the user's settings).

### 8. A retry loop read "a branch named ... already exists" as success

- 12:44:19: the chief of staff started a loop: `./wf dispatch builder sr05 ... --worktree scene-rebuild-05 --lane B`, retry once a minute until the output no longer says `"status": "capacity"`. The first dispatch refused for capacity after it had created the worktree and branch; the second failed with `git worktree add failed ... a branch named 'scene-rebuild-05' already exists`, which is not `capacity`, so the loop took it as success and exited.
- 12:44:24: the chief of staff told the user "Ticket 05 is queued and will start by itself". 12:44:27: it read the loop's output and corrected it; 12:44:36 it removed the leftover worktree and branch and restarted a loop that cleans up after each refusal; the builder started at 12:44:46. Cost: about 20 seconds and one wrong sentence to the user. The first retro's item 3 did not cover this; `agy-sandbox-and-worktrees` records the leftover worktree.
- Candidates: `./wf dispatch` rolls back the worktree and branch it made when it refuses for capacity; and the `--wait` option of item 3.

### 9. The `.env.local` edit renamed the old line instead of copying it

- 12:02:05: the chief of staff opened `.env.local` in nvim in a pane for the user and said: add `NASA_API_KEY=` with the same key, keep the old line (`yyp` then delete the prefix on the copy). It did not read the pane, to keep the key off screen (12:00:51 it had listed variable names only).
- 12:05:20: the user asked "how i save file"; 12:06:34: "good now". 12:06:37: the names showed `NASA_API_KEY` only: the old `NEXT_PUBLIC_NASA_API_KEY` line was renamed, not copied (the key check printed lengths and "values match", never values). 12:06:51: the chief of staff restored the old line as a copy with `awk`, using a scratchpad copy it deleted in the same command, and told the user at 12:07:00 ("Why I edited it without asking: ... reverses by deleting one line"). Ticket 03's builder, which read the old name, could have failed for the minute or two it was gone; the chief of staff said it would check 03's report, and the transcript shows no failure.
- Cost: about 30 seconds, one write to a file the user owns without asking.
- Candidate: the chief of staff gives the user one shell line to run with `!`, not a manual edit: a command that appends a copy under the new name without printing the value. Or `./wf` gains a `env:copy OLD NEW` that never prints.

### 10. The first standards review of 01 started on the haiku row and restarted on sonnet

- 11:43:01: the standards review was dispatched with no `--model`, so the default row ran: haiku (pane `w7:p9`). 11:43:05 the chief of staff read the Assignment rows (haiku for "a simple review", sonnet for "a more complicated review, or a one-way door"); 11:43:10 closed the pane; 11:43:22 started it on sonnet. It said so at 11:43:32 ("A slip of mine").
- Cost: 21 seconds. The call was then made per ticket: sonnet for 01, 03, 04, 05, 07; haiku for 02, 06 and 08's standards review (second handoff, "Judgment calls").
- Candidate: the review brief template names the row and why, so the choice is made once at the brief. Low priority.

### 11. A small misjudgement: reviewers in the main checkout to avoid a trust prompt

- 11:43:32: the chief of staff said it ran reviewers in the main checkout "to avoid a trust prompt for the user". That held for the Claude reviewers. For `agy-git-allow` it dispatched a Gemini reviewer (`gemini-4-hydrogen-medium`) with `--cwd` the main checkout at 11:50:00 and Antigravity asked "Yes, I trust this folder" there; dispatch answers the trust dialog only for a worktree it made. The user answered at 11:51:56 ("i accept the thingy on th agy pane"), which is the first staffing item below.
- Cost: about 2 minutes and one user call.

## What went well, worth repeating

- **Cross-provider review of the dispatch change caught a real hole.** A Gemini reviewer found at 11:53:26 that the `.git` allow rules were built from an unchecked `gitdir:` path; the fix round and a gap the subagent named itself landed as `cookieninja799/neoApp@8a18550` and `@bc7d126`, and no File access card appeared on the seven builders after (02, 03, 08, 04, 06, 07, 05; see [agy-sandbox-and-worktrees](agy-sandbox-and-worktrees.md)).
- **The chief of staff read each ticket's diff and ran `./wf check` itself before landing,** with a search for the NASA key's value in the diff and, for ticket 04, in `.next/static` and `.next/server` (counts 0, 12:24:42 and 12:29:59), printing only counts. 04 was the one one-way door; it stopped at the done line and landed on the user's yes (12:26:38).
- **Reviews found real defects on every ticket they ran on:** the unchecked gitdir (the fix above), 03's close-approach epoch (fix `0f63b6a`), 08's "Potentially hazardous" wording (`b2b2186`), 04's missing `server-only` guard (`010ca32`), 06's thin tests (`3d96408`), 07's invented values, 8% enlargement, and license. Sending 03 and 06 back for fix rounds with no blocking finding cost a round each and the diffs were then read, not re-reviewed.
- **Three Antigravity builders ran at once** (02, 03, 08, from 11:59), which the first session had not managed on 7.6 GiB.
- **Squash before landing a file that should not be in public history** (item 6).
- **One question at a time with a recommendation,** and the user's short answers written into the standards and the wiki the same minute ("american plz" at 12:13:19, in `a203cbd` at 07:13 local).

## Interventions

Definitions are `docs/agents/workflow.md` ("Intervention", "Finish line"). The first session's staffing calls included a capacity refusal (10:31) and a File access card (10:32); the same kinds returned here (a trust card, a capacity choice), so they are staffing.

| Bucket | Time | The user's words | Reading |
|---|---|---|---|
| Staffing | 11:47:39 | "land it when the reviews pass" | Answers the classifier refusal of `./wf land` (11:44:09) and the chief of staff's question about landing the wider `.git` rule. Two calls in one line: the refusal (staffing) and the permission change (reserved, below). Counted once as staffing. |
| Staffing | 11:51:56 | "i accept the thingy on th agy pane" | Antigravity's trust card for the main checkout, pane `w7:pC`. Same kind as 10:32 in the first session. |
| Staffing | 13:08:27 | "close the port 3000 one" | What gives way under the capacity check; the answer to 13:06:50. Same kind as the first session's 10:31. |
| Guidance, or Product | 12:13:19 | "american plz" | The user chose American spelling for product text; written in `docs/agents/standards.md` ("Rules", `cookieninja799/neoApp@a203cbd`) at once. The chief of staff counts it as guidance. I read it as Product (what the text says), unsure: either way it moves no count. |
| Product | 12:17:10 | "can we bring up a dev server i can look at?" | Wants to see the app. |
| Product | 12:28:04 | "bring the dev server back in a new herdr tab i stopped it" | The user had stopped the server the chief of staff started at 12:19:57 (why is not in the transcript). |
| Product | 12:30:12 | "the second dev would be cool" | A second dev server for ticket 07's branch (`:3007`). |
| Reserved | 11:38:22 | "yes to 1 and 3, leave 2 logged" | Item 1 (the Antigravity allow rule, a permission change) is reserved. |
| Reserved | 12:26:38 | "yes land 04 and start 07" | The one-way door's yes (`docs/agents/merge-danger.md`). The "start 07" half is an ordering the plan already held. |

Counts: **staffing 3, guidance 1, product 3, reserved 2.** The chief of staff's own tally in the handoff is staffing 2 / guidance 1 / product 2 / reserved 2: it files 11:47:39 under reserved, omits "close the old one that was still up" below, and counts the dev-server requests as two. Where they differ, this page's count is the one made from the transcript.

Not counted, where I am unsure:

- **12:18:32 "close the old one that was still up"** (the hung `next dev` from an earlier session, which the chief of staff had left alone as "not mine" at 11:50:17). A process of an earlier session that the chief of staff could not judge whether to stop: staffing (a 4th) if one reads "asked anyway", Product if one reads it as the user's preview. Left out.
- **11:38:22, item 3 (delete the old `workflow-setup` branch).** The handoff called it safe; the chief of staff asked the user rather than check. Staffing under "a question the chief of staff could have answered" (a 5th) or nothing; it checked the branch against `master` itself before deleting (11:38:29). Left out. Item 2 ("leave 2 logged", the `./wf land` refusals) agrees with the finish-line rule against tooling in a product session: not a new kind of call.
- **Ten standing orders** that restate what the chief of staff's own plan held, none clearing a block it had named: 11:56:19 "start ticket 02 once the fix lands", 11:56:40 "start 03 and 08 after 02 if capacity allows", 11:58:11 "land the fix once the recheck passes", 12:00:33 "land each one when its reviews pass", 12:00:48 "start 04 and 06 once 03 lands", 12:07:17 "start the 02 reviews when memory frees up", 12:07:36 "check now", 12:14:14 "land 03 when its fix round passes", 12:14:22 "land 08 when its recheck passes", 12:43:56 "start 05 when capacity allows". If "steps in anyway" makes each staffing, the count is 13, not 3; I did not count them. 12:00:33 is the one that matters (item 7).
- **Not interventions:** 12:03:26 a screenshot of the file manager with no text (the user looking for the hidden `.env.local`); 12:05:20 "how i save file"; 12:06:34 "good now" (the file action the chief of staff asked for); 13:16:42 "try now" after the usage limit; 13:19:50 "what context window here?" (the question that produced the size read); 13:20:48 "no you got them all" (the answer to the chief of staff's own tally).
- The session's streak effect is the same on any reading: at least one staffing call, so it is not clean. Only the regression sum moves.

## What came back from the first retro

- **Came back:** candidate 2, the smart zone passed unseen and no hook line in the transcript (item 1 here); candidate 4, `herdr agent wait` returning early (item 5); candidate 5, capacity refusals (item 3); candidate 3's landing friction in a new form (items 2 and 7); the first handoff's wrong transcript file (item 1).
- **Fixed:** candidate 6, the Antigravity `.git` File access card, by `./wf dispatch` allow rules (`cookieninja799/neoApp@0c67542`, `@8a18550`, `@bc7d126`). `./wf preflight` in a worktree still fails on `fetch origin` only (`agy-sandbox-and-worktrees`).
- **Did not come back:** candidate 1 (the Grok build and sign-in; Grok rows were out of usage), candidate 7 (the chief of staff's pane was already labeled `chief-of-staff (claude-fable-5-2, trusted)` in the 12:07:20 pane list), candidate 8's `sudo` and `!`.
- No candidate of the first retro was built between the two sessions apart from the `.git` rules: the commits touching `.agents/`, `wf` and `docs/agents/` roles and `herdr.md` between 06:48 and 08:21 local are the three dispatch commits above and two ticket commits that edited `docs/agents/environments.md` and `.agents/workflow/config.json` as their ticket asked.

## Contradictions with the handoff and the wiki

- The handoff counts staffing 2 (see Interventions) and says the retro's count is the one to trust.
- The handoff says ticket 01's builder ran headless reviews "against its card". The brief for `sr01`, written in the first session, named the sonnet rows and so asked for them (item 4). The wiki page `agy-sandbox-and-worktrees` says the brief said only "Reviews: on the Assignment's ... rows"; the file says "... rows on claude/sonnet".
- The handoff and the wiki say the `node_modules` emptying was caused by a builder's `npm ci` through the symlink. The directory's modified time (12:17 UTC) and the briefs support it; the transcript has no builder command. It is the best reading, not a finding.
- The handoff gives times in local time ("about 06:50", "about 08:05"): 11:51:56 and 13:08:27 UTC here.

## Candidates, in order

1. `./wf context` that finds the newest transcript itself, run after each landing (item 1; second session in a row).
2. `./wf worktree:deps` makes a real install, plus `./wf land` handling a changed lockfile; the `rm node_modules` line in the builder brief template until then (item 2).
3. `./wf dispatch`: top memory consumers on a capacity refusal, a `--wait` that retries on capacity only, rollback of the worktree it made; the never-`--force` line where a chief of staff looks (items 3, 8).
4. The builder brief template names who starts reviews, by rung (item 4).
5. `herdr.md`, Watch: wait on the done line for a builder, not on idle (item 5).
6. A provenance check for non-code files under `public/`, and a standards rule that a license is read from the source's page (item 6).
7. A standing yes to `./wf land` asked once at session start, or the user's permission rule (item 7).
8. A user-run one-liner for `.env.local` copies instead of a manual edit (item 9).
9. Review row named in the review brief (item 10).
