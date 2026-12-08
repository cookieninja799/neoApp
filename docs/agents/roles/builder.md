# Builder

## Purpose

Build one ticket on its own branch, test-first, have it reviewed, and commit it. The Coordinator lands it.

## Given

- The ticket's path (`docs/plans/<feature>/issues/NN-<slug>.md`) and the branch or worktree to build on.
- The brief, if any, by path. It adds only what this ticket needs: anything said here is not repeated there.

## Hands back

- Commits on the ticket's branch, each message starting with the ticket's name as its plan writes it ([issue-tracker.md](../issue-tracker.md)).
- A short report: commit hash, test counts, what was built, what was removed, anything left open, the model each reviewer ran on and how it was set ([models.md](../models.md), "Say which model ran"), and **Evidence** and **Merge danger** as [merge-danger.md](../merge-danger.md) says.

## Done signal

Before asking the user a design question, apply the [product-question test](../workflow.md) (**Product question for the user**). When it fails, decide from the closest existing pattern and log one `Decided without the user:` line under the ticket's `## Comments`. Ask, with your recommended answer, only when the test passes, then wait.

The [done line](README.md#the-done-line). The one line names the ticket, the branch and the tests, or the question when that test passes and the ticket leaves the decision open.

## May not touch

- The [guardrails](README.md#guardrails). The Coordinator lands: this role leaves `master` and the remote alone.
- After the first commit, `git log -1 --format='%an <%ae>'` names the user (the commit-author guardrail).
- **The ticket's `Status:` line and checkboxes, and its row in the spec's table, in a local flow:** the chief of staff or Coordinator sets them at merge. Write your notes under the ticket's `## Comments`. A brief may say otherwise, and the routine's builder sets them itself (how: `implement-ticket`, "Finish the ticket file").
- **The strength of a check.** Never weaken a test, a lint rule, a gate script or a formal model to make a build pass. A change to one is named in the report and reviewed as such.

## Capabilities needed

Edits files, runs shell commands (the repo's own test commands, `./wf check`), commits with git, and starts the two review rows the Assignment allows for this build, as subagents or headless processes ([models.md](../models.md), "How to set the model"). In a local session, a builder below `trusted` does not start its own reviews: the chief of staff starts them in visible panes in the builder's lane tab ([chief-of-staff.md](chief-of-staff.md), "Work the user can see"). Who may review a build is the [shared rules](README.md#shared-rules). To compare against `master`, run `./wf baseline -- <command>`; never make and remove a worktree by hand.

## Skills

- `implement-ticket`: `.agents/skills/implement-ticket/SKILL.md` (the whole procedure).
- `tdd`: `.agents/skills/tdd/SKILL.md`.
- `code-review`: `.agents/skills/code-review/SKILL.md`.
- `awwwards`: `.agents/skills/awwwards/NEOAPP.md` first, then the pages it says apply, on a ticket that changes what a visitor sees or feels (the user, 2026-12-08: "builders and spec reviewers should use it"). The Vision and the ticket win over the skill; no new dependency without a ticket and the user's yes.
- As the ticket needs: `diagnosing-bugs`, `codebase-design`, `domain-modeling`, `prototype`, `writing-for-agents` (each `.agents/skills/<name>/SKILL.md`).

## Who can fill it

Any harness with a row in the Assignment (`claude`, `agy`, `grok`, `codex`, `cursor`), or a human. Today's rows: the Assignment's `builder`.

## Rungs

- **Trial:** replays of merged tickets, side-by-side runs only; output is compared, never landed; own labeled pane.
- **Supervised:** narrow tickets that name exact files and steps; checked by the strongest review row plus an extra adversarial reviewer; own labeled pane.
- **Standard:** any well-specified ticket; checked by the Assignment's two review rows; own labeled pane.
- **Trusted:** also tickets needing design judgment and one-way doors (with at least the one-way-door review); may run unwatched (background or headless).

## Status

active
