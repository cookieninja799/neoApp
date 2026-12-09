# 24: `./wf dispatch` waits for capacity itself, so agents stop writing their own retry loops

Parent spec: [../spec.md](../spec.md). Seen in the twenty-ninth chief-of-staff session, 2026-12-09, and filed on the user's "yes go" the same day.

## What to build

What was seen: on 2026-12-09, between about 03:10 and 03:25 EST, `./wf dispatch builder gt01-fable … --row 5` on the main PC was refused for capacity about 16 times over roughly 14 minutes. The 1m load was 19 to 23 on 12 CPUs, against the limit of 1.0 per CPU. Guided-tour 02 and 03 runtime runs were the likely cause. The dispatching agent wrote its own loop that retried every 45 s. It went through when the load fell to about 14. It did not use `--force`.

How it works now (`.agents/workflow/dispatch-core.ts`, `capacity-check.ts`, `dispatch.mjs`):

- Before it makes a worktree or a pane, dispatch reads a capacity snapshot (`readSystemCapacitySnapshot`: available memory, total memory, 1m load average, CPU count, active agents) and calls `decideCapacity` with the machine's thresholds from `machines.<machine>.capacity` in the Assignment.
- Defaults: at least 1.5 GiB of memory left after the start (estimated 1.5 GiB per agent), and 1m load at most 1.0 per CPU (`DEFAULT_MAX_LOAD_PER_CPU`).
- On a refusal dispatch prints the numbers, makes nothing, exits non-zero with status `capacity`. With `--worktree` the message says the worktree is ready and to dispatch again with `--cwd`.
- `--force` bypasses the refusal with a warning. It does not bypass balance, trust, a missing brief or a bad flag. It is the user's call (`docs/plans/workflow-tooling/spec.md`, the cap section).
- Capacity is checked twice: before the worktree and again after the trust slot is taken (`checkCapacity` called twice).

Wanted, for triage to shape: a way for dispatch to wait for capacity itself, for example `--wait` (or a queue) with a timeout, instead of each agent writing a retry loop. While it waits it shows a visible "waiting for capacity" status (the current load and memory against the limit, and how long it has waited). When the timeout passes with no capacity it exits as a refusal does today, with status `capacity`.

Design is left open where the code does not settle it. Open questions:

- Should waiting be the default, or only when the caller asks? Recommended: only when asked (`--wait`), and keep today's stop as the default.
- Is the wait a flag on `./wf dispatch` that blocks the caller, or a separate queue (a file under the repo or `/tmp`) that a later dispatch drains? A blocking flag is simpler; a queue lets the caller go on and order several waiting dispatches.
- Poll interval and timeout defaults. The hand-rolled loop used 45 s. The timeout could come from the machine's `capacity` settings in the Assignment (per-machine, like `maxLoadPerCpu`).
- The 1m load average lags and swings with test runs. Should the wait need the check to pass once, or a few polls in a row, so a dip does not let a start in just before the load climbs again? And does the existing second check after the trust slot stay as it is?
- Where the "waiting for capacity" status shows: stderr of the dispatch, a status line other agents can read (`./wf panes`, a status file), or both. The caller is often a coordinator that is itself waiting on the result.
- Two waiting dispatches at once: who goes first, and do both pass on the same dip? (The trust slot lock may already serialise them; unconfirmed.)
- `--force` stays the user's call. A waiting dispatch should not turn into a forced one on timeout.
- Interaction with `--worktree`: wait before the worktree is made (nothing left behind on a timeout), or after (the worktree is ready, as the refusal says now). Recommended: before.
- Interaction with `--dry-run` (checks nothing today) and with provider balance (not waited on: a balance refusal does not clear with time).
- Memory refusals: the same wait, or only for the load reason? Memory can also free up as runs finish.

**Blocked by:** None.

**Stops at:** None.

**Where:** local. The load and the Herdr panes are seen on a real machine.

**Removes:** Nothing. Agents' own capacity retry loops stop being needed; the briefs that tell an agent to retry a capacity refusal by hand are the ones to point at the new option.

**Size:** S.

**Status:** needs-triage

- [ ] Triage: the user or the chief of staff settles the open questions above (flag or queue, default timeout, status shown).
- [ ] Tests first, seen failing: with the snapshot reader injected to refuse twice and then pass, a dispatch with the wait option starts after the third read and reports "waiting for capacity" between them; with a refusal that never clears, it returns status `capacity` at the timeout and makes no worktree or pane; without the wait option a refusal still returns at once as today; `--force` is unchanged.
- [ ] `./wf dispatch --help` documents the option, its default timeout and the status line.
- [ ] `./wf check` passes.

## Comments

- 2026-12-09 (filed by an agent for the chief of staff): `needs-triage`. The user said "yes go" to filing it. Not built, and the capacity code was only read, not run.
