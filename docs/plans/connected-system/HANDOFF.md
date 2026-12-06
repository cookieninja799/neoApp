# Handoff: connected-system, one ticket per run

For a Coordinator, when [../QUEUE.md](../QUEUE.md) sends it here. A routine run is a fresh session that does **at most one ticket**, then exits.

- Spec and ticket table: [spec.md](spec.md); tickets: `issues/NN-*.md`. Waves, lanes and file ownership: [split.md](split.md). What this plan did to the scene-rebuild tickets: [overtakes.md](overtakes.md) (applied).
- Read as needed: `AGENTS.md`, `GLOSSARY.md`, `docs/VISION.md`, `docs/agents/*.md`, `docs/agents/wiki/scale-and-wow-factor.md`.

## Setup

- `./wf worktree:deps` in a worktree, or `npm install` in a fresh checkout. `.env.local` holds `NASA_API_KEY`.
- Checks: `./wf check`. Every open ticket here is `Where: local (desktop-2o35kmv)`: it needs a browser and a person's eye, so a routine run builds none of them and goes on down the queue.

## Each run

1. Start from a fresh `master` ([QUEUE.md](../QUEUE.md), "Every run", 0).
2. **Is anything waiting on the user?** If a branch `connected-system-NN` exists on `origin` that isn't merged into `master` (a branch whose ticket is `done` on `master` is merged, not waiting), read that ticket **on the branch**. If its status there is `ready-for-agent` (the user answered under its Comments), continue that branch (step 4), then step 5. Otherwise re-send its question (step 6) and continue down [../QUEUE.md](../QUEUE.md). A `needs-info` ticket doesn't stop the run: skip it.
3. **Pick the ticket:** `./wf plan:next` names it. Tickets in the same wave of [split.md](split.md) may run side by side in separate panes (the chief of staff dispatches them with `./wf dispatch`); a routine run takes one only if its `Where:` allows.
4. **Build it:** create branch `connected-system-NN` from `master`. Start one Builder on the Assignment's `builder` row for this context, with the brief in `docs/agents/handoffs/briefs-2026-12-06/build-csNN.md` where one exists. Reviews as [models.md](../../agents/models.md) says (never on the builder's model). Then run `./wf check` yourself.
5. **Landing:** land with `./wf land connected-system-NN` when your own `./wf check` passes, the reviews ran with their spec findings and clear bugs fixed, the ticket's new test failed on `master` and passes on the branch, the ticket is not a one-way door ([merge-danger.md](../../agents/merge-danger.md)), and the ticket's `**Status:**` line and its table row say `done`. Never force-push. If it isn't clean: commit and push the branch, set the ticket to `needs-info`, and write an `Open question (user):` line under its `## Comments` with your recommended answer.
6. **Report every run that builds or waits:** append a dated entry to `docs/plans/connected-system/RUNS.md` (the existing format), commit and push it with `./wf push`. Then send one short notification.
7. Exit. Never start a second ticket in the same run.

## Notes per ticket

- Commit messages start `Connected system NN: `.
- 04 is the risky one (log depth, precision, picking, phone frame rate). Nothing in waves 3 and 4 starts before it has landed.
- 05 creates the shared Scene state module and the HUD stubs that 06, 07 and 10 fill; those three edit none of 05's files.
- 07 fixes the NEO view pose in `track.ts` (the rock out of frame, a finding from ticket 02's review).
- 10 also waits on scene-rebuild 12 (the tier flags): build 12's tier function in wave 2.
- Trails (in 09) are drawn and the legend says their length is stretched; that is the user's decision (spec question 5).
