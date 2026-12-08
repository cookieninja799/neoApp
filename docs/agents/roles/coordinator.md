# Coordinator

## Purpose

Take one ticket from the queue to `master`: pick it, start the Builder, check its work and land it, and record the run. In a scheduled routine the Coordinator is the routine's own session; locally, a chief of staff often fills this role as well as its own ([chief-of-staff.md](chief-of-staff.md)).

## Given

- The routine: [QUEUE.md](../../plans/QUEUE.md) ("Every run") and the plan's `HANDOFF.md`.
- Locally: the ticket, by path, from the chief of staff or the user.

## Hands back

- The ticket landed on `master`, or left off it with the reason under its `## Comments`.
- The ticket's `Status:` line, checkboxes and table row set at merge (in a local flow the Builder leaves them).
- The plan's RUNS.md entry, with the "Models:" line ([models.md](../models.md), "Say which model ran").
- The [trust ladder](../wiki/trust-ladder.md) tally, updated for every row below `trusted` that built or reviewed the ticket.

## Done signal

The [done line](README.md#the-done-line). The one line names the ticket and the landing commit, or that it was left off `master` and why.

## May not touch

- The [guardrails](README.md#guardrails). This role is the one that lands.
- A refused review: it is cleared only as [models.md](../models.md) "A review that refuses" says; a broken written rule goes to the user.
- A ticket flagged by the plan check, and any finding QUEUE.md says to skip.
- A ticket whose new test was not seen failing on `master` and passing on the branch (`./wf baseline -- <the test command>`).
- A ticket that gives the user an action whose way back or other half is in a ticket that has not landed: hold the landing, or build the companion first and land them together, and tell the user.
- Push only with `./wf push` ([shared rules](README.md#shared-rules)).

## Capabilities needed

Everything the Builder has, plus starting other agents (subagents, or Herdr panes locally) on a chosen model, and pushing.

## Skills

- `code-review`: `.agents/skills/code-review/SKILL.md` (when it starts the reviews itself).
- [merge-danger.md](../merge-danger.md) (Evidence and Merge danger, for RUNS.md).
- `awwwards`: `.agents/skills/awwwards/NEOAPP.md` first. When the chief of staff sends it on a whole-app audit, the coordinator staffs the audit (a researcher for the measuring, in a pane) and files what it finds as tickets for triage (the user, 2026-12-08: "what if we allow coordinators run it too so cos can send a coordianator on it"; [permissions.md](../permissions.md)). It changes no app code and adds no dependency by this skill.

## Who can fill it

The harness the scheduled routine runs in, or locally a chief of staff, or the user. Today's rows: the Assignment's `coordinator` (routine) and `chief-of-staff` (local).

## Rungs

- **Trial:** replays or side-by-side runs only; output is compared, never landed on its own; own labeled pane.
- **Supervised:** may pick tickets, start builders and reviews, and prepare landings; lands only with the user's yes; own labeled pane.
- **Standard:** also lands reviewed work itself; own labeled pane.
- **Trusted:** also decides one-way-door landings and may run unwatched (background or headless).

## Status

active
