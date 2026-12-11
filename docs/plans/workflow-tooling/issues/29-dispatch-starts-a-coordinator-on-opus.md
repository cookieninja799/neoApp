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

**Status:** done (2026-12-11, on branch workflow-tooling-29, not merged)

- [x] Tests first, seen failing: the cases in (6).
- [x] `./wf dispatch --help` lists `coordinator` and the Opus-or-stronger rule; `docs/agents/herdr.md` names the command.
- [x] Run for real, in a throwaway worktree: `./wf dispatch coordinator probe <a one-line brief> --cwd <worktree>`; the JSON status is `prompted`, `herdr agent get probe` shows a `claude` agent on Opus, and the pane label reads `probe: coordinator (<model>, <rung>)`. Close the pane afterwards.
- [x] `./wf check` passes, and the workflow tests pass (`./wf selftest`). (Every check step but `build`, and every selftest case but three (ticket 30's), which fail the same way on `master` on the Mac mini: see Comments.)

## Comments

- Decided (user, 2026-12-11): the local `coordinator` row is Claude Opus, effort `default`, rung `supervised` (it takes a ticket to ready to land and stops; the chief of staff lands). The user answered "yes to all three" (permissions.md, "A local coordinator row, and workflow-tooling 29 to the Mac"). The row now exists in `docs/agents/assignment.json` (`contexts.local.coordinator`), so item 1 is done: the Builder checks it, adds no second row, and drops the "row" parts of the tests that would duplicate it. The Builder is a Sonnet builder (permissions.md, 2026-12-11: Sonnet builds well-specified smaller tickets).
- Decided (chief of staff, 2026-12-11): ticket 05 is `wontfix`, folded into 29, on the user's "yes to all three". 05's report-path sentence (05, item 3) is not carried over; file it separately if wanted. No collision on `ROLE_NAMES` remains.
- Built (Builder, Claude Opus, 2026-12-11; brief said Opus, not the Sonnet named above). `coordinator` joins `ROLE_NAMES` and `DISPATCH_ROLES`. The Opus floor sits in `selectRoleRowDetail`, which both `dispatch.mjs` and `dispatch()` call, so `--dry-run` and `--resume` get it too: a `--model` below Opus is refused before the row lookup (so `--model sonnet` names the grant rather than "no row matches"), and the picked row (default or `--row`) is checked after. `isOpusOrStronger` holds the floor by name (tightened in fix round 1, below). `--lane` was already refused for every role but builder; a test now pins it for coordinator. The row's note in the Assignment drops "Started by hand until workflow-tooling 29 lands". `herdr.md` names the command under "Start an agent".
- Decided without the user: the check also refuses a row whose fallback is in use and below Opus, since `dispatchRoleRows` passes `rowModel` (the fallback while in use); the grant names the model the coordinator runs on, not the row's nominal one.
- Live run (ai-server, 2026-12-11), from this branch, in a throwaway worktree `../neoApp-probe-29` (branch `probe-29` off master), brief "do no work, reply with the done line". No capacity refusal, so no `--force`. Output:
  ```
  {"status": "prompted", "paneId": "w6:pX", "agent": "probe", "role": "coordinator", "model": "opus",
   "label": "probe: coordinator (opus, supervised)", "rung": "supervised",
   "cwd": "/Users/macadmin/projects/neoApp-probe-29", "confirmed": true, "working": true}
  ```
  `herdr agent get probe`: `{"agent":"claude","agent_status":"working","cwd":"/Users/macadmin/projects/neoApp-probe-29","name":"probe","pane_id":"w6:pX","tab_id":"w6:t8","workspace_id":"w6",…}`. Herdr's agent record does not carry the model; `pgrep -lf "claude --model opus"` showed pid 8811 with cwd the probe worktree (`lsof -d cwd`). `herdr pane get w6:pX` gave the label `probe: coordinator (opus, supervised)` in tab `w6:t8`, the caller's tab, which was the builder's lane tab ("Lane C: workflow-tooling 29 (opus)"), not the chiefs' tab: the placement bug fix round 1 fixes. The probe answered `DONE coordinator probe: dispatch probe, no work done`; the pane was closed and the worktree and branch removed.
- The last box, ticked with its exception (as ticket 25 did): `./wf check` passes plans, agents, typecheck, lint and test, and fails build (the known worktree build failure on the Mac mini, same on master). `./wf selftest`: three tests fail, all failing on master too (`./wf baseline -- ./wf selftest`), and they are ticket 30's: `context-size.test.ts` "denies the git forms…" (line 81, in the suite "the Claude Code settings") and "prompts for any flag and for an expansion" (line 316, in "the ask and deny rules for ./wf land"), and `h2h-judge.test.ts` "writes the key in the common git dir…" (a `/private/var` vs `/var` path). (Corrected in fix round 1: the first report counted the three failing suites with them, as six, and wrongly said context-size passed. Master's run also failed `scripts/push.mjs end-to-end` once, which passed here.)
- Fix round 1 (2026-12-11), on two reviews' four findings:
  - Placement. A coordinator now always goes in the chiefs' tab: `splitInChiefsTab` takes the workspace's lowest-numbered tab (Herdr's `number`; the list's first when no tab has one), splits right of the caller when the caller pane is in it, else right of its last pane. Before, with no caller pane it split the workspace's last pane, and from a caller pane it split beside the caller, so a coordinator dispatched from a lane pane (as the first probe was) landed in the lane. Tests, seen failing first: no caller with a lane tab's pane last; a caller in a lane tab; tabs listed out of number order. A second live probe, from this builder's lane pane, landed in `w6:t1` (tab 1, the chiefs'): `"status": "prompted"`, `"label": "probe: coordinator (opus, supervised)"`, `herdr agent get probe` `"tab_id":"w6:t1"`, pid 58196 `claude --model opus` in the probe worktree; closed, worktree and branch removed.
  - Model floor. `isOpusOrStronger` now passes only `opus`, `fable`, `claude-opus-<d>[-<n>]` with a one-digit major of 5 or more, and `claude-fable-<d>[-<n>]`, each with an optional `[…]` context suffix. It refuses `opus-mini`, `claude-opus-55`, `claude-opus-3`, `claude-opus-4-1`, `claude-fable` and `fable-lite` (test seen failing first). A future model name needs: an Opus of major 10 or more, or a new family above Opus, added to that function and its test; a new Fable or Opus 5–9 version passes as is.
  - Comments: the selftest line above is corrected (three failures, context-size ×2 and h2h-judge, ticket 30's).
- Fix round 2 (2026-12-11), on round-2 reviews (none blocking):
  - Never a lane. `splitInChiefsTab` now skips any tab whose label is a lane's (`Lane <X>` then ` builders`, `:` or the end, as dispatch labels them) before taking the lowest-numbered, so a closed first tab no longer sends a coordinator into a lane; with only lane tabs left it refuses ("every tab in workspace … is a lane tab, so there is no chiefs' tab for a coordinator"). Test seen failing first. A hand-named tab that is not a lane (such as `mac-coord6`) still counts as a chiefs' tab candidate if it has the lowest number.
  - Wording. The `--lane` refusal for a coordinator now says its pane goes in the workspace's first tab that is not a lane, wherever dispatch runs from (test seen failing first); other roles keep "the one dispatch runs from". The placement comment in `startSelected` says what each role does.
  - `splitInChiefsTab` reads panes through `panesInWorkspace` instead of its own `herdr pane list`.
  - The Opus floor stays (Opus 5 and up, and Fable); Opus 4.x refused, as recorded above.
