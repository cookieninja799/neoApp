# Report: pc-coord2 (Claude Sonnet, supervised), main PC, night of 2026-12-06

Brief: [coordinate-pc-night.md](coordinate-pc-night.md). Takes over from `pc-coord` ([pc-coord-report.md](pc-coord-report.md)). Pane `wK:p2E`. Second session in this pane (fresh start after the first one's context filled). Updated 21:30 EST.

## The user's calls, relayed by the chief of staff

1. "yes land 13 when reviews pass." 13 is covered like 06, 07, 10, 12 and chores 01 (reviews clean, rebased with green check, baseline seen, my own look at the reload browser check at 1280x800 and 390x844). 14, 15, 16, 17 are NOT covered: ready to land, then stop.
2. "Leave the rung alone." Tally only; no promotion proposal.
3. "yes write the follow-up ticket" (about 21:10): ticket 18 (`issues/18-neo-view-clear-rock-and-honest-control.md`), blocked by 06; Claude Sonnet builder, agy Hydrogen reviews, browser check at both sizes on both fixture days. **Its landing is NOT covered by a yes: ready to land and stop.** 15 and 16 are now also blocked by 18.

4. (21:31 EST, via the chief of staff) "gemini 5hr usage reset so we can un pause it again": agy Neon builders are allowed again. A new small ticket or new builder follows `docs/agents/models.md` "Picking a local builder"; larger tickets stay on the Opus row; do not swap a running builder (its fix rounds stay with it); Hydrogen keeps reviews.
5. (21:34 EST) "the larger tickets can go too neon too if you think the load on claude pool is a lot": for 14 to 17, Opus stays the default, but I may start one on an agy Neon builder row when Claude usage or the count of Claude panes is heavy. I write one `Decided without the user` line with the reason, and a Neon build gets its reviews on Claude review rows, not Hydrogen. No running builder is swapped. (Brief on master at `fadce0a` says the same.)

## Tickets

| Ticket | Built at | Reviews | Landed at or what blocks it |
|---|---|---|---|
| 10 compressed view | `6ec355e` | 0 blocking x2 | **landed `ec54540`**, recorded |
| 07 view from a NEO | `f224d6a` | 0 blocking x2 | **landed `32c104a`**, recorded |
| 06 light ruler | `901927a`, rebased `9e73c59` | spec 1 non-blocking deviation, standards 0 | **landed `e22d162`** (21:22 EST), recorded `4b1cf3d` |
| 12 wording | `f1977eb`, rebased `83c5b44` | 0 blocking x2 | **landed `c450cb0`** (21:25 EST), recorded |
| chores 01 | `a9a3d4a`, final `e367ebb` | 0 blocking x2 | **landed `f35010b`** (21:25 EST), recorded; no new test |
| 13 pull-back | `68c62b7` | spec passes, standards no findings (on master `b54ab17`) | baseline seen (type error on master, see below); `cs13` (`wK:p21`) rebasing and re-taking its browser check since 21:29; then my look, then land |
| 18 NEO view clear rock, honest control | not built | none | `cs18` (`wK:p2H`, Sonnet, worktree `../neoApp-connected-system-18` cut from `e22d162`, brief `build-cs18.md`) dispatched 21:23; then baseline, reviews, browser check; ready to land only |
| 14, 15, 16, 17 | not started | | 14 needs 06, 07, 12 (landed: **ready to dispatch**); 17 needs 06, 07 (**ready to dispatch**); 15 needs 07, 10, 13, 18; 16 needs 06, 07, 10, 12, 13, 18. Opus builders, `--model opus --lane <X>`, briefs from `docs/agents/roles/briefs/builder.md`. Landings not covered: stop at ready to land. |

## Waits on the user (for the chief of staff)

- 18, 14, 15, 16, 17 landings are not covered by a yes.
- Open defects: the HUD covers the rock's lower edge at a NEO view and the Distances control lights Compressed while the picture is true (both ticket 18); phone legend covers the readout stop buttons (16); on phones the compressed default hides 06's pulse and arrival labels until True is chosen (06 builder's finding 1; no ticket yet, needs one); on the phone far day 06's "10 lunar distances" label is overlapped by the "View from a NEO" select (16's layout).

## Decided without the user

- 07 standards finding 1 (per-frame allocations, reflow) and the same for 06 do not block: `standards.md` has only the spelling rule (checked 20:58 EST); recorded as later cleanup.
- 06 spec finding 1 does not block: the builder kept its own light-speed multiple because `trackController.ts` divides stop-to-stop move durations by `playbackRate`; the reasoning holds.
- Landed 07 with the small HUD clipping of the rock and 10 with the phone legend overlapping the readout (now tickets 18 and 16).
- Landed 06 with the phone label overlap above. A Sonnet subagent looked at the screenshots at both sizes (far day only); I did not look at the PNGs myself.
- **13's baseline:** the new tests cannot fail at runtime on `master` (the change removes a flag and an extra property is ignored). They fail the type-check on `master` (`seenThisSession` is required in `OpeningInput`; 6 errors in `trackController.test.ts`). I take that as the baseline seen. The removed test ("a reload in the session opens on Today") fails on the branch by design.

## Friction

- The hook `One command per call` refuses chains, pipes and `ls | grep`.
- `./wf pull` and `./wf land` refuse a dirty tree, untracked briefs included: commit them first. `./wf land` also refuses while local master is ahead of origin (`./wf push` first), and again if origin moved during the check (rerun).
- Land by the branch's real name: `chores-01`, not `connected-system-chores-01`.
- `./wf baseline -- bash script` runs in a temp copy of master, but my script wrote into the real checkout by absolute path (restored with `git checkout --`). Use the working directory in the script.
- Two directory listings of `docs/agents/handoffs/briefs-2026-12-06/` printed far too much.
- `dispatch --resume` can leave an old typed line in the pane's input (`Read the next brief and follow it.`): `ctrl+u` first.

## Models that ran

Coordinator Claude Sonnet 5.5 (this pane), with Sonnet and Haiku subagents for reads and record edits. Builders `cs06`, `cs07`, `cs10`, `cs12`, `cs13`, `cs18`, `ch01` Claude Sonnet; reviews `agy gemini-4-hydrogen-medium`.

## Next

1. `cs13` done line: look at its after-rebase screenshots, `./wf push`, `./wf land connected-system-13`, record (RUNS entry, ticket status, trust ladder), close `cs13`, remove its worktree and branch.
2. `cs18` done line: baseline (new tests fail on `master`), reviews (`review-cs18-spec.md` and `-standards.md`, base `e22d162`, as for 13), look at screenshots on both days at both sizes, write ready-to-land under its Comments, stop.
3. Dispatch 14 and 17 (blockers landed): briefs from `docs/agents/roles/briefs/builder.md`, worktrees cut from master, `--model opus`, capacity permitting.
