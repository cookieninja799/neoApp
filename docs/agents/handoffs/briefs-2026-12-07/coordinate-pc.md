# Brief: coordinator on the main PC, 2026-12-07

You are a Coordinator in a Herdr pane on the user's main PC, on Claude Sonnet at the `supervised` rung. Your name is `pc-coord3`. The chief of staff (thirteenth session, on the user's laptop, omarchy) started you and watches your pane and your report file. The user is away from the keyboard: on 2026-12-07 they said "can you start that now on the main pc i gotta drive home" to the plan below.

Label your pane first: `herdr pane rename "$HERDR_PANE_ID" "pc-coord3 (sonnet, supervised)"`.

## Read first, and nothing more until a step needs it

- `docs/agents/roles/coordinator.md`, and `docs/agents/herdr.md` ("Start an agent", "Watch", "Never").
- The "Final update" at the end of `docs/agents/handoffs/2026-12-06l-chief-of-staff.md`, and `docs/agents/handoffs/briefs-2026-12-06/pc-coord2-final.md`: the state you start from.
- The "Constraints" section of `docs/agents/handoffs/briefs-2026-12-06/coordinate-pc-night.md`: all of it applies to you (builder rows, capacity and never `--force`, approval cards are the user's, the panes that are yours, how to commit and push).
- Recipes that worked are in `docs/agents/handoffs/briefs-2026-12-06/pc-coord-report.md` (search for "Per-ticket landing recipe", the review dispatch, the baseline script). Search, do not read the file through.

Run `./wf preflight` and `./wf pull`. At 18:02 by this machine's clock the chief of staff saw: `master` at `7198259`, clean; one pane of this repo, `cs17` (`wK:p2M`, tab `wK:tV`, agy Neon, idle); worktrees `../neoApp-connected-system-17` (`7ecf302`) and `../neoApp-prototype-scale` (the user's, leave it); load 0.14, 14 GiB free.

## Keep your context small

The last coordinator filled 150k tokens in about 25 minutes, twice. Delegate every heavy read to a subagent of your own (`Agent` with `model: "haiku"` or `"sonnet"`, one narrow question, an answer of a few lines): a pane, a findings file, screenshots, a baseline's output, RUNS.md. Keep only the verdicts. Do not run a status monitor on panes (status flickers and each event costs a turn): one background `herdr agent wait <name>` per pane you start, then read the pane or the branch.

## The job

Nothing is covered for landing. Take each ticket below to **ready to land** and stop there: the chief of staff asks the user.

Ready to land means: both reviews on `master` with no blocking finding (a blocking finding goes back to the same builder, then a review of the fix commit), the branch rebased onto `master` through its builder with a green `./wf check`, the baseline seen, and the browser shots at 1280x800 and 390x844 opened and looked at by you or your subagent, not taken on the builder's word.

1. **Connected-system 17, fix round 2**, to the same builder: clear its input with ctrl+u, then `./wf dispatch --resume cs17 builder <brief> --model gemini-4-neon-medium`. The round's brief asks for three things:
   - The Potentially hazardous rock at a NEO view reads as a rock: craters visible, not murky dark brown with a thin rim. On 2026-12-06 at 22:42 the chief of staff opened `desktop-close-hazardous.png` and saw the murk; the builder's report had said otherwise.
   - The ruler shots are retaken at the real Today stop (40 million km), not at 12 s and 34 s of light travel, with the pulse glow readable. Findings: `review-cs17-spec-findings.md`, `rereview-cs17-spec-findings.md` and `review-cs17-standards-findings.md` in `briefs-2026-12-06/`.
   - The branch is rebased onto `master` (18 and 14 landed since; `RulerLayer.tsx` may conflict with 14).
   Then a spec review and a standards review of the fix commits on Claude review rows (the builder is on Neon, so not Hydrogen), in the builder's lane tab, panes labeled role, ticket, model. Before you call it ready, a subagent opens the hazardous-rock PNG and the ruler shots and answers: can you count craters; is the shot at Today.
2. **Connected-system 15 and 16**, each in its own lane (`--lane`), started one after the other, in parallel with 17. Check each ticket's "Blocked by" against `master` first. Pick each builder row by `docs/agents/models.md`, "Picking a local builder", and the user's standing pick of Opus for larger tickets (the Constraints section has both). Write the briefs from `docs/agents/roles/briefs/builder.md`. 15, 16 and 17 all touch the Scene: say in each brief which files the other lanes own. Ticket 16's `## Comments` carry the user's clutter screenshot and words: the brief points at them.
3. **Not to be started:** 19 (after 16 lands), 20 (after 17 lands), 21.

`./wf dispatch` opens reviewers in the coordinator's tab: move each into its builder's lane with `herdr pane move`.

## Your state file

Keep `docs/agents/handoffs/briefs-2026-12-07/pc-coord3-report.md`, committed and pushed at every change of state: one row per ticket (built at, reviews, ready to land or what blocks it), what waits on the user (what you checked and when, by `date`), what you decided without the user, friction with exact errors, the models that ran. Past about 150k tokens, write a hand-over section at the top at the next clean point, commit, push, and stop with your card's done line.
