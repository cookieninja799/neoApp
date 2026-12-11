# Workflow: roles, harnesses and models

How neoApp's development work is split so that no part of it depends on one model, provider or harness.

## How work moves

1. The user says what they want; a chief of staff writes the spec and tickets under `docs/plans/<feature>/` (`to-spec`, `to-tickets`), after a grilling when the design is open.
2. The user orders [the queue](../plans/QUEUE.md).
3. A Coordinator (the chief of staff locally, or a scheduled routine) picks the next ticket (`./wf plan:next`) and starts a Builder on the Assignment's row.
4. The Builder builds it test-first on its own branch (`implement-ticket`) and sets the ticket `done` there ([builder.md](roles/builder.md), "Hands back"); a different model reviews it for standards and spec.
5. The Coordinator lands it (`./wf land <branch>`, which runs `./wf check`), records the landing commit in the ticket's Status and the run in `RUNS.md`. A one-way door waits for the user's yes.
6. The session ends with a retro into the wiki and a handoff; what the retro finds becomes a tooling ticket, a card rule or a check.

## Words

Role ([roles/](roles/README.md)), harness, provider, Assignment ([assignment.json](assignment.json)) and rung are defined where they live. _Avoid_: job or agent for a role, tool for a harness, setup or config for the Assignment, level or tier for a rung.

**Trust ladder**: how much checking a row's work needs before it counts. Trust attaches to an Assignment row (harness and model together), not to a model ([wiki/trust-ladder.md](wiki/trust-ladder.md)). _Avoid_: trust alone, which also names Workspace Trust, the harness's dialog.

**Working session**: a local chief-of-staff session in which at least one builder or reviewer ran; the unit the finish line counts. _Avoid_: session alone, when the count is meant.

**Intervention**: a decision the user makes during a working session. _Avoid_: interruption, nudge.
- **Staffing** (who runs, on what, with how many tokens; answering an agent's approval prompt; nudging a stuck agent; a side session's question the chief of staff could have answered): resets the clean streak and adds to the regression count. It counts only when the agents have made that kind of call on their own before.
- **Guidance call**: a kind of call not met before (a new role, tool or kind of ticket order). It names what it taught and where that was written down; if the same kind comes back to the user, it is staffing.
- **Product** (what a feature should do) and **Reserved** (a new rung or Assignment row, spending money, a routine's budget) move neither count.

**Product question for the user**:
A design question goes to the user only when all three hold. (a) A person using the product would notice the answer: what it shows or says, what an action does. (b) Nothing settles it already: not the spec, [VISION.md](../VISION.md) (its "Not doing" too), a written standard ([standards.md](standards.md)), nor an existing pattern that clearly fits. (c) It is hard to walk back or sets a precedent: a new kind of control or surface, data kept or lost, a public contract. A question that touches VISION's "Open questions" always goes to the user, whatever (a) and (c) say. Every other design choice is decided by the builder, or by the chief of staff when the builder asks, following the closest existing pattern. The builder logs it as one line under the ticket's `## Comments`, starting `Decided without the user:`, and the user sees those lines when they check the ticket.
_Avoid_: design question (alone), when this test is what is meant

**Finish line**:
5 working sessions in a row with no staffing intervention (guidance calls do not count against it), spread over at least 3 calendar days. That clean streak is the only gate. Beside it, the regression count is the run of counted sessions that did have a staffing intervention (or no `Interventions:` line): how many sessions, and the sum of those staffing calls. A clean session sets the regression count back to 0. Local sessions are product-first: the count is a measurement, not a gate. Tooling is built only for an escape or a breakage, or as a ticket filed after one class shows in 3 counted sessions and built by the routine or a session the user names as a tooling session.
_Avoid_: "sharp enough" without the count

**Agent-facing text**: prose an agent is told to read or that loads into its context (AGENTS.md, `docs/agents/`, QUEUE.md's "Every run", HANDOFF.md "Each run", the wiki, skills). Each claim is Restates (delete it), Enforceable (move it into a check), Judgment (keep it, short) or History (move it to the wiki).

## Where a lesson goes

Fix a repeated finding in the strongest layer that holds it: the code, then a check, then a role card or skill, then the wiki; a prose-only rule goes in the card of the role that follows it, dated, with who said it.

## Decided

Dated decisions still in force. Add a line when the user decides something about the workflow; move a superseded one to a wiki page and say so here.

- 2026-12-06: each role names the capabilities it needs; which model fills it is the Assignment. A candidate takes a role only if it does at least as well as the row it replaces on our own trial, at no needless extra cost. Trials cost real tokens and throw work away, so they run only when triggered: a new model or harness looks better than a role's row, or the row lets us down. The user approves every swap.
- 2026-12-06: every ticket that changes code names its new test; before landing, the Coordinator checks that test fails on `master` and passes on the branch.
