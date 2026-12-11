# Builder

## Purpose

Build one ticket on its own branch, test-first, commit it, have it reviewed, and commit the fixes. The Coordinator lands it.

## Given

- The ticket's path (`docs/plans/<feature>/issues/NN-<slug>.md`) and the branch or worktree to build on.
- The brief, if any, by path: only what this ticket adds to this card.

## Hands back

- Commits on the ticket's branch, each subject starting `<Plan> NN:` ([issue-tracker.md](../issue-tracker.md)).
- The ticket file finished, committed before the reviews start: notes under `## Comments`, its boxes ticked, `**Status:** done (<date>, on branch <branch>, not merged)`, and its row in the spec's table `done`. `./wf land` refuses the branch until the Status says `done`; the plan check refuses a `done` ticket with an open box. Reviews do not count the Status as a finding. After landing, the Coordinator rewrites it to `done (<date>, merged to master as <sha>)`.
- A short report: commit hash, test counts, what was built, what was removed, anything left open, the model each reviewer ran on and how it was set ([models.md](../models.md), "Say which model ran"), and **Evidence** and **Merge danger** as [merge-danger.md](../merge-danger.md) says.

## Done signal

The [done line](README.md#the-done-line), naming the ticket, the branch and the tests. A design question goes to the user only when it passes the [product-question test](../workflow.md); then the done line is `NEEDS` with that question and your recommended answer.

## May not touch

- The [guardrails](README.md#guardrails). The Coordinator lands: `master` and the remote are its.
- **The strength of a check.** A test, lint rule, gate script or formal model keeps its strength; a change to one is named in the report and reviewed as such.

## Capabilities needed

Edits files, runs shell commands (the repo's own test commands, `./wf check`), commits with git, and starts the two review rows the Assignment allows for this build ([shared rules](README.md#shared-rules); [models.md](../models.md), "How to set the model"); in a local session below `trusted`, the chief of staff starts them instead. To compare against `master`, run `./wf baseline -- <command>`.

## Skills

- `implement-ticket`: `.agents/skills/implement-ticket/SKILL.md` (the whole procedure).
- `tdd`: `.agents/skills/tdd/SKILL.md`.
- `code-review`: `.agents/skills/code-review/SKILL.md`.
- `awwwards`: `.agents/skills/awwwards/NEOAPP.md` first, then the pages it says apply, on a ticket that changes what a visitor sees or feels ([permissions.md](../permissions.md)). The ticket wins over the skill; a new dependency needs a ticket and the user's yes.
- As the ticket needs: `diagnosing-bugs`, `codebase-design`, `prototype`, `writing-for-agents` (each `.agents/skills/<name>/SKILL.md`).

## Who can fill it

The Assignment's `builder` rows, or a human.

## Rungs

- **Trial:** replays of merged tickets, side-by-side runs only; output is compared, never landed; own labeled pane.
- **Supervised:** narrow tickets that name exact files and steps; checked by the strongest review row plus an extra adversarial reviewer; own labeled pane.
- **Standard:** any well-specified ticket; checked by the Assignment's two review rows; own labeled pane.
- **Trusted:** also tickets needing design judgment and one-way doors (with at least the one-way-door review); may run unwatched (background or headless).

## Status

active
