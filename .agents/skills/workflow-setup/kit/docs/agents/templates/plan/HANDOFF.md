# Handoff: <plan>, one ticket per scheduled run

For a Coordinator, when [../QUEUE.md](../QUEUE.md) sends it here. A routine run is a fresh session that does **at most one ticket**, then exits. Copy this file to `docs/plans/<plan>/HANDOFF.md` and fill in the `<…>`.

- Spec and ticket table: [spec.md](spec.md); tickets: `issues/NN-*.md`.
- Read as needed: `AGENTS.md`, `GLOSSARY.md`, `docs/agents/*.md`, <the ADRs and standards this plan touches>.

## Setup

- <how to install dependencies in a fresh checkout>
- Checks: `./wf check`. <what this environment cannot do: no browser, no device, no secrets>

## Each run

1. Start from a fresh `{{TRUNK}}` ([QUEUE.md](../QUEUE.md), "Every run", 0).
2. **Is anything waiting on the user?** If a branch `<plan>-NN` exists on `origin` that isn't merged into `{{TRUNK}}` (a branch whose ticket is `done` on `{{TRUNK}}` is merged, not waiting), read that ticket **on the branch**. If its status there is `ready-for-agent` (the user answered under its Comments), this run's ticket is that one: continue the branch (step 4), then step 5. Otherwise re-send its question (step 6) and continue down [../QUEUE.md](../QUEUE.md) as it says for a plan waiting on the user. A `needs-info` ticket doesn't stop the run: skip it.
3. **Pick the ticket:** `./wf plan:next` names it: the first in the spec's table whose status is `ready-for-agent`, whose blockers are all `done`, and whose `Where:` this run can build. If there is none, this plan has nothing to do: go back to [../QUEUE.md](../QUEUE.md) and continue with the next plan in the same run.
4. **Build it:** create branch `<plan>-NN` from `{{TRUNK}}`. Start one Builder on the Assignment's `builder` row for this context: "You are the Builder: read your card at `docs/agents/roles/builder.md`. Implement `docs/plans/<plan>/issues/NN-*.md` on the current branch, following `.agents/skills/implement-ticket/SKILL.md` (read it first)." Don't paste the ticket into the brief. Reviews as [models.md](../../agents/models.md) says (never on the builder's model). Then run `./wf check` yourself.
5. **Landing:** land with `./wf land <plan>-NN` **without asking** when your own `./wf check` passes, the review ran with its spec findings and clear bugs fixed, the ticket's new test failed on `{{TRUNK}}` and passes on the branch, the ticket is not a one-way door ([merge-danger.md](../../agents/merge-danger.md)), and the ticket's `**Status:**` line and its table row say `done`. Never force-push.
   **If it isn't clean** (a product question, a one-way door, or a check that won't pass after one honest fix attempt): commit and push the branch as it is, set the ticket to `needs-info`, and write an `Open question (user):` line under its `## Comments` with your recommended answer.
6. **Report every run that builds or waits:** append a dated entry to `docs/plans/<plan>/RUNS.md` (create it if missing): ticket, outcome, commit, test counts, the "Models:" line, what was removed, anything left open, with Evidence and Merge danger as [merge-danger.md](../../agents/merge-danger.md) says; commit and push it to `{{TRUNK}}` with `./wf push`. Then send one short notification with the outcome.
7. Exit. Never start a second ticket in the same run.

## Notes per ticket

- <NN: anything a run must know that the ticket does not say>
