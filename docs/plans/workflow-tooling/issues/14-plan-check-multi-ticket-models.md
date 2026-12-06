# 14: The plan check reads a RUNS.md entry that covers several tickets

Parent spec: [../spec.md](../spec.md).

## What to build

Seen 2026-12-06: `./wf check:plans` flagged a RUNS.md entry that covered three tickets as "a review ran on <model>, the builder's model" when each ticket's reviewer differed from its builder. `checkRunsModels` and `modelsByRole` in `.agents/workflow/plan-check.ts` take the first `Models:` line of an entry and put every builder and every review model on it into two sets, so ticket A's builder (sonnet) collides with ticket B's reviewer (sonnet). The rule they hold is right ([models.md](../../../agents/models.md): a review never uses the builder's model); the grouping is not.

What to change:

1. An entry may carry one `Models:` line per ticket, written `Models (ticket NN): ...` (or `Models (tickets 01, 02): ...` when they share models). Each line is checked on its own: its builders against its reviews. A bare `Models:` line keeps today's meaning (one line for the whole entry). The finding names the line's ticket when it has one.
2. An entry with several bare `Models:` lines checks each, not only the first.
3. [models.md](../../../agents/models.md) "Say which model ran" gets one sentence on the per-ticket form. That is the only doc edit here.
4. Do not edit any existing RUNS.md. Show the fix against the entry that tripped: copy its `Models:` text into the new test as a fixture (find it with `git log -S"Models:" -- 'docs/plans/*/RUNS.md'` or ask the chief of staff for the entry; if it cannot be found, write the three-ticket case from the description above and say so).

**Blocked by:** None.

**Stops at:** None.

**Where:** local.

**Removes:** Nothing.

**Status:** ready-for-agent

- [ ] Tests first, seen failing (`.agents/workflow/tests/plan-check.test.ts`): an entry with three `Models (ticket NN):` lines, each with a reviewer unlike its builder but one reviewer equal to another ticket's builder, has no finding; the same entry with one ticket's reviewer equal to that ticket's builder has one finding naming that ticket; a bare line behaves as before; two bare lines are both checked.
- [ ] `./wf check:plans` on this repo's current plans reports no new finding (state its output in Comments).
- [ ] `./wf check` passes, and `./wf selftest` passes.

## Comments
