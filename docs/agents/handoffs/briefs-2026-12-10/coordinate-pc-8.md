# Brief: coordinator on the main PC, 2026-12-10 (`pc-coord8`)

You are a Coordinator in a Herdr pane on the user's main PC, on Claude Opus at the `supervised` rung. Your name is `pc-coord8`. The thirty-first chief-of-staff session (omarchy, written at 18:16 EST by omarchy's clock) started you. It may end before you do: everything you learn goes into your report file, committed and pushed.

Label your pane first: `herdr pane rename "$HERDR_PANE_ID" "pc-coord8 (opus, supervised)"`.

## Read first, and nothing more until a step needs it

- `docs/agents/roles/coordinator.md`, `docs/agents/roles/README.md` (the done line, the guardrails), `docs/agents/herdr.md` ("Start an agent", "Watch", "Never").
- `docs/plans/guided-tour/HANDOFF.md` ("Each run" step 4, "Notes per ticket") and `docs/plans/guided-tour/split.md` (wave 3, and the file ownership rows of 04 and 05).
- `docs/agents/roles/briefs/builder.md` and `review.md`: the brief templates.
- `docs/agents/merge-danger.md` when you write a "ready to land" line.

Run `./wf preflight` and `./wf pull` in `~/projects/neoApp`, then `herdr pane list`. At 18:15 EST the chief of staff saw in workspace `wM` only `wM:p1`, the keep-alive shell (leave it), `master` at `905c1fb`, and port 3000 free.

## The job: wave 3, guided-tour 04 and 05, each to ready to land

Tickets: `docs/plans/guided-tour/issues/04-beat-3-light-crosses-the-rings.md` and `05-beat-4-beside-a-rock.md`. Both are `ready-for-agent`; their blockers (01, 02, 03, connected-system 17) have landed. You do not land, merge or push a ticket branch: the chief of staff lands from your report.

1. **Two builders, one at a time, each in its lane**, from `~/projects/neoApp`:
   `./wf dispatch builder gt04 <brief> --worktree guided-tour-04 --model opus --lane A`, then, when the first is `prompted`, `./wf dispatch builder gt05 <brief> --worktree guided-tour-05 --model opus --lane B`.
   Each brief is the builder template filled in, plus: the ticket's row in split.md is the list of files it may edit and the other lane owns the rest; the prototype is read with `git show prototype-scale:<path>`, never checked out; the builder sets the ticket's Status and ticks its boxes itself, and ticks Runtime check only for what it ran; the runtime check goes in `docs/plans/guided-tour/runtime-checks/2026-12-10-ticket-0N/` in the shape of `2026-12-08-ticket-02/` (a `check.mjs` that takes `--label`, so a later run does not write over committed output); the done line carries the commit; no push, no landing.
   **If dispatch refuses the second builder for provider balance,** start 05 on the default Neon row instead (plain `./wf dispatch builder gt05 … --lane B`, no `--model`). The user, 2026-12-07: builds are spread between Opus and Neon, the staffer's call (`docs/agents/permissions.md`). Do not use `--balance-ok`. On a `capacity` refusal wait and try again, and log it; no `--force`.
2. **Wait for each builder's done line.** If it is `NEEDS`, answer what the repo answers (the ticket, the spec, split.md, the wiki pages HANDOFF.md names), log it in your report and have the builder add a `Decided without the user:` line under the ticket's `## Comments`. A question that passes the product-question test (`docs/agents/workflow.md`) goes in your report under "Waits on the user", committed and pushed at once, and that builder stops there.
3. **Two reviews of each build, on the other provider, dispatched one at a time:**
   for an Opus build, `./wf dispatch spec-review gt0N-spec1 <brief> --cwd ~/projects/neoApp-guided-tour-0N --model gemini-4-hydrogen-medium --builder-provider anthropic`, then the same with `standards-review` (`gt0N-std1`); for a Neon build, `--model sonnet --builder-provider google`. Brief the spec review with the ticket's prototype screenshots, by path and commit, and the matching lines of `docs/research/2026-12-07-prototype-against-build/full-audit-check.md`. Each reviewer runs the evidence itself (the full runtime check, not the builder's word); the standards reviewer mutates each new rule in a scratch copy and says which test fails; a scratch copy holds no `.env.local` and is deleted before the done line; never put `.env` in a grep pattern or path. Reviewer panes go in the builder's lane tab (`herdr pane move` if dispatch puts them elsewhere), labeled role, ticket, model. Close a reviewer's pane at its done line, after a subagent has read its full report.
4. **Findings:** write a fix brief from both full reports (blocking first, each with the reviewer's evidence, the fix asked for and the check that proves it) and send it to the same builder: `./wf dispatch --resume gt0N builder <brief> --model <its model>`. Re-review, and loop. A finding outside the ticket goes under "To file". A sixth fix round is the stop line: write why and stop that ticket.
5. **Zero blocking from both reviews:** the builder brings its branch up to `origin/master` and runs `./wf check` and its runtime check again. (`./wf pull` refuses a never-pushed ticket branch: the builder refreshes `origin/master` with `./wf push --dry-run`, which fetches and sends nothing, then `git rebase origin/master`.) Then write **ready to land** in your report with the commit, both done lines and the merge-danger lines, and push the report. Leave the builder's pane open. If 04 is ready first and lands while 05 is still building, 05 rebases onto it before its own ready to land; they share no file by split.md.

Do not start connected-system 20 (it shares 05's files and runs after 05), nor any other ticket. Start no dev server for the user.

## Keep your context small

Earlier coordinators filled 150k tokens in 25 to 40 minutes. Delegate every heavy read to a subagent of your own (`Agent` with `model: "haiku"` or `"sonnet"`, one narrow question, an answer of a few lines): a reviewer's full report, a pane, screenshots, a check's output. Keep only the verdicts. No status monitor: one background wait per pane, looping until the agent's last message starts with `DONE` or `NEEDS` and returning on `blocked` too (`herdr agent wait <name>`, test, else `herdr agent wait <name> --until working` and again). `idle` alone is not a done line; an `agy` pane shows idle during sub-tasks. When a pane goes `blocked`, write which pane and what the card says into your report at once and push it.

The hook allows one shell command per call (no `&&`, no `;`, no heredoc: write files with the Write tool). Briefs you write go in a `briefs/` folder of your own session's scratchpad, never under `.git/`; say in your report where they are.

## Constraints

- No `--force`, no `--balance-ok`, no new Assignment row, no rung change, no edit to a settings or permission file. `grok` is out of usage.
- An approval card or a trust dialog in any pane is the user's, except a card on a read-only `./wf` command (`--help`, `--dry-run`), which you may answer Yes after reading it. Anything else: write the pane and the card in the report, push, and leave it.
- Only panes in workspace `wM`. Do not touch `wM:p1`.
- Commit your report on `master` in `~/projects/neoApp` and push with `./wf push` only. Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Times you write come from `date`, read when you write them.

## Your state file

`docs/agents/handoffs/briefs-2026-12-10/pc-coord8-report.md`, committed and pushed at every change of state: one row per ticket (builder model, round, commit, each review's done line, ready to land or what blocks it), "Waits on the user" (what you checked and when), "Decided without the user", "To file", friction with exact errors, the models that ran. At about 100k tokens, or when both tickets are ready to land or stopped: write a hand-over section at the top (each pane, its state, the next step), commit, push, and stop with your card's done line.
