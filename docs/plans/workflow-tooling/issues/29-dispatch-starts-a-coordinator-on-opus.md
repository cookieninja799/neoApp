# 29: `./wf dispatch coordinator` starts a coordinator on Opus or stronger, in the first tab

Parent spec: [../spec.md](../spec.md). Filed 2026-12-11 on the user's "yes file the coordinator role ticket for dispatch", offered as: "`./wf dispatch` has no coordinator role, so every coordinator is still started by hand with herdr commands. Adding a coordinator role to dispatch would remove the hand-start step."

## What to build

On 2026-12-11 a subagent starting `mac-coord2` on the Mac ran `./wf dispatch`, got "Roles: builder, runtime-check, standards-review, spec-review, researcher", and fell back to `herdr tab create`, `herdr agent start mac-coord2 --kind claude -- --model opus` and `herdr agent prompt`. Every earlier coordinator (pc-coord1 to pc-coord9, mac-coord1) was started the same way. The user's grant of 2026-12-08 ([permissions.md](../../../agents/permissions.md), "A coordinator on the main PC takes over when a chief-of-staff session ends, on Opus or above") says a coordinator runs on Claude Opus or stronger, never Sonnet or Haiku. A hand start skips what dispatch gives: the pane label, the model flag, trust-dialog handling, the capacity and balance checks, and the pane environment (`PANE_ENV` in `.agents/workflow/dispatch-core.ts`, added 2026-12-11).

**Overlap with ticket 05.** Ticket 05 (`ready-for-agent`, not built) adds a local `coordinator` row on Sonnet at `supervised` and puts `coordinator` in `ROLE_NAMES` and `DISPATCH_ROLES`. The 2026-12-08 grant overrides its Sonnet choice. This ticket takes over 05's row and role list with Opus; 05's other parts (the report path in the opening prompt, item 3) stay 05's unless the user says to fold them in. See the comment below.

What to change:

1. **The row.** `docs/agents/assignment.json` has no local `coordinator` row (only the routine context has one; locally `chief-of-staff` "also coordinates"). Add `contexts.local.coordinator` with a `claude` row on `opus` (or a stronger model), `effort` `default`, a `rung` and a `note`. The model and rung are the user's call (the Open question below); follow [models.md](../../../agents/models.md) (the swap checklist), and edit no other row or rung.
2. **The role.** `coordinator` joins `ROLE_NAMES` (`dispatch-core.ts`) and `DISPATCH_ROLES` (`assignment.ts`). `./wf dispatch coordinator <name> <brief>` starts the row in a labeled pane (`<name>: coordinator (<model>, <rung>)`) with the same capacity, provider-balance and trust-dialog handling and the same `PANE_ENV` as every other role.
3. **Placement.** A coordinator goes in the first tab, beside the chief of staff, not in a lane: `--lane` is refused for it, as it is for any role but `builder` (the refusal message at `dispatch-core.ts` already names the chiefs' tab).
4. **Opus or stronger, enforced.** Dispatch refuses a `coordinator` start whose row, or whose `--row` / `--model` override, resolves to a model below Opus (Sonnet, Haiku, Gemini, Grok), naming the grant. Opus and `claude-fable-5-2` pass. The harness gets an explicit `--model` through `harnessStartArgs`, so a hand start's `-- --model opus` is no longer typed.
5. **Docs.** `./wf dispatch --help` lists `coordinator` and says the Opus-or-stronger rule; `docs/agents/herdr.md` says a coordinator is started with `./wf dispatch coordinator`, not with `herdr agent start`. Do not edit the coordinator card (ticket 15 does).
6. **Tests first, seen failing**, in `.agents/workflow/tests/assignment.test.ts` and `dispatch.test.ts`: the loader accepts the row and refuses one with no `rung`; `dispatchRoleRows` includes `coordinator`; a fake-runner dispatch of `coordinator` runs `herdr agent start --kind claude` with `--model opus`, labels the pane with role, model and rung, and passes `PANE_ENV`; `--lane A` is refused; `--model sonnet` and `--model haiku` are refused with the grant named; a `builder` dispatch is unchanged; `--help` lists the role.

**Blocked by:** None.

**Stops at:** None.

**Where:** local

Any machine: the tests run anywhere; the real run needs a machine whose repo root trusts Claude Code.

**Removes:** The hand start (`herdr tab create`, `herdr agent start`, `herdr agent prompt`) as the way to start a coordinator.

**Size:** M.

**Status:** ready-for-agent

- [ ] Tests first, seen failing: the cases in (6).
- [ ] `./wf dispatch --help` lists `coordinator` and the Opus-or-stronger rule; `docs/agents/herdr.md` names the command.
- [ ] Run for real, in a throwaway worktree: `./wf dispatch coordinator probe <a one-line brief> --cwd <worktree>`; the JSON status is `prompted`, `herdr agent get probe` shows a `claude` agent on Opus, and the pane label reads `probe: coordinator (<model>, <rung>)`. Close the pane afterwards.
- [ ] `./wf check` passes, and the workflow tests pass (`./wf selftest`).

## Comments

- Decided (user, 2026-12-11): the local `coordinator` row is Claude Opus, effort `default`, rung `supervised` (it takes a ticket to ready to land and stops; the chief of staff lands). The user answered "yes to all three" (permissions.md, "A local coordinator row, and workflow-tooling 29 to the Mac"). The row now exists in `docs/agents/assignment.json` (`contexts.local.coordinator`), so item 1 is done: the Builder checks it, adds no second row, and drops the "row" parts of the tests that would duplicate it. The Builder is a Sonnet builder (permissions.md, 2026-12-11: Sonnet builds well-specified smaller tickets).
- Decided (chief of staff, 2026-12-11): ticket 05 is `wontfix`, folded into 29, on the user's "yes to all three". 05's report-path sentence (05, item 3) is not carried over; file it separately if wanted. No collision on `ROLE_NAMES` remains.
