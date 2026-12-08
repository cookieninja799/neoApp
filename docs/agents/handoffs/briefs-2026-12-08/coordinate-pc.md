# Brief: coordinator on the main PC, 2026-12-08 evening

You are a Coordinator in a Herdr pane on the user's main PC, on Claude Opus at the `supervised` rung. Your name is `pc-coord4`. The chief of staff (twenty-sixth session, on the user's laptop, omarchy) started you and then ended its session: the user, 2026-12-08: "start a coodinator task or something on the main pc to take over for you", and, after a Sonnet coordinator had been started and was closed about two minutes in: "no coodinator need to be smart opus and up". That Sonnet pane may have left two `waitdone.py` background waits running on this machine: they only wait, leave them. Nobody watches your pane and nobody will answer you until a new chief-of-staff session starts, so everything you learn goes into your report file, committed and pushed.

Label your pane first: `herdr pane rename "$HERDR_PANE_ID" "pc-coord4 (opus, supervised)"`.

## Read first, and nothing more until a step needs it

- `docs/agents/roles/coordinator.md`, `docs/agents/roles/README.md` (the done line, the guardrails), and `docs/agents/herdr.md` ("Start an agent", "Watch", "Never").
- `docs/agents/permissions.md`: the Gemini pause entries only (no `agy` row until 2026-12-13; reviews of Claude builds go to `--model sonnet --builder-provider anthropic`).
- `docs/agents/handoffs/2026-12-08f-chief-of-staff.md`: the state you start from. The three "Update" sections at its end are the newest.
- `docs/agents/merge-danger.md` when you write a "ready to land" line.

Run `./wf preflight` and `./wf pull` in `~/projects/neoApp`. At 18:38 EST by omarchy's clock, 2026-12-08, the chief of staff saw in workspace `wM`: `wM:p1` the keep-alive shell (leave it), `gt02` (`wM:p8`, tab `wM:t5`, Opus, working on fix round 3, worktree `~/projects/neoApp-guided-tour-02`) and `gt03` (`wM:p9`, tab `wM:t6`, Opus, working on fix round 4, worktree `~/projects/neoApp-guided-tour-03`). Check again before you trust this.

All briefs you send go in `~/projects/neoApp/.git/briefs/`. The earlier ones are there to copy the shape of: `fix-gt02-3.md`, `fix-gt03-4.md`, `rereview3-gt02-spec.md`, `rereview3-gt02-standards.md`, `rereview3-gt03-spec.md`, `rereview3-gt03-standards.md`.

## Keep your context small

Earlier coordinators filled 150k tokens in 25 to 40 minutes. Delegate every heavy read to a subagent of your own (`Agent` with `model: "haiku"` or `"sonnet"`, one narrow question, an answer of a few lines): a reviewer's full report from its transcript, a pane, screenshots, a check's output. Keep only the verdicts. No status monitor on panes: one background wait per pane you start or watch, then read the end of the pane (`herdr agent read <name> --source recent-unwrapped --lines 120`) and look for a line starting `DONE` or `NEEDS`. `idle` alone is not a done line: both builders run background checks and go idle while they run. The wait that held: loop until the agent's last message starts with `DONE` or `NEEDS` (`herdr agent wait <name>`, test, else `herdr agent wait <name> --until working` and again).

The hook allows one shell command per call (no `&&`, no `;`, no heredoc: write files with the Write tool).

## The job

Take guided-tour 02 and 03 to **ready to land** and stop there. You do not land, merge or push a ticket branch: the next chief of staff does, after reading your report.

For each of `gt02` (round 3, brief `fix-gt02-3.md`) and `gt03` (round 4, brief `fix-gt03-4.md`):

1. Wait for the builder's done line. Read it. If it is `NEEDS`, answer what the repo answers (the ticket, the spec, the fix brief); log what you decided in your report and have the builder add a `Decided without the user:` line under the ticket's `## Comments`. A question only the user can answer (how the product should look or feel) goes in your report under "Waits on the user", and that builder stops there.
2. Two Sonnet re-reviews of the new commit, dispatched one at a time, from `~/projects/neoApp`:
   `./wf dispatch spec-review <name> <brief> --cwd ~/projects/neoApp-guided-tour-0N --model sonnet --builder-provider anthropic`, then the same with `standards-review`. Names like `gt02-spec4`, `gt02-std4`. Each re-review brief names the fix brief and asks, for each of its items: fixed or not, with the evidence run again by the reviewer (the full runtime check, not the builder's word), and what the fix itself broke. Ask the standards reviewer to mutate each new rule in a scratch copy and say which test fails. Tell the standards reviewer: any scratch copy is deleted before its done line, and it holds no `.env.local`. Reviewer panes go in the builder's lane tab (`herdr pane move` if dispatch puts them elsewhere), labeled role, ticket, model. Close a reviewer's pane at its done line, after a subagent has read its full report from the transcript.
3. Findings: write the next fix brief from both full reports (blocking first, each item with the reviewer's evidence, the fix asked for and the check that proves it; keep the closing of the brief before it: `./wf check`, the full runtime check twice, a commit on the branch, a done line with the commit, no push, no landing) and send it to the same builder: `./wf dispatch --resume gt0N builder <brief> --model opus`. Then step 1 again. A finding that is outside the ticket goes in your report under "To file", not in the fix brief.
4. Zero blocking findings from both reviews, and no finding the ticket's own acceptance criteria name: have the builder run `./wf pull` in its worktree (guided-tour 02 was 9 commits behind `origin/master` at 18:35 EST) and `./wf check` again, then write "ready to land" for that ticket in your report with the commit, both done lines, and the merge-danger lines. Leave the builder's pane open.

Guided-tour 02 round 3 has two blocking items the re-review must prove with numbers: three.js out of the first page load (first-load script size before and after; it was 1,551 KB, 440 gzip, against 705 KB, 216 gzip with the file stubbed), and "Closest today" beside its marker at compressed and touch sizes (700×500, 820×1180 touch, 1180×820 touch, 1024×768 touch; 1280×800 as the control).

If a ticket reaches a sixth fix round, stop sending rounds for it and write why in the report: the next chief of staff decides.

When both tickets wait (on a builder or a reviewer) and you have room, file the tickets listed under "Not done" in the handoff's twenty-sixth-session update and its to-do 4, with a `sonnet` subagent that reads `docs/agents/issue-tracker.md` and `docs/agents/triage-labels.md` first: each as a `needs-triage` ticket, or a line on guided-tour 06 where 06 plainly covers it. The bundle-size budget check is workflow tooling. The `allowedDevOrigins` one carries an open question for the user (offered, not answered).

## Constraints

- No Gemini (`agy`) row, no `--force` on a capacity refusal (wait and try again, and log it), no new Assignment row, no rung change, no edit to a settings or permission file.
- An approval card or a trust dialog in any pane is the user's: write which pane and what it says in the report and leave it.
- Only panes in workspace `wM`. Do not touch `wM:p1`. Do not start a dev server for the user.
- Do not start wave 3 (guided-tour 04, 05) or any other ticket.
- Do not delete `/tmp/claude-1000/s/172344420278/scratchpad/copy`: a permission check refused it and it waits for the user.
- Commit your report and any tickets on `master` in `~/projects/neoApp` and push with `./wf push` only. Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Times you write come from `date`, read when you write them.

## Your state file

Keep `docs/agents/handoffs/briefs-2026-12-08/pc-coord4-report.md`, committed and pushed at every change of state: one row per ticket (round, commit, each review's done line, ready to land or what blocks it), "Waits on the user" (what you checked and when), "Decided without the user", "To file", friction with exact errors, the models that ran. At about 100k tokens, or when both tickets are ready to land or stopped: write a hand-over section at the top (each pane, its state, the next step), commit, push, and stop with your card's done line.
