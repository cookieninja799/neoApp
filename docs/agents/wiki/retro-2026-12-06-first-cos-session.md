# Retro: the first chief-of-staff session, 2026-12-06

What went wrong and what worked in the first chief-of-staff session in neoApp, omarchy, 2026-12-06 (09:29 to 11:32 UTC, Claude Fable 5.2). Read it when staffing a Grok row, landing, dispatching to Antigravity, or watching a pane. Every change below is a **candidate**: nothing here is decided, and none was pursued. Handoff: [2026-12-06-chief-of-staff](../handoffs/2026-12-06-chief-of-staff.md).

Source: this session's transcript, `917d1244-4f8b-46ce-8c3d-2a021e6e23a4.jsonl`, and the reports of the subagents it started. (`e46a63cd-…` is the earlier `workflow-setup` session, not this one.) Order is by what each item cost, highest first.

## What went wrong

### 1. The Grok sign-in claim, made twice, against a lesson already on file

- 09:37:54: after a read-only check, the chief of staff told the user that `grok` was not logged in, that nothing named a Cursor account for it, and recommended retargeting the four `grok` rows to `cursor-agent`.
- 09:41:07: it said `grok` and `agent` were "the same unified binary" (it had run `agent --version`, not plain `grok --version`).
- 09:43:22: after the user said a Cursor sign-in "doesn't work that way" (the user objected to the X sign-in), it read that as "your Cursor account can't get in" and wrote "I was wrong to expect the rename had merged the sign-ins".
- The user then said "look …/LiftingApp to look how we did it". At 09:45:34 the chief of staff found the other repo's retro of 2026-12-04: plain `grok` was the standalone xAI build 1.0.100 (xAI sign-in only) and `~/.local/bin/grok` was the unified Grok Build 2.0.9 (cursor.com sign-in). [carried-over-lessons](carried-over-lessons.md), "Grok Build" (2026-12-04), already records that a chief of staff made this same claim before comparing the two builds.
- The index of carried-over-lessons was read at 09:29. The page itself was not opened until 11:31, for a different topic. Nothing in the first Grok question's path pointed at its Grok section.
- Cost: about 9 minutes (09:37 to 09:46), one wrong recommendation to the user (retarget to a CLI "on its way out"), a user interrupt, and a wiki page rewritten with a superseded section ([grok-and-cursor-agent](grok-and-cursor-agent.md)). The PATH fix then took the user's `grok login` and a `sudo pacman -R grok-cli` (the standalone build was Omarchy's package, installed 2026-12-06 01:24).
- Candidates:
  - A `./wf preflight` line per harness on this machine that names the binary it resolves to and its version (`which -a grok`, `grok --version`), so two builds under one name show up before anyone reasons about accounts.
  - A line in `docs/agents/models.md`, next to the Grok row guidance: before saying an account does or does not reach a CLI, run `which -a <cli>` and `<cli> --version`, and `<cli> models`, for each build. Point at the carried-over section.
  - When the user's message is ambiguous ("doesn't work that way"), ask which way it reads before recording a finding.

### 2. Landing: `./wf land` and `./wf push` refused four times

- 09:56, first landing of `workflow-setup` (subagent report): `./wf` did not exist on `master` until the kit itself landed, so `./wf land` could not run. The subagent ran `git checkout master` and `git merge --ff-only workflow-setup` by hand. Not repeatable.
- Same landing: `./wf land` refused because `GLOSSARY.md` was untracked; the subagent stashed it with `git stash push -u` and restored it afterwards.
- Same landing: `./wf check` failed on the agents step because the setup session's handoff ended in a "Note, later on" paragraph after its done line. The subagent appended a done line (`493cfa5`).
- 10:08, push refused: "the working tree has uncommitted or untracked changes (docs/VISION.md)". The user's grilling session, in the same checkout, was editing `docs/VISION.md` (18 insertions, 5 deletions after the subagent's two commits `e1ab047`, `97b4092`). The user said at 10:10 "i just finished the grilling session it came from there its fine"; the VISION edit landed as `1f8d287`.
- 11:19, landing `scene-rebuild-amped`: `./wf land` refused because local `master` had two commits origin lacked (`f925562`, `288fdf6`). The subagent ran `./wf push` (1f8d287..f925562), then `./wf land` (`d8d7356`).
- Cost: one retry each, about 10 minutes together, and a push held for the user's word at 10:08.
- Candidates:
  - `./wf land`: when it refuses for local `master` ahead of origin, offer to run the push itself (the user's standing yes of 2026-12-06 covers it while nothing is deployed); and when it refuses for untracked files, list them and say which are not in the branch.
  - `docs/agents/workflow.md`: say that the first landing of a workflow-setup branch is a hand `git merge --ff-only`, because `./wf` is only on the branch; the `workflow-setup` skill's last step could say it too.
  - A chief of staff who starts a grilling session in the same checkout tells it to work in a worktree, or says `./wf push` waits while `docs/VISION.md` is dirty.
  - The `workflow-setup` skill: a handoff written there ends on its done line, with no note after it (this failed `./wf check` on 2026-12-06).

### 3. Dispatch refusals, Antigravity

- 10:30:05, capacity: `Insufficient capacity: projected available memory 0.63 GiB (2.13 GiB available - 1.50 GiB per agent)`. The chief of staff ran `ps` by hand and found Zen about 3 GiB, the leftover `next dev` about 0.5 GiB. The user closed Zen (10:31).
- 10:31, the dispatch started the pane but returned `status: banner`, exit 1: Antigravity's "Auto is now the default agent mode" banner had swallowed the brief ("dismissing Antigravity's promo banner" was logged, and the banner was still up). Recovery: `herdr agent send-keys spec-amp esc`, then `./wf dispatch --resume spec-amp builder <brief>`.
- 10:31:45: the agent stopped on a File access card for `/home/cookieninja/Projects/neoApp-scene-rebuild-amped/.git` after `./wf preflight` failed in the worktree ("missing git checkout context"). The user answered the card at 10:32. The same card is expected for `sr01`; `./wf preflight` still fails in a worktree.
- Cost: about 3 minutes of the user's time and four tool calls per refusal, and a standing trip wire for every Antigravity builder.
- Candidates:
  - `./wf dispatch` capacity refusal prints the top memory consumers and names the user's choices (close X, `--force`).
  - `./wf dispatch`: after dismissing the banner, check the pane tail again and resend the brief itself.
  - `./wf preflight` in a worktree (a `.git` file, not a directory) passes or says why not; or an Antigravity profile allow rule for the worktree's `.git` file. Staffing call for the user: the handoff lists it under "For you to look over".

### 4. `herdr agent wait` and `--source recent-unwrapped` misled

- 10:31:32, wait started on `spec-amp`; it returned at 10:31:45 while the agent sat on the File access card (blocked).
- 10:32:38, wait restarted right after the user's approval; it returned within seconds. The chief of staff read `--source recent-unwrapped` (10:32:41) and it still showed the approval card the user had already answered. `--source visible` (10:32:45) showed the agent working ("Reading file…"). A third wait (10:32:47) then ran to the end at 10:37:30.
- `docs/agents/herdr.md` tells the chief of staff to read `recent-unwrapped` when a wait returns; it says `idle` alone is not proof but not that `recent-unwrapped` can show a stale card. [carried-over-lessons](carried-over-lessons.md) records an earlier wait loop that deadlocked on `idle` (2026-12-02).
- Cost: a stale read taken for the truth until a second read, and three waits for one run.
- Candidates:
  - `herdr.md`, Watch: when a wait returns, read `--source visible` first and `recent-unwrapped` for the done line; after the user answers a card, a read of `recent-unwrapped` may still show it.
  - Treat a wait that returns in under a minute as a state change, not an end: check `herdr agent get` for `working` before reading the done line.

### 5. The chief of staff's own pane stayed unlabeled for 1 h 45 min

- The chief-of-staff card says: in a Herdr pane, label your own pane first (`herdr pane rename "$HERDR_PANE_ID" "<name> (<model>)"`). The session never did until the user asked at 11:13:58, "can we make sure our panes are labled"; it ran `herdr pane rename w7:p1 …` at 11:14.
- Cost: small, but it is a card step skipped, and it is the user's first view of what each pane is.
- Candidate: `./wf preflight` on a Herdr machine reports the current pane's label (empty or not), and the `/chief-of-staff` skill's first step lists the rename.

### 6. The smart zone passed unseen

- The transcript's last main-chain assistant message at 10:18:51 carried 150,612 input tokens (`input_tokens` + cache read + cache create, the sum `.agents/workflow/context-size.mjs` uses), the first over the 150k line. At 10:24:26 it was 166,412; at 11:31:37, 258,031. The user asked at 11:31:19 ("check to see if your context window is in the smart zone"). The handoff says about 168k; that figure matches 10:24, not the write time (see "Contradictions").
- The hook is registered in `.claude/settings.json` (UserPromptSubmit, `${CLAUDE_PROJECT_DIR}/.agents/workflow/context-size.mjs`). The transcript holds no output of it: its only hook attachments are the two for SessionStart, and none for UserPromptSubmit, across the 21 real user prompts after 10:18:51. Run by hand afterwards against this transcript, it printed `Context ~267k tokens: past the ~150k smart zone…`. So the script works; whether it ran in the session, or its line was not recorded, is not shown by the transcript. The chief of staff did not run it by hand either.
- The card says to read the size at each phase boundary. Boundaries passed without a read: the landing at 09:58, the spec at 10:24, the amped spec at 10:49, the tickets at 11:19.
- Cost: about 100k tokens of work past the line, and a handoff written on the user's prompt and not on the hook's.
- Candidates:
  - `./wf context` (or the preflight) that runs the script against the current transcript on demand; the card then says to run it at each boundary.
  - A one-time check that a UserPromptSubmit hook's output reaches the session in this Claude Code version (a test prompt on a lowered `smartZoneTokens`).
  - Make the line stronger when double the zone: "write the handoff now".

### 7. `sudo` through the `!` prefix

- 09:56:28: the user ran `! sudo pacman -R grok-cli`; it failed ("a terminal is required to read the password"). At 10:05 the user ran it in a terminal pane and it worked.
- Cost: one failed attempt. The cause is known and permanent: `!` has no terminal.
- Candidate: a quirk line in `docs/agents/environments.md` (omarchy, quirks): a command that needs `sudo` is given to the user to run in a terminal pane, never with `!`. The grok wiki page already says it; the place a chief of staff reads before telling the user a command is the quirks list.

## What went well, worth repeating

- **Resume the survey agent to write the spec.** The agent that surveyed the app (10:20) held the file references in its context; the chief of staff resumed it to write `docs/plans/scene-rebuild/spec.md` (`288fdf6`) instead of briefing a fresh one. The spec carried real file paths and no re-reading. Rule of thumb: when the next job is the survey's own output written up, resume it.
- **The Neon agent proposed, the user picked.** `spec-amp` (`gemini-4-neon-medium`, its own pane, branch and worktree) wrote thirteen additions in `amped.md` and a spec with its top five; the user chose eight (9 to 13 held). The Neon agent got room to be inventive and the user kept the call.
- **A cross-provider review before tickets.** A Claude subagent read the Gemini-revised spec against the vision and every dated decision before the 21 tickets were cut (`511cdbc`); contradictions came back as a list, and the fixes went in as `2f4bfc8`. The reviewer was a different provider from the author, as [models](../models.md) asks.
- **One question at a time, with a recommendation.** The user answered "yes", "yes to q1", "your recs are perfect" to a stream of single questions; the answers went into [scene-rebuild-decisions](scene-rebuild-decisions.md) dated and quoted as they came. Matches [user-working-style](user-working-style.md).

## Contradictions with the handoff

- The handoff says the session passed the smart zone at about 168k tokens. The transcript shows the line was crossed at 10:18:51 (150,612) and 258,031 at the last assistant message before the handoff (11:31:37); the hook, run by hand afterwards, said about 267k. 168k is a figure from about 10:25.
- The handoff says "I told you twice" about the Grok sign-in. The transcript shows two wrong statements about the sign-in (09:37:54, 09:43:22) and a third wrong claim, that `grok` and `agent` were one binary (09:41:07).

## Candidates, in order

1. Preflight line per harness: resolved binary and version (item 1).
2. `./wf context`, run at phase boundaries, plus a check that the hook's line reaches a session (item 6).
3. `./wf land` offers the push when master is ahead; lists untracked files (item 2).
4. `herdr.md`: read `visible` first; a short wait is not an end (item 4).
5. Dispatch: top memory consumers on a capacity refusal; re-check the banner (item 3).
6. Worktree preflight or an Antigravity allow rule for the `.git` file (item 3).
7. Preflight reports the pane label; the skill's first step names the rename (item 5).
8. Quirk line for `sudo` and `!`; first-landing note in `workflow.md` and the setup skill; handoff ends on its done line (items 7, 2).
