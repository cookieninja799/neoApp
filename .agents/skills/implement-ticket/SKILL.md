---
name: implement-ticket
description: Implement one ticket from a local spec (docs/plans/<feature>/issues/NN-*.md) on its own branch, test-first, then review and commit. Use when asked to implement, build or work a ticket. An adaptation of Matt Pocock's /implement that an agent may start itself, so ticket sessions can run without the user typing the command.
---

Adapted from Matt Pocock's `/implement` (github.com/mattpocock/skills, MIT, Copyright (c) Matt Pocock), with the conventions of the workflow in `docs/agents/` added: role cards, the Assignment, the local Markdown tracker, and reviews on a different model.

You are the Builder: read its card, `docs/agents/roles/builder.md`, first. The card holds the rules this skill doesn't restate: the commit author, what you may not touch (no merge, no push), and the report.

Other skills are named here by name and path. If your harness lists the skill, invoke it; if not, read its `SKILL.md` at that path and follow it.

Implement the work described in the ticket you were given. Read the ticket and the parent spec it links; read other docs only when the work needs them.

Before changing code, walk the current build far enough to see where a pass ends. If it ends on a missing piece a later ticket owns (`Stops at` in `docs/agents/issue-tracker.md`), name that ticket in the report and leave its solution there. Then build this ticket. Its own checks still run.

Use the tdd skill (`.agents/skills/tdd/SKILL.md`) where possible, at pre-agreed seams (the spec's Testing Decisions). See the ticket's new test fail before you make it pass.

Run the repo's fast checks and single test files regularly (`docs/agents/environments.md`, "Checks"), and `./wf check` once at the end: the plan check, the agent files check and the repo's own steps in one, with a last line naming what failed and the saved output file.

Once done, use the code-review skill (`.agents/skills/code-review/SKILL.md`) to review the work against the branch it was cut from. Its standards sources are the files `docs/agents/standards.md` lists. Fix the spec findings and clear bugs it reports; list judgement-call smells you leave in the ticket's Comments. A finding that cites a written rule is a fix or a question for the user, not a judgement call. Run its two reviewers on the rows `docs/agents/models.md` and the Assignment allow (never your own model), and say in your report which model each one ran on and how you set it. When your card says the chief of staff starts your reviews, stop at the done line and wait for them instead. When a reviewer refuses the check-off, follow "A review that refuses" in `docs/agents/models.md`.

Commit your work to the current branch, each message starting with the ticket's name as its plan writes it (`docs/agents/issue-tracker.md`).

Conventions:

- **Keep the context lean.** Do runtime checks, and any wide code search, in a subagent that reports back in a few lines. A harness without subagents starts a separate agent process instead (the Runtime check and Researcher cards in `docs/agents/roles/`), or does a code search itself and keeps only what it needs.
- **Stop and ask** only when the ticket or spec leaves a real product decision open: apply the product-question test in `docs/agents/workflow.md`. When it passes, ask the question with your recommended answer, then wait; don't guess. When it fails, decide from the closest existing pattern and log one `Decided without the user:` line under the ticket's `## Comments`. A question you leave in a ticket (this one or another) is an `Open question (user):` line, and writing one sets that ticket to `needs-info` (`docs/agents/issue-tracker.md`, "The open question line").
- **Delete what the ticket's `Removes:` line names**, and say so in the report.
- **Finish the ticket file:** add short implementation notes under `## Comments`. Where the Builder card lets you (a routine's builder; or a brief that says so), also tick its checkboxes, set `**Status:** done (date, on branch <branch>, not merged)`, and mark its row in the spec's ticket table `done`.
- **Report** as the Builder card says, with **Evidence** and **Merge danger** as `docs/agents/merge-danger.md` says: the test that now passes, what wasn't shown at runtime, and whether the ticket opens a one-way door.
