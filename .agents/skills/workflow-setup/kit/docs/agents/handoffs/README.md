# Handoffs

A handoff moves a task from one session to another: the next day's session, another machine, or a cloud session (see [environments.md](../environments.md)). It's a file in this directory, committed and pushed, so the receiving session can read it whichever environment it's in.

## Writing one

The session handing over writes `docs/agents/handoffs/YYYY-MM-DD-<topic>.md`, for example `2026-01-31-chief-of-staff.md`, with these sections:

- **Goal:** what the receiving session should achieve, in a sentence or two.
- **State:** branch and commit to start from (for example `{{TRUNK}}` at `732f1f9`), plus anything in flight (open branches, running routines, open panes).
- **Done:** what's already finished, with links to commits, tickets or reports.
- **To do:** the steps, in order. Write commands as the receiving environment will run them.
- **Bring back:** what the receiving session must commit for the sender to see: a report, findings, ticket comments. Say where it goes.
- **Rules:** run windows, what not to touch, house rules that apply.

A chief-of-staff handoff adds:

- **Judgment calls:** each call made without the user, one line each.
- **For you to look over:** the calls and outputs the user should check, most important first.
- The `Interventions:` line above its done line ([chief-of-staff card](../roles/chief-of-staff.md), "Hands back").

It comes after the session's retro and links it, so the next session inherits the lessons with the state.

Commit and push it with `./wf push`, then tell the user the topic. The user starts the other session with "read the latest handoff for <topic>": that session reads the newest file whose name ends in `-<topic>.md`.

## The return trip

Every session ends by committing its results and pushing them with `./wf push` (it rebases first and never forces), so the other environment can see them:

- reports, findings, ticket comments and summaries
- never a secrets file (`.env`)

If something can't be committed (it's secret, or the user said to leave it), say so in the last message, so the user knows the other side won't see it.

## Old handoffs

Leave them in place: they're the history of what moved where. A handoff that turned out wrong gets a short note at the bottom rather than an edit.
