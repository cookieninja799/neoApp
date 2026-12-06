---
name: workflow-setup
description: Install or update the multi-agent development workflow in this repo (role cards, the Assignment, the Markdown tracker and queue, handoffs, the wiki, and the ./wf guardrail commands), then adapt it to the repo. Use when asked to set up, install, port, bootstrap or update the workflow or the agent scaffolding in a repo.
---

Sets up a repo so a crew of agents on different harnesses can build it together: fixed roles, one Assignment that says which model fills each, a Markdown tracker and build queue, handoffs, a wiki, and `./wf` commands that refuse an unsafe step. The files come from `kit/` beside this skill. A script copies them; you then fill in what only reading this repo can tell.

Two parts. Do both in one session.

## 1. Run the installer

From the repo root:

```
node .agents/skills/workflow-setup/scripts/setup.mjs --dry-run
node .agents/skills/workflow-setup/scripts/setup.mjs
```

Read the dry run before the real run. It needs Node 22.18 or later and git, and it is safe to re-run: a file the repo has edited is kept, a file the repo owns (queue, Assignment, wiki, config) is only ever created, and `AGENTS.md`, `CLAUDE.md`, `.gitignore` and `.claude/settings.json` are merged, never replaced. It also installs the skills the role cards name from `mattpocock/skills`, and sets `core.hooksPath` to `.githooks` when no hooks path is set.

Stop and tell the user before the real run when the dry run shows a `keep (already here, not ours)` line for a file under `docs/agents/` or `docs/plans/`: the repo already has a workflow of some kind, and merging the two is their call.

Flags: `--skip-skills` (offline), `--skip-hooks`, `--no-claude-settings`, `--force` (overwrite edited files; ask the user first), `--trunk <branch>`.

## 2. Adapt it to this repo

The installer prints notes. Work through them, then these, in order. Each is a fact to find in the repo, not a preference to invent: when the repo does not answer it, leave the placeholder and list it for the user at the end.

1. **Check steps.** Open `.agents/workflow/config.json`. `check.steps` must hold this repo's real build, lint and test commands, fastest first; mark the fast ones (typecheck, lint) `"preCommit": true`. Find them in the package manifest, the Makefile, CI config and the README. Set `check.install` to the command that installs dependencies in a fresh checkout. Then run `./wf check`. A failure in the repo's own steps that is not caused by this setup is a finding to report, not something to fix here.
2. **Trunk and author.** Confirm `trunk` and `author` in the config match `git symbolic-ref refs/remotes/origin/HEAD` and the identity the user commits with. A wrong author makes every commit refuse.
3. **Secrets and preflight.** Set `secretsFiles` to the untracked files a worktree needs (`.env`). Under `preflight`, list the dev-server `ports`, the `env.required` keys (names only, never values), and `peers` (other machines the user builds on) if the repo's docs name them. Run `./wf preflight` and fix what it FAILs.
4. **This machine.** In `docs/agents/environments.md`, complete the section the installer started for this machine: what it can and cannot run, and traps you hit during this setup. Fill "Runtime checks" with how the project is started and looked at. If there is a way to run it, set the first line under `## Status` in `docs/agents/roles/runtime-check.md` to `active` and add a `runtime-check` row to the Assignment's `local` context; otherwise leave it `planned`.
   **Herdr**, which runs the agents side by side: follow "Set up, once per machine" in `docs/agents/herdr.md` as far as you may. Run `herdr integration status` and report the harnesses with no hook; check with `herdr workspace list` whether a workspace carries the label in `herdr.workspace`. Installing a hook, or creating or renaming a workspace, changes the user's machine outside this repo: tell them the exact command and let them run it.
5. **One-way doors.** Replace the starting list in `docs/agents/merge-danger.md` with what is hard to walk back in this project: its migrations, its public contracts, its deploys, its stored data.
6. **Standards.** In `docs/agents/standards.md`, list the files that hold this repo's written rules (a contributing guide, a style guide, `GLOSSARY.md`, the vision's principles). Only files that exist.
7. **The Assignment.** `docs/agents/assignment.json` was carried over from another repo. Do not change rows or rungs yourself. Tell the user which rows name a harness that is not installed on this machine (the installer's `--json` output lists `detected.harnesses`), and that they confirm or lower each rung in the first working sessions ([trust ladder](../../../docs/agents/wiki/trust-ladder.md)). Run `./wf check:agents`.
8. **Vision.** If `docs/VISION.md` is the skeleton, say so to the user and offer a `/grill-with-docs` session. Do not write the vision for them.
9. **Existing instructions.** Read the repo's `AGENTS.md` and `CLAUDE.md` outside the managed section. Where an older instruction contradicts the workflow (another way to push, another tracker), list the conflict for the user. Do not delete their text.
10. **Verify.** `./wf selftest`, `./wf check`, `./wf preflight`, `./wf push --dry-run`. All four must run; the last may refuse for a reason that is true of the repo (no remote, a dirty tree), and you report that reason.
11. **First handoff.** Write `docs/agents/handoffs/YYYY-MM-DD-workflow-setup.md` as `docs/agents/handoffs/README.md` says: what was installed (the kit version from `.agents/workflow/manifest.json`), what you filled in, what is left for the user (every placeholder still standing, each conflict from step 9, the rows from step 7), and the commands you ran in step 10 with their last lines. End it with the done line: `DONE chief-of-staff workflow-setup: <one line>`, and above it `Interventions: staffing 0 · guidance 0 · product 0 · reserved 0 · counted no`.
12. **Commit.** One commit on a branch, not on the trunk: `git switch -c workflow-setup`, add the files, commit as the user (`Workflow setup: install kit <version>`). The pre-commit hook now runs: fix what it refuses. Do not push or merge; tell the user the branch is ready to review.

## Updating

To take a newer kit: `npx skills update workflow-setup`, then run step 1 again. `update` lines replace files the repo never edited; `keep (edited here)` lines are the repo's own improvements. For each, compare with the kit's copy under `.agents/skills/workflow-setup/kit/` and bring over what is new by hand. Never use `--force` to settle it.

## What this skill does not do

- Create a scheduled routine. That spends the user's budget: describe the option (QUEUE.md, "Every run"; `runSchedule` in the config) and leave it to them.
- Change `sudo`-level or global settings, another repo, or a Herdr workspace.
- Decide the queue. It stays empty until the user orders it.
