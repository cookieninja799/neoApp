# Runs: workflow-tooling

One dated `## ` entry per run that builds or waits, newest last, each with a `Models:` line ([models.md](../../agents/models.md)).

## 2026-12-06: ticket 01, landed

Ticket 01 (dispatch names Claude Code's trust dialog and cleans up its worktree) landed on `master` at `c496ad7` (the builder's `2414699` and docs fix `84ad847`, rebased by `./wf land` as `ace8162` and `c496ad7`) and was pushed. Chief-of-staff session on omarchy; built, checked and landed on the main PC (`desktop-2o35kmv`).

Models: coordinator claude-fable-5-2 (landing run), builder claude sonnet (Herdr pane `wt01`, main PC), standards review and spec review agy gemini-4-hydrogen-medium (another provider). One docs-only fix round (`84ad847`), not re-reviewed.

**Summary.** `TRUST_DIALOG_PATTERN` in `.agents/workflow/dispatch-core.ts` matches Claude Code's dialog as well as agy's and Grok's. A `claude` row that meets the dialog, at start (including the `agent_not_ready` failure) or after the prompt, ends with a named status and the pane tail instead of an exit 1 with no output, and dispatch sends it no key: accepting trusts the whole repository, which is the user's call. When the worktree was made this run, dispatch closes the pane and removes the worktree and branch, so a retry of the same `--worktree` does not fail on "branch already exists"; with `--cwd` or `--resume` nothing is removed and the pane stays open. `docs/agents/herdr.md` says which harnesses get the trust answer; `docs/agents/environments.md` has the one-time trust step for a new machine, the main PC's trap bullet cut to what is specific to it, and the note to keep stderr when dispatching over ssh. The `--help` text names the Claude behaviour. Removed: the stale "cursor: a" help text. The kit copy under `.agents/skills/workflow-setup/kit/workflow/` was not changed (ticket Comments).

**Evidence.** New tests in `.agents/workflow/tests/dispatch.test.ts` (seven, five failed before the change) pass; the dispatch suite is 145 tests. `./wf check` green before review and again in `./wf land` on the rebased branch: `Check OK: plans, agents, typecheck, lint, test, build`, 10 files and 84 app tests at landing. `master` moved once under the branch (`a52783d`, wiki and a brief), in no file the ticket touches. Live-tested on the main PC against a real Claude Code trust dialog. Both reviews clean after one docs fix. Not shown: the dialog on a machine other than the main PC.

**Merge danger.** Not a one-way door: `git revert` undoes it. Blast radius: dispatch tooling and docs only.

Left open: `./wf land` leaves the branch, its worktree and `origin/workflow-tooling-01` in place; the worktree, the local branch and the builder's pane were removed by hand, the remote branch was left.

## 2026-12-06: tickets 02, 03 and 04, landed

Tickets 02, 03 and 04 landed on `master` one at a time from the main PC (`desktop-2o35kmv`) with `./wf land`, each pushed by it: 02 at `a3a03ed`, 04 at `920dccd`, 03 at `abe5533` and `1f27bf5` (the builders' commits and one fix commit each for 02 and 03, rebased). Coordinator run by a subagent of the chief-of-staff session on omarchy; builders and reviews in labeled Herdr panes of workspace `wK`.

Models: coordinator claude-sonnet-5-5; builders agy `gemini-4-neon-medium` (02 and 04, panes `wt02`, `wt04`) and claude `sonnet` (03, pane `wt03`), all set by `./wf dispatch`. Reviews on the other provider, each in its own pane started by `./wf dispatch ... --model`: 02 and 04, standards and spec, claude `sonnet` (`--model sonnet`); 03, standards and spec, agy `gemini-4-hydrogen-medium` (`--model gemini-4-hydrogen-medium`). One fix round each for 02 (docs, review nits, not re-reviewed: docs only) and 03 (docs, one finding, not re-reviewed); none for 04.

**Summary.**
- 02: `docs/agents/roles/chief-of-staff.md` now says a step is called the user's only after stating what was checked and when (a carried-over handoff step is re-checked, not copied); that the user talks to the chief of staff only, so a handed step counts as a staffing intervention; and that no agent writes Claude Code's trust or settings files, even on the user's yes (give one short `!` script path, dry-run first).
- 03: a `PreToolUse` hook on `Agent` (`.agents/workflow/subagent-model-hook.mjs`, pure decision in `subagent-model.ts`, entry in `.claude/settings.json` added by the user's approval) refuses an Agent call with no `model` and names the fix; a call with a model and a fork pass; unreadable input passes. One card line.
- 04: `.claude/worktrees/` is git-ignored, so a leftover worktree-isolated subagent folder no longer counts as untracked for `./wf push` or `./wf preflight`; the card says to remove such a folder once its commit is cherry-picked. The harness's duplicate skill list is not fixed by the ignore, only by removing the folder (ticket Comments).

**Evidence.** `./wf check` green in each worktree before review and again in `./wf land` on each rebased branch (plans, agents, typecheck, lint, test 90, build). 04: two new tests in `.agents/workflow/tests/push-tree.test.ts`, seen failing before the `.gitignore` line (builder) and run for real by the spec reviewer in a scratch clone: with a `git worktree` under `.claude/worktrees/`, `./wf preflight` and `./wf push --dry-run` report a clean tree, and with master's `.gitignore` preflight warns `untracked: 1: .claude/worktrees/`. 03: tests (8, `node --test`) seen failing first; the reviewer ran the hook by hand (no model denied; model, fork and garbage input pass); the coordinator ran a real `claude -p` in the 03 worktree: an Agent call with no model was refused with the hook's message, one with `model: haiku` ran. A fork call was not run live (unit test only). Not shown: `./wf push` past the tree check with a real leftover worktree on omarchy (see Left open). The new 03 test file is not run by `./wf check`: its vitest config includes only `src/**`, as for the other `.agents/workflow/tests` files.

Reviews: 02 both pass, two nits fixed (unspaced em dashes, scope wording, circular reason). 04 both pass with nits left unfixed (duplicated setup in the two new tests, `REPO_GITIGNORE` placement, a bare `# claude code` comment). 03 spec: one non-blocking finding, the card line named "the coordinator that drives panes on the main PC", a role no card defines; cut in the fix commit. 03 standards passes (`readStdin` is duplicated across three hooks).

**Merge danger.** None is a one-way door: `git revert` undoes each. Blast radius: 02 and 04, agent docs and `./wf push`/`preflight` tree check; 03, every `Agent` call in this repo's Claude Code sessions from the next session on (the hook fails open on its own errors).

Left open: `./wf push` on omarchy was refused for another reason while this was written (a plan-check finding from the connected-system run report: a review on the builder's model). The leftover `.claude/worktrees/agent-a8da6e5eb5b109645` on omarchy was already gone (an empty `.claude/worktrees/` is left), so the fix was not exercised against it here.

## 2026-12-06: tickets 05 to 15 left for a tooling session

No ticket was built in this entry. The user accepted leaving workflow-tooling 05 to 15 for a session they name as a tooling session; they are not built in the eighth chief-of-staff session. Models: none ran.

## 2026-12-07: workflow-tooling 18, landed

Ticket 18 (`./wf balance`, and a dispatch safeguard that refuses a start which would pile more load on the heaviest provider) landed on `master` at about 20:06 EST as `e4d4944`, `5729160` and `36b9a5d`. Landed by the fifteenth chief-of-staff session; the builder ran on omarchy. The pane was closed and the worktree and branch removed after landing.

Models: builder agy `gemini-4-neon-medium` (rung `standard`), two fix rounds. Reviews: two headless reviews before the first commit (model not recorded); spec review of `9a369d9` by claude `haiku` in a pane, 3 findings (`docs/agents/handoffs/briefs-2026-12-07/review-wt18-fix-findings.md`); spec review of fix round 2 by claude `haiku` in a pane, no findings.

**Summary.** `.agents/workflow/balance-core.ts` is a pure module: each running agent pane in this repo's workspace counts as its model's weight (`loadWeights` in `assignment.json`), grouped by provider. `./wf balance [--json]` prints the load and share per provider and the heaviest one, and reads only. `./wf dispatch` computes the balance before it makes a worktree or a pane and refuses with status `balance` when the row's provider is the heaviest and over `balance.maxShare` (0.6), with at least `balance.minAgents` (3) agents running and a lighter provider the role may use. `--balance-ok "<reason>"` starts anyway and records the reason; `--force` does not bypass it. When `herdr pane list` fails, dispatch warns and starts. `models.md` carries the rule; `context-size.test.ts` was updated for the Agent hook from ticket 03.

**Evidence.** `./wf check` and `./wf selftest` passed. Not done: `./wf baseline` was not used to see the new test fail on `master`; the builder reported the red run itself.

**Merge danger.** Not a one-way door: `git revert` undoes it. Blast radius: dispatch can now refuse a start with status `balance`, and the command is new; no product code.

Left open: the baseline check above. Known gaps stay as the ticket lists them: headless reviewers and subagents are not counted, panes on the other machine are not counted, and the count is by model weight, not tokens.

## 2026-12-08: workflow-tooling 19, landed

Ticket 19 (a `pausedUntil` date on an Assignment row, a same-provider review while every other provider's review rows are paused or out of usage, `--dry-run` for dispatch, `pausedUntil: "2026-12-13"` on the Gemini rows, a Sonnet researcher row at `trial`) landed on `master` at about 11:26 EST as `721a0b7`, built as `57105d7` on `workflow-tooling-19`. Landed by the twenty-second chief-of-staff session with `./wf land workflow-tooling-19` on the main PC; `./wf check` green at landing (602 tests, build). The first `./wf land` was refused for an empty `node_modules` in the main clone; `npm ci` fixed it. Not a one-way door.

Models: builder claude `opus` (Herdr pane `wt19`, main PC; the Assignment's `opus` builder row, picked by name during the Gemini pause). Review: one claude `sonnet` subagent started by hand by the chief of staff on the user's yes, both axes, verdict PASS with zero blocking findings (no review row could review an Opus build until this ticket landed). Not run: a real dispatch of an agent (the review used `--dry-run` only). `./wf selftest` is red on the main PC on `master` itself; filed as workflow-tooling 20.
