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

**Status:** ready-for-agent

- [ ] Tests first, seen failing: `./wf land --dry-run` on a fixture branch whose ticket says `ready-for-agent` is refused with the ticket path and line; the same branch with `**Status:** done …` and every box ticked passes; a branch that names no ticket passes as today.
- [ ] Tests first, seen failing: plan-check flags a `done (…, merged to master as <sha>)` whose sha is not among the commits passed in, and passes one that is; existing done tickets on `master` either pass or are grandfathered by name with the date.
- [ ] The done-line lint covers coordinator reports, with a test for a report that ends without one, or the ticket's Comments say why it was left out.
- [ ] `./wf check` passes on the branch, and `./wf check:plans` on `master`'s plans reports no new finding.

## Comments
