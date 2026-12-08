# Handoff: guided-tour, one ticket per run

For a Coordinator, when [../QUEUE.md](../QUEUE.md) sends it here. A routine run is a fresh session that does **at most one ticket**, then exits.

- Spec and ticket table: [spec.md](spec.md); tickets: `issues/NN-*.md`. Waves, lanes and file ownership: [split.md](split.md). What this plan overtakes in other plans (not applied): [overtakes.md](overtakes.md).
- Read as needed: `AGENTS.md`, `GLOSSARY.md`, `docs/VISION.md`, `docs/agents/*.md`, `docs/agents/wiki/guided-tour-2026-12-07.md`, `docs/agents/wiki/hud-at-the-right-moment-2026-12-07.md`, `docs/agents/wiki/prototype-audit-2026-12-07.md`.

## Setup

- `./wf worktree:deps` in a worktree, or `npm install` in a fresh checkout. `.env.local` holds `NASA_API_KEY`.
- Checks: `./wf check`. Every ticket here is `Where: local (desktop-2o35kmv)`: each is judged beside the first prototype's screenshots in a browser, so a routine run builds none of them and goes on down the queue.

## Each run

1. Start from a fresh `master` ([QUEUE.md](../QUEUE.md), "Every run", 0).
2. **Is anything waiting on the user?** If a branch `guided-tour-NN` exists on `origin` that isn't merged into `master` (a branch whose ticket is `done` on `master` is merged, not waiting), read that ticket **on the branch**. If its status there is `ready-for-agent` (the user answered under its Comments), continue that branch (step 4), then step 5. Otherwise re-send its question (step 6) and continue down [../QUEUE.md](../QUEUE.md). A `needs-info` ticket doesn't stop the run: skip it.
3. **Pick the ticket:** `./wf plan:next` names it. Tickets in the same wave of [split.md](split.md) may run side by side in separate panes (the chief of staff dispatches them with `./wf dispatch`); a routine run takes one only if its `Where:` allows.
4. **Build it:** create branch `guided-tour-NN` from `master`. Start one Builder on the Assignment's `builder` row for this context. Reviews as [models.md](../../agents/models.md) says (never on the builder's model); brief the spec review with the ticket's prototype screenshots, by path and commit, and the matching lines of `docs/research/2026-12-07-prototype-against-build/full-audit-check.md`. Then run `./wf check` yourself.
5. **Landing:** land with `./wf land guided-tour-NN` when your own `./wf check` passes, the reviews ran with their spec findings and clear bugs fixed, the ticket's new test failed on `master` and passes on the branch, the ticket is not a one-way door ([merge-danger.md](../../agents/merge-danger.md)), and the ticket's `**Status:**` line and its table row say `done`. Never force-push. If it isn't clean: commit and push the branch, set the ticket to `needs-info`, and write an `Open question (user):` line under its `## Comments` with your recommended answer.
6. **Report every run that builds or waits:** append a dated entry to `docs/plans/guided-tour/RUNS.md` (create it if missing; the format of `docs/plans/connected-system/RUNS.md`), commit and push it with `./wf push`. Then send one short notification.
7. Exit. Never start a second ticket in the same run.

## Notes per ticket

- Commit messages start `Guided tour NN: `.
- 01 is the seam every other ticket builds on; nothing in waves 2 and 3 starts before it lands.
- 04 and 05 wait for connected-system 17 to land (it is in a fix round on its own branch, on `RulerLayer.tsx`, the rock files and the NEO view camera in `track.ts`).
- 05 and connected-system 20 share files: never at the same time; 05 first.
- 03 needs the HUD prototype (branch `prototype-hud` at commit `3d1fd5d`), which was served from the main PC and is not on the laptop.
- The prototype is read with `git show prototype-scale:<path>`, never checked out in the shared checkout.
