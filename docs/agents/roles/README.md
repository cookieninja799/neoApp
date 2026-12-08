# Role cards

A **role** is a fixed piece of the development workflow ([workflow.md](../workflow.md), "Words"). Each role has one card in this folder: what it is for, what it is given and hands back, what it may not touch, and who can fill it. Any agent, on any harness, or a human can fill a role from its card alone. A brief then needs only: "You are the Builder: read your card at `docs/agents/roles/builder.md`, and here is your ticket."

Which harness and model fill a role today is the role's row in [the Assignment](../assignment.json) (its rules: [models.md](../models.md)). Cards name no model. Each local Assignment row also carries a rung on the [trust ladder](../wiki/trust-ladder.md); each active card's **Rungs** section says what each rung means for that role. `./wf check:agents` fails on a row with no card, an active card with no row in any context, a row for a retired or planned card, and a card without a readable Status.

Brief templates for the roles a chief of staff starts most are in [briefs/](briefs/): fill in the blanks and save the brief in the repo's handoffs or `.git/briefs/`. A harness-private scratchpad sits outside another harness's workspace trust root and triggers extra approval prompts, and a temp folder alone loses the briefs in a crash.

## Every card's sections

- Purpose
- Given
- Hands back
- Done signal
- May not touch
- Capabilities needed
- Skills
- Who can fill it
- Rungs
- Status

## The done line

The last line of every role's report is exactly one of:

```
DONE <role> <name>: <one line>
NEEDS <role> <name>: <question>
```

`<role>` is the card's file name (`builder`, `spec-review`, …), `<name>` the name the role was started under (the Herdr agent name, or the ticket when there is none). `DONE` when the role's work is handed back; `NEEDS` when it stopped for a person, with the one question that unblocks it. A human filling a role writes the same line. Example: `DONE builder tickets-a: 03 committed on billing-03, tests green`.

## Guardrails

Written once. A card points here and does not restate these.

- **The user merges a pull request.** An agent lands a branch with `./wf land <branch>`, from the checkout where `master` is checked out.
- **A one-way door waits for the user's yes.** The list for this repo is [merge-danger.md](../merge-danger.md), "One-way doors here".
- **An approval card waits for the user who owns that agent.** Tell the user which pane is waiting. Exception, the user, 2026-12-07, about 19:50 EST, on a card for `./wf land --help` that had waited 20 minutes: "No you should be able to approve that. If I can't do that with auto mode, then I will just run it with `dangerously accept permissions`. I really don't care." So a chief of staff answers Yes itself, after reading the command on the card, when the card is in a pane of this repo's workspace and the command is one of this repo's `./wf` commands doing what the user already said yes to (a landing they approved) or only reading (`--help`, `--dry-run`). The scope is the chief of staff's reading, not the user's words; any other card still goes to the user.
- **Every commit names the user as author** (the `author` in `.agents/workflow/config.json`). The pre-commit hook, `./wf push` and `./wf land` refuse any other author on a commit ahead of origin.
- **An upstream skill stays as shipped.** This repo's own rules live in `docs/agents/`, not in edits to a skill installed from someone else's repo.
- **sudo, system services, and the user's global files and dotfiles are the user's.** Name the command for the user.

## Shared rules

A card points here for these too.

- **A review reads the diff and reports findings.** The reviewer's harness stays read-only ([models.md](../models.md), "How to set the model"). A review never runs on the builder's model, and where the Assignment has rows from more than one provider, not on the builder's provider. The Assignment loader refuses a local review row that lists its own provider (`.agents/workflow/assignment.ts`).
- **A Herdr pane an agent opens carries a label** naming its agent (or ticket), job and model (`herdr pane rename <pane> "<name>: <job> (<model>)"`; dispatch sets it) and closes when that agent is done. A builder's pane stays open until its reviews pass or its ticket lands, so a fix round returns to the same builder. A reviewer's pane closes at its done line.
- **Push with `./wf push`**, and only a role whose card allows it ([environments.md](../environments.md)).
- **An agent works only in this repo's Herdr workspace.** Dispatch refuses when it cannot name exactly one workspace for this repo. After a dispatch, verify where the pane opened.
