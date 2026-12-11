---
name: implement-ticket
description: Implement one ticket from a local spec (docs/plans/<feature>/issues/NN-*.md) on its own branch, test-first, commit, then review and commit the fixes. Use when asked to implement, build or work a ticket.
---

Adapted from Matt Pocock's `/implement` (github.com/mattpocock/skills, MIT, Copyright (c) Matt Pocock), for the workflow in `docs/agents/`.

You are the Builder: read its card, `docs/agents/roles/builder.md`, first. The card holds what you hand back (commits, the finished ticket file, the report) and the done line; this skill is the procedure. Skills named here by path: invoke the skill if your harness lists it, otherwise read its `SKILL.md` and follow it.

1. **Read** the ticket and the parent spec it links; other docs only when the work needs them.
2. **Walk** the current build far enough to see where a pass ends. If it ends on a missing piece a later ticket owns (its `Stops at:` line), name that ticket in the report and leave its solution there. Then build this ticket; its own checks still run.
3. **Build test-first** with the tdd skill (`.agents/skills/tdd/SKILL.md`), at the seams the spec's Testing Decisions name. See each new test go red before you make it green. Run single test files and the fast checks as you go (`docs/agents/environments.md`, "Checks"), and `./wf check` before the done line.
4. **Delete** what the ticket's `Removes:` line names, and say so in the report.
5. **Commit** to the current branch, with the ticket file finished as the card says.
6. **Review** with the code-review skill (`.agents/skills/code-review/SKILL.md`) against the branch this one was cut from, on the rows the card names; its standards sources are the files `docs/agents/standards.md` lists. When the card says the chief of staff starts your reviews, stop at the done line and wait for them. Fix the spec findings and clear bugs, and commit the fixes; list the judgement-call smells you leave under the ticket's `## Comments`. A finding that cites a written rule is a fix or a question for the user, never a judgement call. A reviewer that refuses the check-off: `docs/agents/models.md`, "A review that refuses".

- **Keep the context lean.** Runtime checks and any wide code search go to a subagent that reports back in a few lines. A harness without subagents starts a separate agent process (the Runtime check and Researcher cards in `docs/agents/roles/`), or searches itself and keeps only what it needs.
- **A design choice** the ticket leaves open: apply the product-question test (`docs/agents/workflow.md`). When it fails, decide from the closest existing pattern and log one `Decided without the user:` line under `## Comments`. A question you leave in any ticket is an `Open question (user):` line (`docs/agents/issue-tracker.md`).
