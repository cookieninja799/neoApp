# 18: Dispatch sees which provider carries the load, and refuses to pile more on the heaviest

Parent spec: [../spec.md](../spec.md).

## What to build

The class: staffing drifted onto one provider and nothing noticed. On 2026-12-07 at about 19:37 EST the main PC ran builders `cs15`, `cs16` and `proto-hud` on Claude Opus, a researcher on Claude Haiku and a coordinator on Claude Sonnet, against one Antigravity Neon builder, under a chief of staff on Claude Fable. Each start followed a rule on its own; no step looked at the total. The user's words and the history: [wiki/provider-balance-2026-12-07.md](../../../agents/wiki/provider-balance-2026-12-07.md).

The user, 2026-12-07, between 19:41 and 19:44 EST: "There should be a way you should be able to recognize that the load between all these providers is not proportional and we're burning through one more than the other. Maybe we can come up with some sort of check or some sort of safeguard for this."

What to build:

1. **A pure module** `.agents/workflow/balance-core.ts`: from this repo's running agent panes (harness, model, role, state) and the Assignment, the load each provider carries. A pane's load is its model's weight: a `loadWeights` map in `assignment.json`, keyed by model slug, default 1 (starting values, the chief of staff's guess for the user to change: `haiku` 1, `gemini-4-hydrogen-low` 1, `gemini-4-hydrogen-medium` 2, `gemini-4-neon-low` 2, `sonnet` 3, `gemini-4-neon-medium` 3, `grok-4.7` 3, `opus` 5, `claude-fable-5-2` 8). The provider comes from the harness and model as the loader already derives it for the `reviews` check (`assignment.ts`): reuse that. An agent whose pane shows a done line, or that is idle with no brief running, still counts while its pane is open only if the builder finds no cheap way to tell; say which in Comments.
2. **The command** `./wf balance [--json]`: one line per provider with its agents (role, name, model), its weighted load and its share, and one line naming the heaviest provider and whether the next start of each role should go elsewhere. It reads only. Register it in `cli.mjs`.
3. **The safeguard in dispatch.** Before it makes a worktree or a pane, `./wf dispatch` computes the balance. It refuses with status `balance`, exit non-zero, and makes nothing, when all of these hold: the row it would start is on the provider with the largest share; that share, counting the new agent, is over the limit (`balance.maxShare` in `.agents/workflow/config.json`, start at 0.6); at least `balance.minAgents` (start at 3) agents are running; and the role has another row on a lighter provider that may take the work. "May take the work" is pure and tested: a review row whose `reviews` list holds the builder's provider (dispatch must be told the builder's provider for a review: a flag, or read from the lane; the builder chooses), a row whose `when` does not say it is out of usage, never a `userPick` row. The refusal prints the numbers and the exact `--row` or `--model` that would pass. When `herdr pane list` fails, dispatch warns on stderr and starts rather than refusing, so a broken read does not stop all work.
4. **The override:** `--balance-ok "<reason>"` starts anyway and prints the reason in the JSON, so the session's handoff can log it as a judgment call. `--force` does not bypass `balance`.
5. **The rule in prose**, where a chief of staff and a coordinator read it ([models.md](../../../agents/models.md), "Picking a local builder"): run `./wf balance` before staffing a batch; a `balance` refusal is followed, not forced, unless the ticket needs the heavier row (a one-way door), and that reason goes in `--balance-ok`.

Known gaps, to say in the command's output or in Comments, not to solve here: headless reviewers and a harness's own subagents are not panes and are not counted; panes on the other machine are not counted (a chief of staff on `omarchy` staffing the main PC runs `./wf balance` there over ssh); the count is agents weighted by model, not tokens, because no harness here prints usage without a person ([`./wf usage`](../../../../.agents/workflow/usage.mjs) says so for `claude` and `agy`); when `herdr pane list` fails, dispatch warns on stderr and starts (fail-open) rather than refusing.

Share what ticket 07's `panes-core.ts` reads if it has landed; if not, read `herdr pane list` for this repo's workspace as dispatch resolves it and say so in Comments so the two can be unified.

**Blocked by:** None.

**Stops at:** None.

**Where:** local.

**Removes:** Nothing.

**Status:** done (2026-12-07, merged to master as e4d4944, 5729160 and 36b9a5d)

- [x] Tests first, seen failing (new `.agents/workflow/tests/balance.test.ts`, on captured `herdr pane list` output kept as a fixture): the 2026-12-07 main PC panes (three Opus builders, one Neon builder, a Haiku researcher, a Sonnet coordinator) give Anthropic the largest share; a fourth builder on the Opus row is refused and the refusal names the Neon row; the same start on the Neon row passes; a Claude review of a Neon build passes when the only lighter review row is on the builder's own provider; with fewer than `minAgents` running nothing is refused; `--balance-ok` passes and carries its reason; a pane in another repo's workspace is not counted.
- [x] `./wf balance` run for real in Herdr on either machine; paste the output in Comments.
- [x] `./wf help` lists `balance`; `./wf dispatch --help` names the `balance` status and `--balance-ok`.
- [x] `models.md` carries the rule in item 5. The loader accepts `loadWeights` and refuses a weight that is not a positive number.
- [x] `./wf check` passes, and `./wf selftest` passes.

## Comments

- 2026-12-07, 19:44 EST by omarchy's clock, chief of staff (fourteenth session): filed on the user's request quoted above. Decided without the user: the unit (agents weighted by model, not tokens), the starting weights, the 0.6 limit and the 3-agent floor. All four are data the user can change without code.
- 2026-12-07, builder (`wt18`, `gemini-4-neon-medium`):
  - **Open/idle panes:** All open agent panes in this repo's workspace count from `herdr pane list` alone (no per-pane `herdr pane read` to scan for a done line, which would add an IPC call per pane; idle panes such as `chief-of-staff` still carry active provider load while open).
  - **Ticket 07 (`panes-core.ts`):** Not yet landed, so `balance.mjs` and `dispatch.mjs` read `herdr pane list --workspace <id>` as dispatch resolves this repo's workspace; `parseHerdrPanes` / `extractAgentPanes` in `balance-core.ts` can be unified with `panes-core.ts` when ticket 07 lands.
  - Decided without the user: pass the builder's provider for a review dispatch via `--builder-provider <provider>` (rather than reading a lane), because review panes sit in the chiefs' tab rather than a builder lane tab.
  - Real `./wf balance` output on `omarchy`:
    ```
    anthropic: weight 8 (62%) — chief-of-staff (claude-fable-5-2)
    google: weight 5 (38%) — researcher perms (gemini-4-hydrogen-medium), builder wt18 (gemini-4-neon-medium)
    heaviest: anthropic (8/13, 62%) across 3 agents (limit 60%, min 3) | next start: builder: ok on default (gemini-4-neon-medium); standards-review: depends on --builder-provider (heaviest: anthropic); spec-review: depends on --builder-provider (heaviest: anthropic); researcher: steer elsewhere -> --row 1 (--model gemini-4-neon-medium, google)
    note: counts open agent panes in this repo workspace weighted by model (not tokens); headless reviewers, subagents, and other machines are not counted.
    ```
  - Note on `./wf selftest`: updated `context-size.test.ts` (own commit) to match `.claude/settings.json`'s `Agent` `PreToolUse` hook from ticket 03; `./wf selftest` now passes cleanly.
  - Fix round 2 (2026-12-07):
    - Decided without the user: when `herdr pane list` fails, dispatch warns on stderr and starts (does not refuse), because a broken read must not stop all work. Documented in item 3 and the known-gaps list above.
    - Review dispatch without `--builder-provider` now logs one line on stderr explaining that the balance check did not apply and why; covered by a new test in `balance.test.ts`.
  - Review notes (`claude` `haiku`, headless `--model haiku`, both axes in parallel):
    - Fixed: extracted duplicate `formatPct` helper in `balance-core.ts`; added stderr warning in `dispatch.mjs` when `herdr pane list` fails; added assertion that the suggested row passes `decideBalance` (any strictly lighter provider always passes condition 1).
    - Judgement-call smells left: `dispatch-core.ts` inlines `rowModel` and the 4-provider check because `dispatch-core.ts` only type-imports `assignment.ts`; `balance.mjs` `parseList` awaits unification with ticket 07's `panes-core.ts`; `AgentPane.label` and `RoleGuidance.suggestedRow/suggestedModel` are exposed in `--json` output.
