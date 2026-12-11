# 05: A local `coordinator` row, and `./wf dispatch coordinator` starts one in its own pane

Parent spec: [../spec.md](../spec.md).

## What to build

The user asked on 2026-12-06 for coordinators in their own session (spec, "Problem Statement"), and said yes to a new local `coordinator` Assignment row when they chose "Both: commands plus a short skill". Today the Assignment has a `coordinator` row only in the routine context, and `./wf dispatch` starts only `builder`, `runtime-check`, `standards-review`, `spec-review` and `researcher` (`ROLE_NAMES` in `.agents/workflow/dispatch-core.ts`, `DISPATCH_ROLES` in `.agents/workflow/assignment.ts`). A chief of staff past the smart zone has to hand over, and the coordinator subagents it holds die with it.

What to change:

1. **The row.** Add `contexts.local.coordinator` to `docs/agents/assignment.json` with one row: harness `claude`, model `sonnet`, effort `default`, rung `supervised`, a `note` saying what it does ("Drives one ticket in its own Herdr pane in the ticket's worktree: starts reviews, checks, writes its report, prepares the landing; the chief of staff lands"). Follow [models.md](../../../agents/models.md) ("The starting Assignment", the swap checklist): the loader must accept it, and `./wf check:agents` must pass (the coordinator card already exists; do not edit it, ticket 15 does). Do not edit any other row or any rung.
2. **Dispatch.** `coordinator` joins `ROLE_NAMES` (`dispatch-core.ts`) and `DISPATCH_ROLES` (`assignment.ts`; the comment there says why the list is repeated). `./wf dispatch coordinator <name> <brief> --cwd <dir>` starts the row in a labeled pane exactly as it starts a reviewer today (the pane's tab is ticket 06's); `--help` lists the role.
3. **The report path in the opening prompt.** For `coordinator` only, the prompt dispatch sends (`composeBrief`) adds one sentence: write your report to `docs/agents/handoffs/reports-<YYYY-MM-DD>/<name>.md` in your working directory, commit it there, and end it with your done line (shape: the spec's "The report"). The date is dispatch's clock. Other roles' prompts do not change.
4. Tests, in `.agents/workflow/tests/assignment.test.ts` and `dispatch.test.ts`, seen failing first: the loader accepts the row and refuses one with no `rung`; `dispatchRoleRows` includes `coordinator`; a fake-runner dispatch of `coordinator` runs `herdr agent start --kind claude` on `sonnet`, labels the pane with role `coordinator`, model and rung, and sends a prompt that names the report path with the name and date; a `builder` dispatch's prompt has no report path.

**Blocked by:** None.

**Stops at:** None.

**Where:** local (desktop-2o35kmv). The tests run anywhere; the real run needs a machine whose repo root trusts Claude Code.

**Removes:** Nothing.

**Status:** wontfix

- [ ] Tests first, seen failing: the four cases in (4).
- [ ] `./wf dispatch --help` lists `coordinator` in its roles.
- [ ] Run for real on the main PC, in a throwaway worktree: `./wf dispatch coordinator probe <a one-line brief> --cwd <worktree> --model sonnet`; the JSON status is `prompted`, `herdr agent get probe` shows a `claude` agent, the pane label reads `probe: coordinator (sonnet, supervised)`, and the pane's first prompt names `docs/agents/handoffs/reports-<today>/probe.md`. Close the pane afterwards.
- [ ] `./wf check` passes (plans, agents, typecheck, lint, test, build), and the workflow tests pass (`./wf selftest`).

## Comments

- Answered (user, 2026-12-06): recommendation accepted, Claude Sonnet at the supervised rung. Question was: (2026-12-06, from filing this plan) Which model and rung should the local coordinator row start on? The row you approved is built on the recommended default below until you answer. Recommended: Claude Sonnet at the supervised rung (it may drive a ticket, start reviews and prepare the landing; the chief of staff lands). Compared, as [models.md](../../../agents/models.md) and the trust ladder ask:
  - **Claude Sonnet, supervised (recommended).** What it replaces: the in-session coordinator subagents of 2026-12-06, which ran on Sonnet and drove builders, checks and reviews to done lines. Cost: the cheaper Claude row, in a pane the user can watch. Risk: it has not run as a pane before, so it earns a rung from its tally; supervised means it never lands on its own. The harness has the hooks this repo relies on (command shape, subagent model).
  - **Claude Opus, standard.** Stronger on judgment calls (what a review finding means, when a landing is unsafe) and could land reviewed work itself. Cost: the most expensive row, on a job that is mostly waiting and reading. It starts a rung above where a new row enters ([wiki/trust-ladder.md](../../../agents/wiki/trust-ladder.md): a new harness or row enters low), so it needs your word on the rung too.
  - **agy `gemini-4-neon-medium`, supervised.** Builds and reviews then sit on the other provider from the Claude chief of staff, and it spends Google quota instead of Anthropic's. But nobody has watched it coordinate: it was a builder and reviewer, and its prompts have come back `unconfirmed` at an empty prompt today (ticket 11). Not recommended for a first row.
  - **Claude Haiku.** Cheapest; reads and drives a pane, but a coordinator reads review findings and decides, which the Assignment gives Haiku only for simple reviews. Not recommended.
  There is no head-to-head trial: the incumbent is the chief of staff coordinating in its own session. The trial rule in [workflow.md](../../../agents/workflow.md) ("Decided") is for replacing a row; this adds one. The first three tickets a coordinator drives go in the tally; promote to standard after they land clean.
- 2026-12-11, chief of staff: `wontfix`, folded into 29. The user, asked whether to mark it wontfix: "yes to all three". It asked for a Sonnet coordinator; coordinators run on Opus or stronger (permissions.md, 2026-12-08).
