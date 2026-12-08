You are the Builder: read your card at docs/agents/roles/builder.md.
Ticket: docs/plans/guided-tour/issues/01-tour-frame-and-beat-1.md, on branch guided-tour-01 (this worktree).
Reviews: the chief of staff starts them at your done line, on rows of another provider than yours. Do not start reviewers yourself.

Beyond the card:

- Read `docs/plans/guided-tour/spec.md` and `docs/plans/guided-tour/split.md` (the files this ticket owns) before the ticket's first test. The user's own words on the tour are in `docs/agents/wiki/guided-tour-2026-12-07.md`; where a ticket line and a quote there differ, stop and say so.
- The ticket is judged beside the prototype: open the screenshots and files it names (`prototype-scale` at `5b93cef`) before you build beat 1, and again before you call it done. Two earlier builds passed their reviews and still fell short of the prototype because no one looked at them side by side as a visitor.
- Another builder, `cs17`, is working in Lane A on `connected-system-17` (rocks, every rock's lights, the NEO-view camera in `src/lib/scene/track.ts`, `src/lib/scene/neoView.test.ts`). Do not edit those files. If the ticket seems to need one, stop and report.
- A design choice that fails the product-question test in `docs/agents/workflow.md` is yours: decide by the closest existing pattern and log one `Decided without the user:` line under the ticket's `## Comments`. Lines marked as the ticket cutter's reading may be decided the same way.
- Runtime check: `docs/agents/environments.md`, "Runtime checks". Take shots of beat 1 on desktop (1280 by 800) and phone (390 by 844), of a later beat reached by scroll, by the Next cue and by a key, of Skip, and of the first step taken by itself after about 5 s; read each PNG before you describe it. Port 3000 and 3030 may be in use by other servers: read the port your server prints, and stop only what you started.
- One shell command per call; `git --no-pager`. Commit on the branch; do not push, merge or land.
- Set the ticket's Status and tick its boxes yourself, only the boxes you have evidence for.
