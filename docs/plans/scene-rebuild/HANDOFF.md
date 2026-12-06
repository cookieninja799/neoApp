# Handoff: scene-rebuild, one ticket per run

For a Coordinator, when [../QUEUE.md](../QUEUE.md) sends it here. A routine run is a fresh session that does **at most one ticket**, then exits.

- Spec and ticket table: [spec.md](spec.md); tickets: `issues/NN-*.md`. The held additions are in [amped.md](amped.md) and have no ticket.
- Read as needed: `AGENTS.md`, `GLOSSARY.md`, `docs/VISION.md`, `docs/agents/*.md`, `docs/agents/wiki/scene-rebuild-decisions.md` (every user decision, dated).

## Setup

- `npm install` in a fresh checkout (or `./wf worktree:deps` in a worktree). Node 20.9 or newer; `.env.local` holds the NASA key (named `NEXT_PUBLIC_NASA_API_KEY` until ticket 04, `NASA_API_KEY` after).
- Checks: `./wf check`. A routine run has no browser and no key, so it can build only `Where: routine` tickets (02, 06); the rest are `local` and wait for a local session.

## Each run

1. Start from a fresh `master` ([QUEUE.md](../QUEUE.md), "Every run", 0).
2. **Is anything waiting on the user?** If a branch `scene-rebuild-NN` exists on `origin` that isn't merged into `master` (a branch whose ticket is `done` on `master` is merged, not waiting), read that ticket **on the branch**. If its status there is `ready-for-agent` (the user answered under its Comments), this run's ticket is that one: continue the branch (step 4), then step 5. Otherwise re-send its question (step 6) and continue down [../QUEUE.md](../QUEUE.md) as it says for a plan waiting on the user. A `needs-info` ticket doesn't stop the run: skip it.
3. **Pick the ticket:** `./wf plan:next` names it: the first in the spec's table whose status is `ready-for-agent`, whose blockers are all `done`, and whose `Where:` this run can build. If there is none, this plan has nothing to do: go back to [../QUEUE.md](../QUEUE.md) and continue with the next plan in the same run.
4. **Build it:** create branch `scene-rebuild-NN` from `master`. Start one Builder on the Assignment's `builder` row for this context: "You are the Builder: read your card at `docs/agents/roles/builder.md`. Implement `docs/plans/scene-rebuild/issues/NN-*.md` on the current branch, following `.agents/skills/implement-ticket/SKILL.md` (read it first)." Don't paste the ticket into the brief. Reviews as [models.md](../../agents/models.md) says (never on the builder's model). Then run `./wf check` yourself.
5. **Landing:** land with `./wf land scene-rebuild-NN` **without asking** when your own `./wf check` passes, the review ran with its spec findings and clear bugs fixed, the ticket's new test failed on `master` and passes on the branch, the ticket is not a one-way door ([merge-danger.md](../../agents/merge-danger.md)), and the ticket's `**Status:**` line and its table row say `done`. Never force-push.
   **If it isn't clean** (a product question, a one-way door, or a check that won't pass after one honest fix attempt): commit and push the branch as it is, set the ticket to `needs-info`, and write an `Open question (user):` line under its `## Comments` with your recommended answer.
6. **Report every run that builds or waits:** append a dated entry to `docs/plans/scene-rebuild/RUNS.md`: ticket, outcome, commit, test counts, the "Models:" line, what was removed, anything left open, with Evidence and Merge danger as [merge-danger.md](../../agents/merge-danger.md) says; commit and push it to `master` with `./wf push`. Then send one short notification with the outcome.
7. Exit. Never start a second ticket in the same run.

## Notes per ticket

- Commit messages start `Scene rebuild NN: ` (the plan's name, the ticket number).
- 04 is a one-way door (the key moves from client to server). It lands only with the user's yes, never on a routine run: stop at the done line and report. The user also has to put `NASA_API_KEY` in `.env.local`.
- 03 confirms the Close approach time fields against a real NeoWs response; 14 reads what 03 recorded.
- Order the user accepted (2026-12-06): 01; 02, 03, 08; 04 with 06 beside it; 05 and 07; 09, 10, 11, 12; the additions 13 to 18 and 20, with 19 after 13; then 21 last.
- Each addition (13 to 20) can be dropped alone; ticket 16 is what story 13's landmark comparison needs.
- Held additions 9 to 13 in amped.md get no ticket.
