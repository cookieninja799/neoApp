# mac-coord3 report (coordinator on the Mac mini, 2026-12-11)

Brief: [coordinate-mac-3.md](coordinate-mac-3.md). Pane `w6:pD`, labeled `mac-coord3 (opus, supervised)`. Started 08:42 EST (preflight OK, `master` at `b6e5f30`, port 3000 free). Takes over `mac-coord1`'s two tickets ([mac-coord1-report.md](mac-coord1-report.md)). The user's pane `w6:p1` and `mac-coord4`'s panes are left alone.

Briefs and the background-wait script (`waitdone.sh`): `/private/tmp/claude-501/s/554576072034/scratchpad/` on the Mac mini (session scratchpad; briefs in `briefs/`).

## Ready to land

### guided-tour-15 at `150bf21` (09:34 EST)

- Branch `guided-tour-15`, worktree `~/projects/neoApp-guided-tour-15`, not pushed. Three commits on `origin/master` (`b6e5f30`): `954b05c` (the build, was `5205d0d` before the rebase), `9d8715d` (trim runtime clutter, name the broken rule in the settling test's messages: standards findings 1 and 3), `150bf21` (final runtime run).
- Builder: `DONE builder gt15: Guided tour 15 at 150bf21 on guided-tour-15, rebased on origin/master; ./wf check green (832 tests, Turbopack build); ticket 03 runtime check 558 passed, 0 failed; dev server on 3044 stopped; not pushed`
- Spec review: `DONE spec-review gt15-spec1: 0 blocking, 3 non-blocking; all 7 mutations fail a test, 558 runtime checks passed, ./wf check green` (claude sonnet subagent of `mac-coord1`, on `5205d0d`).
- Standards review: `DONE standards-review gt15-std1: 0 blocking, 4 non-blocking (clutter, check.mjs label note, compound test and positional harness, duplicated mini-DOM)` (claude sonnet subagent of `mac-coord1`, on `5205d0d`). `9d8715d` came after both reviews: test messages and removed evidence files only, no rule changed (builder: "no test, lint rule or gate was changed in this round"; two mutations rechecked fail with the new messages).
- Merge danger: no one-way door. Blast radius: one screen, the Scene's control line (`DimLine.tsx`, the newly exported `attachRevealPointer` in `SceneLabels.tsx`, their tests, ticket 03's runtime-check folder). Two-way: `git revert`.
- Leftovers, untracked, not to land: `shots-spec1/` and `shots-gt15-final/` under `docs/plans/guided-tour/runtime-checks/2026-12-08-ticket-03/`; they go with the worktree.

## Tickets

| Ticket | Builder | Pane | Round | Commit | Spec review | Standards review | State |
|---|---|---|---|---|---|---|---|
| guided-tour 15 | claude opus (`gt15`), worktree `~/projects/neoApp-guided-tour-15` | `w6:p6` | final | `150bf21` | `gt15-spec1`: 0 blocking | `gt15-std1`: 0 blocking | **ready to land** (above) |
| scene-rebuild 12 | claude opus (`sr12`), worktree `~/projects/neoApp-scene-rebuild-12` | `w6:p5` | fix round 1 | `041ed9e` | `DONE spec-review sr12-spec2: 0 blocking, 3 non-blocking; N1, N4, N6 fixed, N3 closed by a recorded decision (sheet still covers Earth and the bottom bar)` (claude sonnet pane `w6:pF`, closed). Non-blocking: the N3 line quotes the complaint, not words that allow a partial fix; a double tap takes the first ray hit while a single tap picks the nearest drawn NEO (`NeoViewLayer.tsx:268-271`, disclosed under Comments); hover highlights the NEO nearest the camera while a click may select another (`NeoObject.tsx:204-211`, mouse only) | `sr12-std1`, claude sonnet pane `w6:pP`, dispatched 09:33 EST, running | standards review running |

## Waits on the user

Nothing. (08:42 to before 08:53 EST: `gt15` waited on an approval card for `grep -n "3103\|BASE\|process.env" …/check.mjs`, from the `Bash(grep *.env*)` rule; someone answered it, and `gt15` went on.)

## Decided without the user

- **Scene-rebuild 12, N3 accepted as closed by the builder's recorded decision.** The phone sheet is reduced (55dvh, 10% backdrop) but still covers Earth and the bottom bar; the builder's `Decided without the user:` line under the ticket's Comments gives focus containment as the reason. `sr12-spec2` notes the line quotes the ticket 11 complaint rather than words that allow a partial fix. Taken as non-blocking (both spec reviews: 0 blocking) and not asked of the user: the sheet's size is a two-way layout choice, and the ticket box is not ticked for more than was done. A chief of staff who disagrees can send it back as a fix round.

## To file

- **`./wf push --dry-run` reports a credential failure as "Push refused"** (seen by `gt15` before 08:42 EST): it passes `--dry-run` through to `git push --dry-run`, which still asks the remote for credentials; in `gt15`'s pane that failed, and the message read like a real push refused. `git ls-remote origin refs/heads/guided-tour-15` is empty: nothing reached the remote. Not checked why the pane had no credentials after `gh auth setup-git` (perhaps the pane started before it).

## Friction

- **My first waits missed both done lines.** `waitdone.sh` matched `^(⏺ )?(DONE|NEEDS) `, but Claude Code indents a done line inside the final message; `gt15` (08:53) and `sr12-spec2` sat done until the chief of staff said so at 09:40. Fixed to allow leading whitespace.
- **`--force`:** I first read `2b21e0d` as workflow-tooling 31 landing; the chief of staff corrected (it only filed the ticket), so the grant stands. Neither dispatch needed it: `sr12-spec2` (08:45) and `sr12-std1` (09:33) passed capacity.
- Same-provider line from dispatch: `dispatch: same-provider review: sonnet reviews a build from its own provider (anthropic) because every other provider's spec-review row is paused or out of usage (paused: [2] gemini-4-hydrogen-low until 2026-12-13T00:16:00-05:00, [3] gemini-4-hydrogen-medium until 2026-12-13T00:16:00-05:00; out of usage: [4] grok-4.7)` (the standards-review one is the same with `standards-review`).

## Models that ran

- Coordinator: Claude Opus 5.5 (`mac-coord3`).
- Builders: claude opus (`sr12`, `gt15`).
- Reviews: claude sonnet panes (`sr12-spec2`, `sr12-std1`).
