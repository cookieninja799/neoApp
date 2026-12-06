# 09: A cap on open panes: dispatch refuses at it and names what could close

Parent spec: [../spec.md](../spec.md).

## What to build

The user's worry, 2026-12-06: coordinators "probably increase the amount of herdr panes we need to manage". Dispatch already refuses on memory and load (`capacity`, `.agents/workflow/capacity-check.ts`, which counts running agents), but nothing bounds how many panes sit open, including idle ones nobody closed, and a ticket tab can fill past what a screen reads.

What to build:

1. **Settings.** `machines.<m>.dispatch.maxPanes` (panes in this repo's workspace outside the first tab) and `maxTabPanes` (panes in one ticket tab, default 4) in `docs/agents/assignment.json`, read by `machineSettings` in `assignment.ts` (refuse a non-positive integer). Set `maxPanes` to 4 on `omarchy` and 10 on `desktop-2o35kmv`; leave `maxTabPanes` at its default.
2. **The refusal.** Before it makes a worktree or a pane (as the capacity check does), dispatch counts the panes with the reading of ticket 07 (`panes-core.ts`; ticket 06 has landed, so the tab rule is in place) and, at either cap, returns status `panes_full` (workspace) or `tab_full` (the ticket's tab), exit 1, making nothing. The result lists each open pane (id, label, state, done line) and names the ones `./wf panes` marks `may close`, with the command that closes each (`./wf wait <name> --close` for a reviewer at its done line, `./wf cleanup <branch>` for a landed ticket). It never closes a pane itself. A `--resume` is never refused by a cap (it adds no pane). `--force` bypasses it with a warning, as for capacity, and is the user's call.
3. **`--check`-style visibility.** `./wf panes` (ticket 07) ends with one line: `<n> of <maxPanes> panes open` for this machine.
4. Replace any copy of the workspace lookup that ticket 07 made inside `panes-core.ts` with the one in `dispatch-core.ts` (or the reverse), so there is one; say which in Comments.

**Blocked by:** 06, 07.

**Stops at:** None.

**Where:** local.

**Removes:** The duplicated workspace lookup, if ticket 07 copied it.

**Status:** ready-for-agent

- [ ] Tests first, seen failing (`dispatch.test.ts`, fake runner; `assignment.test.ts`): with `maxPanes` open panes, a dispatch returns `panes_full`, makes no worktree and no pane, and lists the closable ones; with a full ticket tab, `tab_full`; a `--resume` at the cap proceeds; `--force` proceeds with a warning; the loader refuses `maxPanes: 0`; a missing setting means no workspace cap.
- [ ] Run for real: set `ASSIGNMENT_MACHINE` to a machine entry with `maxPanes` equal to the number of panes already open (or temporarily open throwaway shell panes up to the cap), then `./wf dispatch builder cap-probe <brief> --cwd <worktree>`: the JSON says `panes_full`, exit code 1, `herdr pane list` shows no new pane, and `git worktree list` shows nothing new. Close the throwaway panes and restore the setting. Paste the output in Comments.
- [ ] `./wf panes` prints the `<n> of <maxPanes>` line.
- [ ] `./wf check` passes, and `./wf selftest` passes.

## Comments
