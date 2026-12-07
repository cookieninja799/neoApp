# Report: pc-coord2 (Claude Sonnet, supervised), main PC, night of 2026-12-06

Brief: [coordinate-pc-night.md](coordinate-pc-night.md). Takes over from `pc-coord` ([pc-coord-report.md](pc-coord-report.md)). Pane `wK:p2E`.

## Tickets

| Ticket | Built at | Reviews | Landed at or what blocks it |
|---|---|---|---|
| 10 compressed view | `6ec355e`, rebased `4e6e501` | spec 0 blocking, standards 0 blocking | **landed `ec54540`** (20:59 EST), recorded |
| 07 view from a NEO | `f224d6a` | spec passes; standards 0 blocking, 1 important (per-frame allocations and layout reads in `NeoViewLayer` `useFrame`) | baseline, rebase, screenshots next |
| 06 light ruler | `901927a` | spec: 1 deviation (`sceneStore.playbackRate` not used), standards 0 blocking | baseline, rebase, screenshots next |
| 12 wording | `f1977eb` | findings copied to master, not yet read | after 06 |
| chores 01 | `a9a3d4a` | findings copied to master, not yet read | after 12 |
| 13 pull-back | building at last look | none | not covered: ready to land only |
| 14, 15, 16, 17 | not started | | each after its blockers land; Opus builders |

## Waits on the user

Nothing yet (20:58 EST). 13, 14, 15, 16 and 17 are ready-to-land only; the chief of staff asks.

## Decided without the user

- **07 standards finding 1 does not block.** `docs/agents/standards.md` holds only the spelling rule (checked 20:58 EST: no line about frames, allocation or layout). A judgement call, so no fix round; recorded here as worth doing later.
- **06 spec finding 1 does not block.** The ticket says to read and write `sceneStore.playbackRate`; the builder kept its own multiple because `trackController.ts` divides stop-to-stop move durations by `playbackRate`, so writing a light-speed multiple there would change those moves. The reasoning holds. The chief of staff may tell the user.
- **10 landed with the phone legend overlapping the track readout** at 390x844 (stop buttons clipped under the legend). Ticket 16 (phone Key button) is the planned fix; it is not new to 10.

## Friction

- `./wf pull` was behind by one commit at the start; fine.
- Review findings sat in the review worktrees, not on master; copied seven files at `a4c7b59`.
- An agent-list read and a find over `~/projects` printed a lot of output; narrower queries next time.

## Models that ran

Coordinator Claude Sonnet 5.5 (this pane). Builders `cs06`, `cs07`, `cs10`, `cs12`, `cs13`, `ch01` Claude Sonnet; reviews `agy gemini-4-hydrogen-medium`.
