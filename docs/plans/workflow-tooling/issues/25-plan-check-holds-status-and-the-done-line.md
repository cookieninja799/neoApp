# 25: The checks hold a built ticket's Status, its boxes, its runtime-check evidence and the done line

Parent spec: [../spec.md](../spec.md). From the context audit's scorecard, "To do from this result" item 1 ([scorecard.md](../../../research/2026-12-10-context-audit/scorecard.md)). Filed 2026-12-11 on the user's "yes file them and send them to the mac".

## What to build

The scorecard found that builders did the code equally well with or without the builder-facing prose, but did not score the things the builder card asks for beyond code: the ticket's Status and boxes, a runtime check with evidence, the done line. Those should be checks, so the prose that asks for them can go (ticket 26).

Part of this landed already: branch `context-checks` landed on `master` at `d9582c5` (2026-12-10, its branch and worktree removed). Its plan-check rules, in `.agents/workflow/plan-check.ts`, are `runtime-check-without-evidence` (a ticked Runtime check box must name a `runtime-checks/` path that exists) and `done-with-open-boxes` (a `done` ticket has no unticked acceptance box), with a grandfather list for tickets landed before the rule. Status words are already held (`unknown-status`, `status-mismatch`, `open-question-not-needs-info`). Build on those commits; do not redo them.

What is still missing:

1. **Status at landing.** Nothing stops a ticket branch from landing while its ticket still says `ready-for-agent`, or while its boxes are open. Recommended: `./wf land <branch>` (and `--dry-run`) finds the ticket the branch builds (from its commit prefix `<Plan> NN:` or the branch name `<plan>-NN`) and refuses when that ticket's `**Status:**` on the branch is not `done …`, naming the ticket and the line. The `done-with-open-boxes` rule then covers the boxes. A branch that builds no ticket (a chore with no ticket file, a docs commit) lands as today.
2. **A `done` Status that names a commit.** Recommended: plan-check flags a `done (…, merged to master as <sha>)` whose sha is not on `master` (the caller passes the known commits, as it passes origin's branches for `gone-branch`).
3. **The done line, if feasible.** The handoff lint already requires the done line in chief-of-staff handoffs. Recommended: the same lint covers coordinator reports (`docs/agents/handoffs/briefs-*/<name>-report.md` and `reports-*/<name>.md`): the last non-empty line is a done line as `docs/agents/roles/README.md` defines it (`DONE|NEEDS <role> <name>: …`). A builder's done line lives in its pane, not a file, so it is not checked here; say so in the report. If this part turns out to need a design call the code does not settle, log it as `Decided without the user:` or leave it for a follow-up ticket and say why.

Files: `.agents/workflow/plan-check.ts`, `land-decision.ts` / `land.mjs`, `agent-files-check.ts` (handoff lint), their tests under `.agents/workflow/tests/`.

**Blocked by:** None.

**Stops at:** None.

**Where:** local (ai-server).

**Removes:** Nothing in this ticket; ticket 26 removes the prose these checks replace.

**Size:** M.

**Status:** done (2026-12-11, on branch workflow-tooling-25, not merged)

- [x] Tests first, seen failing: `./wf land --dry-run` on a fixture branch whose ticket says `ready-for-agent` is refused with the ticket path and line; the same branch with `**Status:** done …` and every box ticked passes; a branch that names no ticket passes as today.
- [x] Tests first, seen failing: plan-check flags a `done (…, merged to master as <sha>)` whose sha is not among the commits passed in, and passes one that is; existing done tickets on `master` either pass or are grandfathered by name with the date.
- [x] The done-line lint covers coordinator reports, with a test for a report that ends without one, or the ticket's Comments say why it was left out.
- [x] `./wf check` passes on the branch, and `./wf check:plans` on `master`'s plans reports no new finding. (Every step but `build`, which fails the same way on `master` on the Mac mini: see Comments.)

## Comments

Built 2026-12-11 by `wt25` (Opus, Mac mini).

- **Status at landing.** `./wf land <branch>` (and `--dry-run`) finds the tickets the branch builds: its name `<plan>-NN`, and each commit to land whose subject starts `<Plan> NN:`, unless every file that commit lists is under `docs/` (`Guided tour 04:` is `guided-tour`). It reads each ticket file as it is on the branch and refuses unless its Status is `done`, naming `<path>:<line>` and the Status line. A plan or ticket file that isn't there is no ticket, so a chore or docs branch lands as before. The boxes stay with `done-with-open-boxes`, which the land's `./wf check` runs. `ticketRefs`, `ticketFileFor`, `ticketNotDoneRefusal` in `land-decision.ts`; `ticketStatusLine` in `plan-check.ts`.
- **A done Status names a commit.** New plan-check kind `done-commit-not-on-trunk`: a `done` Status that says `merged to <trunk> as <sha>` or `landed on <trunk> at <sha>` (backticks or not, several shas with `,` and `and`) must name commits that are on `origin/<trunk>` as last fetched. `check-plans.mjs` passes them in (`trunkCommits` in `plan-files.mjs`); without them (pre-commit, plan:next) the rule is skipped, as `gone-branch` is. All 35 shas in master's done tickets are on `origin/master`, so nothing is grandfathered.
- **Coordinator reports.** New agents-check kind `report-done-line`: `briefs-<date>/<name>-report.md` and `reports-<date>/<name>.md` end with a done line, from `reportLintFrom` in `config.json`. A builder's done line is in its pane, not a file, so it isn't checked.
- Decided without the user: coordinator reports are linted from 2026-12-12 (`reportLintFrom`), not from the handoff lint's date. Only one report on master ends with a done line, and the agents check refuses every commit repo-wide on a finding, so an earlier date would block the coordinators running today (mac-coord1, mac-coord2, pc-coord9) until they edited their reports. The closest pattern is `handoffLintFrom`. A report is dated by its folder, not by when it was last written: a report in `briefs-2026-12-11/` or earlier is never linted, even when its coordinator runs past the 12th and keeps committing it. A report in a folder dated 2026-12-12 or later ends with a done line on every commit, as a chief-of-staff handoff already does: a coordinator still running writes `DONE coordinator <name>: <where things stand>` or `NEEDS …`.
- Fix round 1: the land's ticket lookup skips a ticket only when git confirms its plan's issues folder, or the ticket's file in it, is not on the branch, and then prints a `ticket:` line saying so. A failed lookup, or an empty listing of a folder git says is there, stops the land.
- Decided without the user (fix round 1, corrected in fix round 2): a `<Plan> NN:` commit subject names a ticket unless every file that commit lists is under `docs/`. A commit that changes only `docs/` (filing a ticket, as `785a150`; recording the user's answer, as `6ef69f0`; ticket notes) is a docs commit, and the ticket says a docs commit lands as today. I judged each commit by itself rather than the whole branch: on a branch that changes code under another ticket's prefix, a docs-only commit naming a third ticket shouldn't make the branch build that ticket. What this lets through: a ticket whose whole build is in `docs/`, on a branch not named `<plan>-NN`, lands whatever its Status says (`Workflow tooling 26: trim the builder card`, changing only `docs/agents/roles/builder.md`, on a branch `trim-prose`, lands while 26 says `ready-for-agent`). The branch name `<plan>-NN` counts whatever the commits change, so the usual docs-only build, on `workflow-tooling-26`, is still caught. A commit whose file listing comes back empty is not docs-only: its subject counts. Paths are read with `git diff-tree -z`, so a non-ASCII path under `docs/` is not quoted out of it.
- The kit copy under `.agents/skills/workflow-setup/kit/` is left as shipped (an upstream skill).
- `./wf check` on the branch: plans, agents, typecheck, lint and test (72 files, 824 tests) pass. `build` fails: Turbopack loads `next` from `~/projects/neoApp/node_modules` and can't find `next/package.json` from this worktree's root. `./wf baseline -- npm run build` fails the same way on `master` (926cf61), and this ticket changes nothing the build reads (`.agents/` and `docs/` only). The build step still has to pass on a machine where it works. The land's own `./wf check` does that.
- `./wf check:plans --baseline origin/master`: `Plans OK`, with no "already on" findings, so the new rules find nothing in `master`'s plans either.
- `./wf selftest`: the 3 tests that fail here (`context-size.test.ts` twice, on the `.claude/settings.json` rules; `h2h-judge.test.ts` on `/private/var` against `/var`) fail the same way on `master` (`./wf baseline -- ./wf selftest`). This ticket didn't touch them.
