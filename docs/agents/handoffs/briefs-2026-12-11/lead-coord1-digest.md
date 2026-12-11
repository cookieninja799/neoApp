# lead-coord1 digest, 2026-12-11

Brief: [coordinate-lead-1.md](coordinate-lead-1.md); the 12:00 stop is lifted (cos37, 10:02 EST, [permissions.md](../../permissions.md) "Before going away", `da2ef90`): runs until the chief of staff ends it. One line per ticket, newest state only. Full detail is in each coordinator's report: [pc-coord10](pc-coord10-report.md), [mac-coord6](mac-coord6-report.md), [mac-coord7](mac-coord7-report.md).

## Hand-over (about 10:58 EST)

`lead-coord1` stopped at about 150k tokens of context. `lead-coord2` (main PC, Opus, supervised; brief [coordinate-lead-2.md](coordinate-lead-2.md)) keeps this digest from here, in this same file.

Running now:

| Machine | Coordinator | Pane | Tickets |
|---|---|---|---|
| Main PC, `wS` | `pc-coord10` | `wS:p1` | connected-system 20 |
| Mac, `w6` | `mac-coord6` | `w6:p11` (tab `w6:tD`) | guided-tour 26, 24 (handed over about 11:15: 26 ready to land, 24 stopped) |
| Mac, `w6` | `mac-coord7` | `w6:p15` (tab `w6:tE`) | workflow-tooling 29, 30, 32, 31 |

## Tickets

| Ticket | Coordinator | State | Commit | Next step | NEEDS |
|---|---|---|---|---|---|
| guided-tour 15 | mac-coord3 | landed | `d7d0b01` | — | — |
| scene-rebuild 12 | mac-coord3 | landed | `0f16718`..`92efe27` | — | — |
| guided-tour 27 | mac-coord6 | landed | `ff312ce`..`862f98f` | — | — |
| workflow-tooling 26 | mac-coord5 | landed | `fc2c6fb`..`acf04c6` | — | — |
| guided-tour 26 | mac-coord6 | **ready to land** (branch `guided-tour-26`, Mac worktree, not pushed; Opus spec and standards reviews 0 blocking). Edits `track.ts` (3 lines), connected-system 20's file: whichever lands second rebases; the reviewer says the change could move to the caller (`getKnownNeo(id)?.name`) if it conflicts | `5af0f7e` | chief of staff lands | land |
| guided-tour 24 | mac-coord6 (handed over) | **stopped** at about 11:15: fill fix committed (branch `guided-tour-24`, Mac worktree, not reviewed); runtime check 69 pass, 4 fail, all at rocks the sun lights head-on | `6724bd9` | resume `gt24` (`w6:p14`) once the user answers and connected-system 20 lands (`track.ts`); then Opus spec and standards reviews | waits on the user, and on cs20 |
| workflow-tooling 29 | mac-coord7 | **ready to land** (branch `workflow-tooling-29`, Mac worktree, not pushed; round-3 reviews 0 blocking, rebased onto `7fa206b`). Land from the main PC: `./wf check`'s build fails in a Mac mini worktree | `92e22cb` | chief of staff lands | land |
| workflow-tooling 30 | mac-coord7 | building on Opus (`wt30`, `w6:p1B`, lane C, since 10:59) | — | spec and standards reviews | — |
| workflow-tooling 32 | mac-coord7 | queued after 30 (same test file) | — | Opus build after 30 | — |
| workflow-tooling 31 | mac-coord7 | waits on 32 (order 29, 30, 32, 31) | — | Opus build after 32 | — |
| connected-system 20 | pc-coord10 | built (Opus `cs20`); Sonnet spec and standards reviews running | `adebd21` | fix round or ready to land | — |

## Waits on the user

- **Guided-tour 24 (rock lighting at a NEO view).** Once connected-system 20 lands, may `track.ts` pick the other, more side-lit camera layout at the rocks the sun lights head-on? On desktop the sun angle then goes from 21° to 57° at `fx-far-1`, and from 33-45° to 71-82° at `fx-close-1`, `-2` and `-4`. The cost: **`fx-far-1` stays nearly flat on phones** (36° → 43°), and on desktop the caption card moves to the other side at those views. The ticket's triage note makes this the user's call; the builder recommends yes. Detail: [mac-coord6-report.md](mac-coord6-report.md), "Waits on the user". Until then the chief of staff can land the fill fix (`6724bd9`) alone as a partial, or hold it.

## Log

- 09:55 EST: started. All three coordinators are waiting on their builders with background waits; none idle with finished work.
- 10:05 EST: passed the approval-card grant (`da2ef90`, item 4, with its limits) to pc-coord10, mac-coord3 and mac-coord5. The prompt also woke mac-coord3 (done) and mac-coord5 (idle).
- 10:06 EST: on the Mac, mac-coord5 left its report edit (26 landed) uncommitted in the shared clone, which refused mac-coord3's `./wf push`; prompted mac-coord5 to commit its file by path and push. On the main PC, pc-coord10's `commit -am` had taken my digest lines into `aeb873d` (nothing lost); both sides now stage by path.
- 10:10 EST: both shared-clone blockages cleared (mac-coord5 `c1f8c5c`, `5fa6c35`; pc-coord10 `19b7309`).
- 10:21 EST: mac-coord3 handed over at about 150k (`04a7a83`): scene-rebuild 12 ready to land at `0d9fdcc`, guided-tour 27 and 26 building, 24 not started. Wrote [coordinate-mac-6.md](coordinate-mac-6.md) and started `mac-coord6` (Opus, supervised) on the Mac.
- 10:24 EST: `mac-coord6` working in `w6:p11` (tab `w6:tD`); closed mac-coord3's pane `w6:pD` (handed over).
- 10:37 EST: `wt29` was done at `fc618f5` while mac-coord5 sat idle since 10:11 (its wait did not wake it); nudged mac-coord5 to start 29's reviews and fix its wait to match an indented done line. scene-rebuild 12 landed.
- 10:45 EST: mac-coord5 handed over at about 155k (`e66e959`, `NEEDS coordinator mac-coord5: … a successor coordinator takes over`). Wrote [coordinate-mac-7.md](coordinate-mac-7.md) and started `mac-coord7` (Opus, supervised) on the Mac. guided-tour 27 ready to land at `439e831`.
- 10:46 EST: `mac-coord7` working in `w6:p15` (tab `w6:tE`), wt29's fix round 1 sent; closed mac-coord5's pane `w6:pQ` (handed over).
- 10:58 EST: guided-tour 27 landed; guided-tour 26 ready to land at `5af0f7e`; cs20 built at `adebd21`, in review. lead-coord1 at about 150k: wrote [coordinate-lead-2.md](coordinate-lead-2.md) and started `lead-coord2` (standing grant 5: "Start the next coordinator without asking when one fills up").
- 11:20 EST: `lead-coord2` started (brief [coordinate-lead-2.md](coordinate-lead-2.md)). mac-coord6 handed over at about 11:15 (`7fa206b`): 26 ready to land, 24 stopped on the user and on cs20, lane B free. No successor started yet: no Mac work can run until the user answers or cs20 lands, and one starts then. mac-coord7: wt29's round-3 reviews found 0 blocking, rebase running. pc-coord10: cs20's Sonnet reviews still running.

## Friction (for a retro)

- Background waits missed done lines twice today (mac-coord3 at 08:53, mac-coord5 at 10:11): Claude Code indents a done line, and a "※ recap" block can push it out of a short read. A coordinator should read its builder's pane itself after any wait ends.
- Shared clones: `./wf push` refuses while any file is uncommitted, so one coordinator's held edit blocks every other coordinator's push in that clone, and `commit -am` sweeps another agent's lines. Rule now: commit by path, at once.
- Coordinators reach 150k within about an hour on busy tickets; each hand-over cost a successor start and a brief.
