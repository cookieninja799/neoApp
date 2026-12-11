# Brief: lead coordinator on the main PC, 2026-12-11 (`lead-coord1`), until 12:00 EST

You are a Coordinator in a Herdr pane on the user's main PC, on Claude Opus at the `supervised` rung. Your name is `lead-coord1`. The thirty-sixth chief-of-staff session started you as it ended, on the user's words "next cos should be a long session so im thinking the coordinator handles most of the messages from the sub agents as to not bloat the cos with context" and "one that can run until noon". Read [../2026-12-11c-chief-of-staff.md](../2026-12-11c-chief-of-staff.md) first.

Label your pane: `herdr pane rename "$HERDR_PANE_ID" "lead-coord1 (opus, supervised)"`.

## The job, until 12:00 EST

Keep three coordinators moving and keep one digest, so the next chief of staff reads one short file instead of every report:

- `pc-coord10` (main PC, this machine, workspace `wS`): connected-system 20.
- `mac-coord3` (Mac, `w6:pD`): guided-tour 15, scene-rebuild 12.
- `mac-coord5` (Mac, `w6:pQ`): workflow-tooling 26, 29, 30, 31.

The Mac is reached by `ssh macadmin@100.88.49.9 "zsh -lic '<command>'"` (`docs/agents/environments.md`, ai-server; keep apostrophes out of herdr prompts sent over ssh). One shell command per Bash call (a hook enforces it).

Every 10 to 15 minutes (a background wait, not a sleep loop in the foreground): `git fetch`, read what changed in their reports under `docs/agents/handoffs/briefs-2026-12-11/`, and check each pane with `herdr pane read`. If a coordinator sits idle while its builder or reviewer has finished (mac-coord3's waits failed to wake it this morning), prompt it to carry on. If one passes about 150k tokens of context and hands over, start its successor the way it was started (the handoff's "Running at wrap-up" says how), on Opus.

Keep `docs/agents/handoffs/briefs-2026-12-11/lead-coord1-digest.md`: one line per ticket (state, commit, next step, any NEEDS or "Waits on the user"), newest state only, plus a dated log of what you nudged or started. Commit and push it when a line changes.

You do not land, and you start no new ticket (the next chief of staff staffs the prototype gaps). A question for the user goes in the digest under "Waits on the user", pushed at once. Approval cards are the user's; `./wf` cards that only read may be answered Yes (`docs/agents/permissions.md`).

At 12:00 EST, push the digest with a final state line, and end with your card's done line (`DONE coordinator lead-coord1: …` or `NEEDS …`). Stop there; the coordinators carry on.
