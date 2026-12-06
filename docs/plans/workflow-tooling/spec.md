Status: ready-for-agent

# Workflow tooling: fixes to `./wf` and its docs

Started 2026-12-06 by a chief of staff on omarchy, from `docs/agents/wiki/retro-2026-12-06-fourth-cos-session.md` item 1 (the Claude Code trust dialog on the main PC). This plan holds fixes to the workflow's own code and docs, apart from the product plans (`scene-rebuild`). It is not in `docs/plans/QUEUE.md` and has no `HANDOFF.md`: the queue builds product work, and a ticket here is built when a chief of staff dispatches it.

## Tickets

Built blockers-first, one per run.

| # | Ticket | Blocked by | Status |
|---|---|---|---|
| 01 | [Dispatch names Claude Code's trust dialog and cleans up its worktree](issues/01-dispatch-claude-trust-dialog.md) | - | done |
| 02 | [Handing a step to the user: a stated check, the chief of staff only, no agent writes Claude's trust files](issues/02-handing-a-step-to-the-user.md) | - | ready-for-agent |
| 03 | [A subagent call with no model is refused, by a hook](issues/03-subagent-model-hook.md) | - | ready-for-agent |
| 04 | [A leftover subagent worktree no longer blocks `./wf push`](issues/04-leftover-subagent-worktrees.md) | - | ready-for-agent |

## Problem Statement

`./wf dispatch` of a `claude` row on a machine that has not trusted the repo root hangs or exits 1 with no output and leaves a worktree behind (ticket 01).

## Out of Scope

Product code under `src/`.
