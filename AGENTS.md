# neoApp

<!-- workflow-setup:start (managed; edit outside these markers) -->
## Vision

Before planning a feature or a redesign, read `docs/VISION.md` (what the project is, its principles, open questions). If a plan goes against it, say so.

## Environments

At the start of every session, run `./wf preflight`. Read the section of `docs/agents/environments.md` you need: the machine you are on, or a shared section (how a session starts, runtime checks, run windows, quirks) when the task is one of those.

## Standing permissions

What the user has already said yes to is in `docs/agents/permissions.md`. Read it at the start of every session and do not ask for anything it grants. When the user grants something new, add it there, with their words, before your next reply.

## Workflow

How work moves from the user to `master`, and the words for it, are in `docs/agents/workflow.md`. Read it before your first ticket here.

## Models

Which harness, model and effort fill each role, and the per-machine settings, are in `docs/agents/assignment.json`, the Assignment. The rules for using it, including how to swap a model, are in `docs/agents/models.md`.

## Roles

Each role (Builder, Coordinator, the reviews, …) has a card in `docs/agents/roles/`: read yours before you start. Its README defines the done line every report ends with, and the guardrails. Which skills a role uses is that card's Skills section (`.agents/skills/<name>/SKILL.md`).

## Running agents in parallel

Local agents run in Herdr panes, started with `./wf dispatch`. Before you start, watch or prompt another agent, read `docs/agents/herdr.md`.

## Agent skills

### Issue tracker

When you work a ticket, read `docs/agents/issue-tracker.md`.

### Triage labels

When you set or read a ticket's Status, read `docs/agents/triage-labels.md`.

### Domain docs

When you name a domain term or write an ADR, read `docs/agents/domain.md`.

### Reviews and landing

When you review, read `docs/agents/standards.md`. When you report or land a change, read `docs/agents/merge-danger.md`.
<!-- workflow-setup:end -->
