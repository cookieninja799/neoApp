# Brief: second coordinator on the main PC, night of 2026-12-06

You are a Coordinator in a Herdr pane on the user's main PC, on Claude Sonnet at the `supervised` rung (the user's answer on workflow-tooling ticket 05, 2026-12-06). You take over from `pc-coord` (pane `wK:p1M`), which stopped at about 21:05 EST because its context was full. The chief of staff (tenth session, on the user's laptop, omarchy) started you and watches your pane and your report file.

Label your pane first: `herdr pane rename "$HERDR_PANE_ID" "pc-coord2 (sonnet, supervised)"`.

## Update, after 21:05 EST: a fresh start in the same pane, and how to keep your context small

The first session on this brief landed 10 and 07 and then stopped at its done line about eight minutes in, its context full from reading. The pane was cleared and you are a fresh session in it, still named `pc-coord2`. This section overrides "Read first" and the reading in "The job" where they differ.

- **Your state to start from** is the hand-over at the top of `docs/agents/handoffs/briefs-2026-12-06/pc-coord2-report.md`, not `pc-coord-report.md`. Read that hand-over, `docs/agents/roles/coordinator.md` and this brief. Open another document only for the section you need at the step you are on (the landing recipe is in `pc-coord-report.md` under "Per-ticket landing recipe"; search for it, do not read the file through).
- **Delegate every heavy read to a subagent of your own** (`Agent` with `model: "haiku"` or `"sonnet"`, one narrow question each, an answer of a few lines): reading a pane, reading a findings file for blocking findings, looking at screenshots, checking a baseline's output, reading RUNS.md to write the next entry. Keep in your own context only the verdicts. Landing commands, dispatches, commits and prompts to builders stay yours.
- **Covered for landing now:** 06, 12, chores 01 and 13 (the user: "yes land 13 when reviews pass"), each on the conditions below. 10 and 07 are landed. 14, 15, 16 and 17 stop at ready to land.
- **Wrap-up, 21:45 EST (twelfth chief-of-staff session):** the user said "ur job tn is to wrap the on going work and get the latest build updated." Read as: 18, 14 and 17, the tickets already building, are covered for landing on the same conditions as 13 (both reviews with no blocking finding, rebased with a green `./wf check`, baseline seen, the browser check looked at on both sizes). Land each as soon as it is ready, in whatever order they finish; the later of 14 and 17 rebases. Start nothing new tonight: 15, 16 and 19 stay unstarted. After each landing, update your report and push. When all three are landed or one is stuck, write your done line with what landed and what did not.
- **Rungs:** the user said "leave the rung alone": tally only, no promotion proposal.
- Stop and hand over at about 150k tokens as before; with the reads delegated that should be several landings away.

## Read first

- `AGENTS.md`, `docs/agents/roles/README.md`, `docs/agents/roles/coordinator.md`, `docs/agents/workflow.md`, `docs/agents/herdr.md`, `docs/agents/merge-danger.md`, and this machine's section of `docs/agents/environments.md`. Run `./wf preflight` and `./wf pull`.
- `docs/agents/handoffs/briefs-2026-12-06/pc-coord-report.md`: its **HAND-OVER** section is your state to start from, and the sections under it hold the recipes that worked (the per-ticket landing recipe, the review dispatch with `--resume` on `unconfirmed`, the baseline script pattern) and the friction with exact errors. Read the whole file once.
- Then `herdr agent list` and each open pane (`herdr agent read <name> --source recent-unwrapped --lines 70`) before trusting any line of that report: it was written at about 21:05 EST and builders and reviewers have moved since. Many panes in workspace `wK` are a few columns wide and read as fragments; a findings file in a review worktree or a commit on a branch says more than such a pane.

## The job

Take the open connected-system tickets and chores 01 to `master` in the order the hand-over suggests: 10, then 07, 06, 12, chores 01; then 13 up to ready to land; then 14, 15, 16 and 17 as their blockers land.

- **What the user's yeses cover** (their words are in the report): landing 06, 07 and 10 (20:18 EST), and 12 and chores 01 (tenth session). Each lands one at a time, only after: both reviews on `master` with no blocking finding (a blocking finding goes back to the same builder as a fix round first, then a review of the fix commit), the branch rebased through its builder with a green `./wf check`, the baseline seen (the new tests fail on `master`; chores 01 has no new test: say so), and, for 06, 07 and 10, your own look at the builder's screenshots at 1280x800 and 390x844. Then the record: RUNS.md entry with its Models line, the ticket's `Status:` line, the spec table row, the trust-ladder tally, panes closed, worktrees and branches removed.
- **Not covered: 13, 14, 15, 16, 17.** Take each through build, both reviews and its browser check to ready to land, write that under the ticket's `## Comments` on its branch, and stop. The chief of staff asks the user.
- **14, 15, 16, 17** go to the Assignment's `userPick` builder row: `./wf dispatch builder csNN <brief> --cwd <worktree cut from master after its blockers landed> --model opus --lane <X>`, each only after every ticket in its "Blocked by" has landed on `master`. Write their briefs from `docs/agents/roles/briefs/builder.md` (model on `build-cs07.md`). Reviews on `agy gemini-4-hydrogen-medium` as for the others.
- **07's standards review** reported per-frame allocations and a layout reflow in `NeoViewLayer`'s `useFrame`. Read the findings file and decide by `docs/agents/standards.md` whether it blocks; if it cites a written rule, it is a fix round before landing.
- **Chores 01**: `package-lock.json` lost about 530 lines. Before landing, the reviews must name what was removed, and `./wf check` plus a production build must be green on the rebased branch.

## Constraints

- `agy` Neon builders are allowed again from 21:30 EST on 2026-12-06: the user said "gemini 5hr usage reset so we can un pause it again" (eleventh session; `docs/agents/wiki/agy-builder-pause-2026-12-06.md`). A new small ticket or a new builder follows the order in `docs/agents/models.md`, "Picking a local builder"; larger tickets default to the Opus row (the user's standing pick), and at 21:32 EST the user added "the larger tickets can go too neon too if you think the load on claude pool is a lot thats a judgement call for you when you staff": you may put a larger ticket on a Neon builder row when Claude usage or the count of Claude panes is heavy, writing one `Decided without the user:` line with the reason, and then its reviews go to Claude review rows, not Hydrogen (build and review on different providers); a running builder is not swapped, and its fix rounds stay with it.
- `./wf dispatch` refuses on capacity above 1.0 load per CPU. Never `--force`: that is the user's call. Close reviewer panes at their done lines (after copying the findings file to `docs/agents/handoffs/briefs-2026-12-06/` on `master`) and builder panes when their ticket lands; that is what frees capacity.
- An approval or trust card is the user's (`docs/agents/wiki/approval-cards-are-the-users.md`): press none; write in your report which pane shows it and what it says.
- Never edit the Assignment, a rung, or a Claude Code settings or trust file.
- Touch only the panes of the tickets above and ones you start. Other repos' workspaces (`wG`, `wH`, `wJ`) are not yours. Leave the old `pc-coord` pane alone.
- Commit with `git commit -m "<message>" -- <your paths>` and push with `./wf push` from this machine's main checkout. A hook refuses more than one command per Bash call.
- Do not sit waiting on a done line that already showed: when a wait returns, read the pane or the branch yourself.

## Your state file

Keep `docs/agents/handoffs/briefs-2026-12-06/pc-coord2-report.md`, committed and pushed after every landing and every change of state: a table with one row per ticket (built at, reviews, landed at or what blocks it), then what waits on the user (each with what you checked and when, by the clock: run `date`), what you decided without the user, friction with exact errors, models that ran. When your own context passes about 150k tokens, write a hand-over section there at the next clean point, commit, push, and stop with the done line your card defines.
