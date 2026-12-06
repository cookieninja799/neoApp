# Workflow: roles, harnesses and models

How {{REPO}}'s development work is split so that no part of it depends on one model, provider or harness. These words are about building the project, not the project itself: the project's own language is `GLOSSARY.md` (see [domain.md](domain.md)).

## How work moves

1. The user says what they want. A chief of staff turns it into a spec (`to-spec`) and tickets (`to-tickets`) under `docs/plans/<feature>/`, after a grilling when the design is open.
2. The user orders [the queue](../plans/QUEUE.md).
3. A Coordinator (the chief of staff locally, or a scheduled routine) picks the next ticket (`./wf plan:next`), and starts a Builder on the Assignment's row with a brief.
4. The Builder builds it test-first on its own branch (`implement-ticket`) and has it reviewed on two axes, standards and spec, by a different model.
5. The Coordinator runs `./wf check`, lands the branch (`./wf land <branch>`), sets the ticket's status and records the run in the plan's `RUNS.md`. A one-way door waits for the user's yes.
6. The session ends with a retro (`retro`) into the wiki and a handoff. What the retro finds becomes a tooling ticket, a rule in a card, or a check: the environment improves, and the next session starts from it.

## Words

**Role**:
A fixed piece of the development workflow with a stated purpose and the capabilities it needs: Chief of staff, Coordinator, Builder, Standards review, Spec review, Runtime check, Researcher. Each has a card in [roles/](roles/README.md), which any agent or a human can fill it from.
_Avoid_: job (in prose), agent

**Harness**:
The program that runs a model with tools: Claude Code, Antigravity (`agy`), Grok Build (`grok`), Codex CLI.
_Avoid_: tool (a harness has tools), agent

**Model**:
The LLM together with its effort setting.

**Provider**:
The company behind a model. Matters for cost and for keeping a review independent of the build.

**Assignment**:
Which harness and model fill a role today ([assignment.json](assignment.json)). The only part that changes when a better one comes out.
_Avoid_: setup, config

**Trust ladder**:
For each local role, how much checking an Assignment row's work needs before it counts. What is trusted is the row (harness and model together, within this repo's environment), not a model on its own ([wiki/trust-ladder.md](wiki/trust-ladder.md)).
_Avoid_: trust (alone): that also names **Workspace Trust**, the harness dialog dispatch answers when it opens a worktree

**Rung**:
A row's place on the trust ladder, from least to most trusted: Trial, Supervised, Standard, Trusted. A rung says which work the row may take, which reviews it gets and whether it may run unwatched.
_Avoid_: level, tier

**Working session**:
A local chief-of-staff session in which at least one builder or reviewer ran. It is the unit the finish line counts. A session with no agents to coordinate, and any scheduled routine run, is not one.
_Avoid_: session (alone), when the count is meant

**Intervention**:
A decision the user makes during a working session, in one of four buckets.
- **Staffing** (who runs, on what, with how many tokens, including answering an agent's approval prompt or nudging a stuck agent) resets the clean streak and adds to the regression count. A call counts as staffing only when the agents have already made that kind of call on their own before and the user is asked, or steps in, anyway. A question a side session asks that the chief of staff could have answered counts as staffing.
- **Guidance call**: the user decides a kind of call not met before (a new role, a new tool, a new kind of ticket order). It does not reset the clean streak. It must name what it taught and where that was written down (a rule, the Assignment, a card), so the next call of that kind is the agents' own; if the same kind comes back to the user, it is then a staffing intervention.
- **Product** (what a feature should do) moves neither count.
- **Reserved** (a new rung or Assignment row, spending money, a routine's budget) is the user's by rule and moves neither.
_Avoid_: interruption, nudge (a nudge is one kind of staffing intervention)

**Product question for the user**:
A design question goes to the user only when all three hold. (a) A person using the product would notice the answer: what it shows or says, what an action does. (b) Nothing settles it already: not the spec, `GLOSSARY.md`, [VISION.md](../VISION.md), a written standard ([standards.md](standards.md)), nor an existing pattern that clearly fits. (c) It is hard to walk back or sets a precedent: a new kind of control or surface, data kept or lost, a public contract. Every other design choice is decided by the builder, or by the chief of staff when the builder asks, following the closest existing pattern. The builder logs it as one line under the ticket's `## Comments`, starting `Decided without the user:`, and the user sees those lines when they check the ticket.
_Avoid_: design question (alone), when this test is what is meant

**Finish line**:
5 working sessions in a row with no staffing intervention (guidance calls do not count against it), spread over at least 3 calendar days. That clean streak is the only gate. Beside it, the regression count is the run of counted sessions that did have a staffing intervention (or no `Interventions:` line): how many sessions, and the sum of those staffing calls. A clean session sets the regression count back to 0. Local sessions are product-first: the count is a measurement, not a gate. Tooling is built only for an escape or a breakage, or as a ticket filed after one class shows in 3 counted sessions and built by the routine or a session the user names as a tooling session.
_Avoid_: "sharp enough" without the count

**Agent-facing text**:
Prose an agent is told to read or that loads into its context: AGENTS.md, role cards, `docs/agents/`, QUEUE.md's "Every run", plan HANDOFF.md "Each run" sections, the wiki, skills. Each claim in it is one of four classes: **Restates** (says what code, data or another doc already says), **Enforceable** (a check, type, hook or test could hold it), **Judgment** (only prose can carry it) or **History** (dated or superseded). Prefer moving an Enforceable claim into a check, deleting a Restates claim, and moving History to the wiki.
_Avoid_: docs (too broad), instructions

## Where a lesson goes

Fix a repeated finding in the strongest layer that can hold it, in this order: the codebase (a type, a narrower function), a check (`./wf check`, a lint rule, a hook), a role card or skill, and a note in the wiki last. A rule only prose can carry goes in the card of the role that must follow it, dated, with who said it.

## Decided

Dated decisions still in force. Add a line when the user decides something about the workflow; move a superseded one to a wiki page and say so here.

- {{DATE}}: the workflow was installed by `workflow-setup` ({{KIT_VERSION}}), carried over from the repo it was proven in. Its rules are this repo's own from now: change them here.
- {{DATE}}: `AGENTS.md` holds the repo instructions; `CLAUDE.md` only points to it.
- {{DATE}}: each role names the capabilities it needs; which model fills it is the Assignment. A candidate takes a role only if it does at least as well as the row it replaces on our own trial, at no needless extra cost. Trials cost real tokens and throw work away, so they run only when triggered: a new model or harness looks better than a role's row, or the row lets us down. The user approves every swap.
- {{DATE}}: every ticket that changes code names its new test; before landing, the Coordinator checks that test fails on `{{TRUNK}}` and passes on the branch.
