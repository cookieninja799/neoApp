# Runs: workflow-tooling

One dated `## ` entry per run that builds or waits, newest last, each with a `Models:` line ([models.md](../../agents/models.md)).

## 2026-12-06: ticket 01, landed

Ticket 01 (dispatch names Claude Code's trust dialog and cleans up its worktree) landed on `master` at `c496ad7` (the builder's `2414699` and docs fix `84ad847`, rebased by `./wf land` as `ace8162` and `c496ad7`) and was pushed. Chief-of-staff session on omarchy; built, checked and landed on the main PC (`desktop-2o35kmv`).

Models: coordinator claude-fable-5-2 (landing run), builder claude sonnet (Herdr pane `wt01`, main PC), standards review and spec review agy gemini-4-hydrogen-medium (another provider). One docs-only fix round (`84ad847`), not re-reviewed.

**Summary.** `TRUST_DIALOG_PATTERN` in `.agents/workflow/dispatch-core.ts` matches Claude Code's dialog as well as agy's and Grok's. A `claude` row that meets the dialog, at start (including the `agent_not_ready` failure) or after the prompt, ends with a named status and the pane tail instead of an exit 1 with no output, and dispatch sends it no key: accepting trusts the whole repository, which is the user's call. When the worktree was made this run, dispatch closes the pane and removes the worktree and branch, so a retry of the same `--worktree` does not fail on "branch already exists"; with `--cwd` or `--resume` nothing is removed and the pane stays open. `docs/agents/herdr.md` says which harnesses get the trust answer; `docs/agents/environments.md` has the one-time trust step for a new machine, the main PC's trap bullet cut to what is specific to it, and the note to keep stderr when dispatching over ssh. The `--help` text names the Claude behaviour. Removed: the stale "cursor: a" help text. The kit copy under `.agents/skills/workflow-setup/kit/workflow/` was not changed (ticket Comments).

**Evidence.** New tests in `.agents/workflow/tests/dispatch.test.ts` (seven, five failed before the change) pass; the dispatch suite is 145 tests. `./wf check` green before review and again in `./wf land` on the rebased branch: `Check OK: plans, agents, typecheck, lint, test, build`, 10 files and 84 app tests at landing. `master` moved once under the branch (`a52783d`, wiki and a brief), in no file the ticket touches. Live-tested on the main PC against a real Claude Code trust dialog. Both reviews clean after one docs fix. Not shown: the dialog on a machine other than the main PC.

**Merge danger.** Not a one-way door: `git revert` undoes it. Blast radius: dispatch tooling and docs only.

Left open: `./wf land` leaves the branch, its worktree and `origin/workflow-tooling-01` in place; the worktree, the local branch and the builder's pane were removed by hand, the remote branch was left.
