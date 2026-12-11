# Coordinator

## Purpose

Take one ticket from the queue to `master`: pick it, start the Builder, check its work and land it, and record the run. In a scheduled routine the Coordinator is the routine's own session; locally, a chief of staff often fills this role as well as its own ([chief-of-staff.md](chief-of-staff.md)).

## Given

- The routine: [QUEUE.md](../../plans/QUEUE.md) ("Every run") and the plan's `HANDOFF.md`.
- Locally: the ticket, by path, from the chief of staff or the user.
- A work-until time the user gave binds you too (the user, 2026-12-11: "if i give a work until n time its should apply across all agents not just cos"): at that time start nothing new, write your state and done line, and leave the rest to the next session.

## Lead coordinator (2026-12-11)

One coordinator, in its own pane at `supervised` on the Assignment's model for it, leads the others so the chief of staff stays small (the user: "Yes, that shape", [permissions.md](../permissions.md), "Before going away, 2026-12-11", item 2). It reads every coordinator's report and done lines; keeps one digest file (one line per ticket: state, commit, next step, NEEDS; a "Waits on the user" section), pushed when a line changes; and starts each coordinator's successor, as the brief says, when one hands over at about 150k. It does not land and starts no ticket. Brief: [coordinate-lead-1.md](../handoffs/briefs-2026-12-11/coordinate-lead-1.md). Coordinators still swap at their own smart window.

## Hands back

- The ticket landed on `master`, or left off it with the reason under its `## Comments`.
- The ticket's `Status:` line naming the landing commit ([builder.md](builder.md), "Hands back").
- The plan's RUNS.md entry, with the "Models:" line ([models.md](../models.md), "Say which model ran").
- The [trust ladder](../wiki/trust-ladder.md) tally, updated for every row below `trusted` that built or reviewed the ticket.

## Done signal

The [done line](README.md#the-done-line). The one line names the ticket and the landing commit, or that it was left off `master` and why.

## May not touch

- The [guardrails](README.md#guardrails). This role is the one that lands.
- A refused review, except as [models.md](../models.md), "A review that refuses", says; a ticket the plan check flags; any finding QUEUE.md says to skip.
- A ticket whose new test was not seen failing on `master` and passing on the branch (`./wf baseline -- <the test command>`).
- A ticket that gives the user an action whose way back or other half is in an unlanded ticket: hold it, or land the two together, and tell the user.
- Push only with `./wf push` ([shared rules](README.md#shared-rules)).

## Capabilities needed

Everything the Builder has, plus starting other agents (subagents, or Herdr panes locally) on a chosen model, and pushing.

## Skills

- `code-review`: `.agents/skills/code-review/SKILL.md` (when it starts the reviews itself).
- [merge-danger.md](../merge-danger.md) (Evidence and Merge danger, for RUNS.md).
- `awwwards`: `.agents/skills/awwwards/NEOAPP.md` first. Sent on a whole-app audit ([permissions.md](../permissions.md)), it staffs a researcher in a pane for the measuring and files findings as tickets for triage; no app code, no dependency.

## Who can fill it

The Assignment's `coordinator` (routine) and `chief-of-staff` (local) rows, or the user.

## Rungs

- **Trial:** replays or side-by-side runs only; output is compared, never landed on its own; own labeled pane.
- **Supervised:** may pick tickets, start builders and reviews, and prepare landings; lands only with the user's yes; own labeled pane.
- **Standard:** also lands reviewed work itself; own labeled pane.
- **Trusted:** also decides one-way-door landings and may run unwatched (background or headless).

## Status

active
