# mac-coord3 report (coordinator on the Mac mini, 2026-12-11)

## Hand-over (about 10:15 EST): mac-coord3 stops here, its context passed 150k

- **Scene-rebuild 12: ready to land at `0d9fdcc`** (section below). Pane `w6:p5` (`sr12`, opus) left open, idle.
- **Guided-tour 27, `w6:pZ` (`gt27`, claude sonnet, lane A, worktree `~/projects/neoApp-guided-tour-27`, port 3048):** building (brief `gt27-builder.md`, note `gt27-note1.md`). **Next:** its done line; then a spec review and a standards review on the `claude` `sonnet` rows with `--builder-provider anthropic`, one at a time (reviews may not use the builder's model: the builder is Sonnet, so the reviews need a written reason, or the haiku rows for a simple review, or an Opus subagent; the next coordinator decides). If it closes as wontfix (SwiftShader only), a spec review of the evidence is enough.
- **Guided-tour 26, `w6:p0` (`gt26`, claude sonnet, lane B, worktree `~/projects/neoApp-guided-tour-26`, port 3049):** building (brief `gt26-builder.md`). Next as for 27.
- **Guided-tour 24:** not started; next when a lane frees (see the Tickets row).
- Briefs: `/private/tmp/claude-501/s/554576072034/scratchpad/briefs/`. Wait script: `.../scratchpad/waitdone.sh <agent>` (fixed to match indented done lines).
- Worktrees made by `./wf dispatch --worktree` here get a symlinked `node_modules`; each builder was told to `unlink` it and `npm ci`.
- `./wf push` refuses while another coordinator in this clone has an uncommitted file; its push then carries your commits too.

DONE coordinator mac-coord3: guided-tour 15 landed and cleaned up; scene-rebuild 12 ready to land at 0d9fdcc; guided-tour 27 and 26 building on Sonnet (w6:pZ, w6:p0), 24 not started; handed over at 150k context.

Brief: [coordinate-mac-3.md](coordinate-mac-3.md). Pane `w6:pD`, labeled `mac-coord3 (opus, supervised)`. Started 08:42 EST (preflight OK, `master` at `b6e5f30`, port 3000 free). Takes over `mac-coord1`'s two tickets ([mac-coord1-report.md](mac-coord1-report.md)). The user's pane `w6:p1` and `mac-coord4`'s panes are left alone.

Briefs and the background-wait script (`waitdone.sh`): `/private/tmp/claude-501/s/554576072034/scratchpad/` on the Mac mini (session scratchpad; briefs in `briefs/`).

## Ready to land

### scene-rebuild-12 at `0d9fdcc` (about 10:15 EST)

- Branch `scene-rebuild-12`, worktree `~/projects/neoApp-scene-rebuild-12`, not pushed. Five commits on `origin/master` as of the builder's last rebase (`1ebc2d5` build, `de4d987` fix round 1, `6170b72` runtime run, `b148ca3` fix round 2, `0d9fdcc` Status done and spec row done, as master's builder card now asks and `./wf land` requires).
- Builder: `DONE builder sr12-final2: scene-rebuild 12 rebased onto origin/master at b148ca3 on scene-rebuild-12 (1 test conflict resolved, both tests kept), ./wf check green (896 tests), runtime check final2 92/92, nothing new committed; not pushed`, then `DONE builder sr12-status: scene-rebuild 12 Status done committed at 0d9fdcc` (docs only).
- Spec reviews: `DONE spec-review sr12-spec1: 0 blocking findings, 6 non-blocking` (mac-coord1, subagent); `DONE spec-review sr12-spec2: 0 blocking, 3 non-blocking; N1, N4, N6 fixed, N3 closed by a recorded decision (sheet still covers Earth and the bottom bar)`.
- Standards reviews: `DONE standards-review sr12-std1: 0 blocking, 6 non-blocking`; `DONE standards-review sr12-std2: 0 blocking, 1 non-blocking (desktop Tab trap at the call site is untested); all three asks done, ./wf check green (888 tests), runtime check 92/0`. All claude sonnet panes, same-provider.
- Merge danger: no one-way door. Blast radius: the Scene on every screen size (render settings `dpr` and `frameloop`, reduced motion, the phone NEO sheet, tap picking); a performance or focus regression would show on the main view. Two-way: `git revert`.
- If `origin/master` moved after `b148ca3` and the land's rebase conflicts in tests, the builder resolved one such conflict already by keeping both tests.
- Leftover, untracked, not to land: `shots-spec1/` under `docs/plans/scene-rebuild/runtime-checks/2026-12-11-ticket-12/`.

### guided-tour-15 at `150bf21` (09:34 EST): **landed** (cos37, done commit `d7d0b01`)

Cleaned up 10:15 EST: pane `w6:p6` closed, worktree removed, branch `guided-tour-15` deleted (`git cherry master guided-tour-15` showed all three commits on `master`).

- Branch `guided-tour-15`, worktree `~/projects/neoApp-guided-tour-15`, not pushed. Three commits on `origin/master` (`b6e5f30`): `954b05c` (the build, was `5205d0d` before the rebase), `9d8715d` (trim runtime clutter, name the broken rule in the settling test's messages: standards findings 1 and 3), `150bf21` (final runtime run).
- Builder: `DONE builder gt15: Guided tour 15 at 150bf21 on guided-tour-15, rebased on origin/master; ./wf check green (832 tests, Turbopack build); ticket 03 runtime check 558 passed, 0 failed; dev server on 3044 stopped; not pushed`
- Spec review: `DONE spec-review gt15-spec1: 0 blocking, 3 non-blocking; all 7 mutations fail a test, 558 runtime checks passed, ./wf check green` (claude sonnet subagent of `mac-coord1`, on `5205d0d`).
- Standards review: `DONE standards-review gt15-std1: 0 blocking, 4 non-blocking (clutter, check.mjs label note, compound test and positional harness, duplicated mini-DOM)` (claude sonnet subagent of `mac-coord1`, on `5205d0d`). `9d8715d` came after both reviews: test messages and removed evidence files only, no rule changed (builder: "no test, lint rule or gate was changed in this round"; two mutations rechecked fail with the new messages).
- Merge danger: no one-way door. Blast radius: one screen, the Scene's control line (`DimLine.tsx`, the newly exported `attachRevealPointer` in `SceneLabels.tsx`, their tests, ticket 03's runtime-check folder). Two-way: `git revert`.
- Leftovers, untracked, not to land: `shots-spec1/` and `shots-gt15-final/` under `docs/plans/guided-tour/runtime-checks/2026-12-08-ticket-03/`; they go with the worktree.

## Tickets

| Ticket | Builder | Pane | Round | Commit | Spec review | Standards review | State |
|---|---|---|---|---|---|---|---|
| guided-tour 15 | claude opus (`gt15`) | closed | final | `150bf21` | `gt15-spec1`: 0 blocking | `gt15-std1`: 0 blocking | **landed** (`d7d0b01`), cleaned up |
| guided-tour 27 (opening-frame hairline) | claude sonnet (`gt27`), lane A, worktree `~/projects/neoApp-guided-tour-27`, port 3048 | `w6:pZ` | build 1 | | | | building since about 10:17 EST (brief `gt27-builder.md`; note `gt27-note1.md`: replace the symlinked `node_modules` with `npm ci`). Told: scene-rebuild 12 also edits `MoonOrbitRing.tsx`; compare SwiftShader with a GPU-backed Chromium before changing code |
| guided-tour 26 (Next arrival line) | claude sonnet (`gt26`), lane B, worktree `~/projects/neoApp-guided-tour-26`, port 3049 | `w6:p0` | build 1 | | | | building since about 10:20 EST (brief `gt26-builder.md`) |
| guided-tour 24 (rock lighting at a NEO view) | | | | | | | next, after 27 or 26 frees a lane. Its files (`sceneLightRig.ts`, `constants.ts` NEO-view lights, `SceneLights.tsx`) are not connected-system 20's (`NeoViewLayer.tsx`, `track.ts`'s orbit function, `neoViewControl.ts`, `copy.view.ts`), so 20 does not block it unless 24's builder needs a camera nudge in `track.ts`: it will be told to stop and say so instead |
| scene-rebuild 12 | claude opus (`sr12`), worktree `~/projects/neoApp-scene-rebuild-12` | `w6:p5` | fix round 1 | `041ed9e` | `DONE spec-review sr12-spec2: 0 blocking, 3 non-blocking; N1, N4, N6 fixed, N3 closed by a recorded decision (sheet still covers Earth and the bottom bar)` (claude sonnet pane `w6:pF`, closed). Non-blocking: the N3 line quotes the complaint, not words that allow a partial fix; a double tap takes the first ray hit while a single tap picks the nearest drawn NEO (`NeoViewLayer.tsx:268-271`, disclosed under Comments); hover highlights the NEO nearest the camera while a click may select another (`NeoObject.tsx:204-211`, mouse only) | `DONE standards-review sr12-std1: 0 blocking, 6 non-blocking` (claude sonnet pane `w6:pP`, 09:41 EST; `./wf check` green, 843 tests; scratch worktree removed). Non-blocking: (1) `neoUnderPointer` has no test, though the ticket's fix-round note says it has one in `SceneLabels.pick.test.ts`; (2) the pick rule is in three places (click `NeoObject.tsx:61-87`, `:204-206`; double tap `NeoViewLayer.tsx:262-271`; hover `NeoObject.tsx:208-211`); (3) reduced-motion and phone wiring in `SceneCanvas.tsx`, `Earth.tsx`, `MoonOrbitRing.tsx`, `NeoObject.tsx` has no unit test (the runtime check covers it); (4) the phone sheet's focus wiring in `NeoPanel.tsx` (Tab containment, `aria-modal`, breakpoint) has no test; (5) `usePhoneLayout` duplicated (`NeoPanel.tsx:18`, `:135-143` and `SceneHud.tsx:159-180`); (6) stale comment `NeoViewLayer.tsx:455-464`. 20 of 37 mutations survived the unit tests, including `neoUnderPointer` returning null, `aria-modal={false}` and Tab containment off | Rebase step: `DONE builder sr12-final: scene-rebuild 12 rebased onto origin/master, committed at b0af3e6 on scene-rebuild-12, ./wf check green (877 tests), runtime check final 91/91; not pushed`. Fix round 2 sent 09:47 EST (brief `sr12-fix2.md`): `DONE builder sr12-fix2: scene-rebuild 12 fix round 2 committed at ee2eaf6 on scene-rebuild-12, ./wf check green (888 tests), runtime check fix2 92/92; not pushed`. New unit tests catch the `neoUnderPointer`, click-handler, `userData` and focus-rule mutations; four JSX/event-wiring mutations are caught only by the runtime check (no DOM or R3F test renderer in the repo), to which it added "Tab on the last control goes to the first". Standards re-review: `DONE standards-review sr12-std2: 0 blocking, 1 non-blocking (desktop Tab trap at the call site is untested); all three asks done, ./wf check green (888 tests), runtime check 92/0` (claude sonnet pane `w6:pY`, on `b0af3e6..ee2eaf6`, closed; it reran every mutation and confirmed the runtime-only ones fail the runtime check). Zero blocking: sent 10:2x EST a last rebase onto `origin/master` and recheck (brief `sr12-final2.md`), since master moved after `b0af3e6` |

## Waits on the user

Nothing. (08:42 to before 08:53 EST: `gt15` waited on an approval card for `grep -n "3103\|BASE\|process.env" …/check.mjs`, from the `Bash(grep *.env*)` rule; someone answered it, and `gt15` went on.)

## Decided without the user

- **Scene-rebuild 12, N3 accepted as closed by the builder's recorded decision.** The phone sheet is reduced (55dvh, 10% backdrop) but still covers Earth and the bottom bar; the builder's `Decided without the user:` line under the ticket's Comments gives focus containment as the reason. `sr12-spec2` notes the line quotes the ticket 11 complaint rather than words that allow a partial fix. Taken as non-blocking (both spec reviews: 0 blocking) and not asked of the user: the sheet's size is a two-way layout choice, and the ticket box is not ticked for more than was done. A chief of staff who disagrees can send it back as a fix round.

- **Scene-rebuild 12 gets a fix round 2 despite 0 blocking.** `sr12-std1`'s finding 1 is a claim in the ticket without evidence: the fix-round note says `neoUnderPointer` has a test "seen failing first", and the reviewer's mutation (it returns null) failed no test. Treated as must-fix, as `mac-coord1` treated sr12-spec1's N1 (a ticked box without evidence). Also asked: a test for the phone sheet's focus wiring (finding 4, the ticket 11 note's ask) and one `usePhoneLayout` (finding 5). Left: findings 2 and 6 touch `NeoViewLayer.tsx`, guided-tour 05's file; finding 3 is covered by the runtime check. Sent after the builder's rebase step, on top of it, and followed by a standards re-review of that round only.

## To file

- **The NEO pick rule is in three places** (scene-rebuild 12's `sr12-std1`, finding 2): click and hover in `NeoObject.tsx`, double tap in `NeoViewLayer.tsx:262-271` (guided-tour 05's file). On two overlapping NEOs a tap, a double tap and a hover can pick different ones. And a stale comment at `NeoViewLayer.tsx:455-464`.

- **`./wf push --dry-run` reports a credential failure as "Push refused"** (seen by `gt15` before 08:42 EST): it passes `--dry-run` through to `git push --dry-run`, which still asks the remote for credentials; in `gt15`'s pane that failed, and the message read like a real push refused. `git ls-remote origin refs/heads/guided-tour-15` is empty: nothing reached the remote. Not checked why the pane had no credentials after `gh auth setup-git` (perhaps the pane started before it).

## Friction

- **My first waits missed both done lines.** `waitdone.sh` matched `^(⏺ )?(DONE|NEEDS) `, but Claude Code indents a done line inside the final message; `gt15` (08:53) and `sr12-spec2` sat done until the chief of staff said so at 09:40. Fixed to allow leading whitespace.
- **`--force`:** I first read `2b21e0d` as workflow-tooling 31 landing; the chief of staff corrected (it only filed the ticket), so the grant stands. Neither dispatch needed it: `sr12-spec2` (08:45) and `sr12-std1` (09:33) passed capacity.
- Same-provider line from dispatch: `dispatch: same-provider review: sonnet reviews a build from its own provider (anthropic) because every other provider's spec-review row is paused or out of usage (paused: [2] gemini-4-hydrogen-low until 2026-12-13T00:16:00-05:00, [3] gemini-4-hydrogen-medium until 2026-12-13T00:16:00-05:00; out of usage: [4] grok-4.7)` (the standards-review one is the same with `standards-review`).

## Models that ran

- Coordinator: Claude Opus 5.5 (`mac-coord3`).
- Builders: claude opus (`sr12`, `gt15`).
- Reviews: claude sonnet panes (`sr12-spec2`, `sr12-std1`).
