# 06: One tab per ticket: where dispatch puts coordinator, builder and reviewer panes, and at what size

Parent spec: [../spec.md](../spec.md).

## What to build

Today `./wf dispatch` puts a builder with `--lane A` in a tab `Lane A: <ticket> (<model>)` and every other role in the tab dispatch runs from, splitting right of the caller each time (`placeInLaneTab`, `splitInResolvedWorkspace` in `.agents/workflow/dispatch-core.ts`). `--lane` is refused for reviewers. Seen 2026-12-06: reviewers piled into the first tab, one agy pane about 4 columns wide whose prompt was never delivered (`unconfirmed`), and review panes so narrow that `herdr agent read` wrapped one or two words a line. With coordinators in panes there are up to four panes per ticket. The user's concern: "more difficult to manage pane sizing labling and tabs management" (spec).

What to change, following the spec's "Panes: what the commands hold":

1. **Tab per ticket.** A dispatch whose working directory (`--cwd`, or the worktree `--worktree` makes) is a worktree of this repo on a branch other than the trunk goes in the tab labeled with that branch (looked up in the resolved workspace, made unfocused when missing). Every role: coordinator, builder, standards and spec review, runtime-check, researcher. A dispatch whose directory is the main checkout on the trunk stays in the caller's tab. A `--resume` never moves a pane.
2. **Layout.** In a ticket tab: the first pane is the root (left half); the second splits it right with ratio 0.5; every later pane splits the last pane of the right column down with ratio 0.5. Dispatch derives which pane that is from `herdr pane list`, not from focus.
3. **Minimum size.** `machines.<m>.dispatch.minPaneColumns` and `minPaneRows` in `docs/agents/assignment.json` (defaults 80 and 12 when absent; the machine loader in `assignment.ts` accepts them). After splitting and before starting the harness, dispatch reads the new pane's size (`herdr pane get` or `pane layout`); under the minimum it closes the pane it just made, makes nothing else, and returns status `too_small` with the size and the minimum, exit 1. A pane it did not make is never closed.
4. **Labels.** The tab label is the branch name; a lane label is no longer made. The pane label is unchanged (`<name>: <role> (<model>, <rung>)`, from `paneLabel`).
5. **`--lane` is accepted and ignored.** It prints one line on stderr ("tabs are per ticket now; --lane is ignored") and the dispatch goes on. `--help` drops it from the flags and says where panes go. The refusal for a non-builder role goes.
6. **The roles line in `--help`** lists every dispatchable role (it already reads `ROLE_NAMES`; check it shows `coordinator` after ticket 05).
7. Delete what this replaces: `laneTabLabel`, `matchesLaneTab`, `laneTicket`, `placeInLaneTab`'s lane naming and their tests, once the branch-keyed lookup covers them. Name what was removed in the report.

Do not touch `docs/agents/herdr.md` or any role card; ticket 15 rewrites them. Do not add the pane cap: that is ticket 09.

**Blocked by:** 05.

**Stops at:** None.

**Where:** local (desktop-2o35kmv). The tests are fake-runner tests; the real check needs Herdr and a client wide enough to split (the layout check says so if the client is too small).

**Removes:** The lane tab (`Lane <X>: ...`), `--lane`'s effect, and the "builders only" refusal.

**Status:** ready-for-agent

- [ ] Tests first, seen failing (in `.agents/workflow/tests/dispatch.test.ts`, fake runner): a coordinator, a builder and two reviewers dispatched with `--cwd` to one worktree end in one tab labeled with its branch, the second split right and the third and fourth split down the right column; a dispatch with a main-checkout directory splits in the caller's tab; a second ticket's panes go in a second tab; a `--resume` runs no split and no tab command; `--lane A` dispatches and warns; a pane that reads under the minimum comes back `too_small`, is closed, and the harness was never started; a pane this run did not make is never closed.
- [ ] Run for real on the main PC with four throwaway agents (`./wf dispatch ... --cwd <one worktree>` for coordinator, builder, standards-review, spec-review): `herdr tab list` shows one new tab named for the branch; `herdr pane layout` (or `pane list`) shows the left pane and a right column of three, no pane under half the tab's width; `herdr agent read <reviewer> --source recent-unwrapped --lines 20` reads in full lines. Close the four panes and the tab afterwards, and paste the layout output in Comments.
- [ ] On a client too small for the minimum, the dispatch prints `too_small` with the numbers and leaves no pane open (state in Comments how it was tried, or that no small client was available).
- [ ] `./wf dispatch --help` names the tab rule and no longer lists `--lane`.
- [ ] `./wf check` passes, and `./wf selftest` passes.

## Comments
