# Role cards

A **role** is a fixed piece of the development workflow, with one card in this folder. Any agent, on any harness, or a human can fill a role from its card alone; who fills it today is its row in [the Assignment](../assignment.json). Each local row carries a rung on the [trust ladder](../wiki/trust-ladder.md); each active card's **Rungs** section says what each rung means for that role.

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

- **The user merges a pull request.** An agent lands a branch with `./wf land <branch>`.
- **A one-way door waits for the user's yes.** The list for this repo is [merge-danger.md](../merge-danger.md), "One-way doors here".
- **An approval card waits for the user who owns that agent.** Tell the user which pane is waiting. The exception for this repo's `./wf` commands is in [permissions.md](../permissions.md).
- **An upstream skill stays as shipped.** This repo's own rules live in `docs/agents/`, not in edits to a skill installed from someone else's repo.
- **sudo, system services, and the user's global files and dotfiles are the user's.** Name the command for the user.

## Shared rules

A card points here for these too.

- **A review reads the diff and reports findings.** The reviewer's harness stays read-only ([models.md](../models.md), "How to set the model"). A review never runs on the builder's model, and where the Assignment has rows from more than one provider, not on the builder's provider.
- **Push with `./wf push`**, and only a role whose card allows it ([environments.md](../environments.md)).
- **An agent works only in this repo's Herdr workspace.** After a dispatch, verify where the pane opened.
