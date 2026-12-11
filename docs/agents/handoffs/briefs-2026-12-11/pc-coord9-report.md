# pc-coord9 report (coordinator, main PC, 2026-12-11)

Coordinator `pc-coord9`, Claude Opus 5.5, `supervised`, pane `wM:p1H`. Brief: [coordinate-pc-9.md](coordinate-pc-9.md). Briefs I write are in my session scratchpad, `/tmp/claude-1000/s/312969755616/scratchpad/briefs/` (lost on reboot; each is summarized below).

No Antigravity until 2026-12-13 00:16 EST: reviews of 05 run on Sonnet (`--model sonnet --builder-provider anthropic`).

## 04: landed

00:42 EST, from the chief of staff: guided-tour 04 landed on `master` at `e054981`. gt04's pane and worktree are removed. 05 rebases onto it before its ready to land. 04 and 05 change no `src/` file in common (I checked both diffs from `21d1079`). Since the base, master has also changed `src/lib/pure-modules.test.ts` and `src/lib/terms.test.ts`, and 05's new `copy.tourRock.ts` may need a line in one of them. The rebase and `./wf check` will show it.

## 04: ready to land (written 00:35 EST, before it landed)

**Guided-tour 04 is ready to land: `guided-tour-04` at `a70b681`**, rebased onto `origin/master` (`41133ba`) with no conflicts. It is not pushed. The worktree is `~/projects/neoApp-guided-tour-04`.

- Builder: `DONE builder gt04: rebased onto origin/master at a70b681, ./wf check green, runtime check run4`. `./wf check` ran 820 tests and passed. Run4 had 106 passed and 2 failed. Both failures are on the phone's close day (beat 3 and reduced motion): fx-close-2 has no arrival line of its own because it is folded into "+1 nearby" under fx-close-1. That is ticket 14's layout, and both reviewers judged it within the ticket. There were no overlaps and no page errors.
- Reviews, round 2 (on `dfd26e7`): `DONE spec-review gt04-spec2: 0 blocking, 4 other` and `DONE standards-review gt04-std2: 0 blocking, 3 other`.
- Since round 2, three commits: `6358e09` and `a70b681` add `src/lib/scene/ruler.ringLabels.test.ts`, std2's note on `RING_LABEL_ANGLES_DEG`. The test projects the Moon ring's candidate spots on the phone's far-day camera against the browser-drawn label rectangles from run4, and asserts that one spot is clear. It was seen failing with the angles cut to ±100°, then restored. A first version that modelled the stacks in code still passed under that cut and was replaced. The rebase brought in master's new plans rule, under which a ticked Runtime check box names its folder, so the builder named `runtime-checks/2026-12-10-ticket-04/` in the ticket. `master` changed only `src/lib/pure-modules.test.ts` and `src/lib/terms.test.ts`, and none of 04's files.
- **Merge danger:** none of `merge-danger.md`'s one-way doors applies: no deploy, no key, no secret and no history rewrite. The change is UI and pure logic behind tests, so `git revert` undoes it. Blast radius: a screen (the guided tour's beat 3).
- **For the user to look at before landing** (earlier tickets landed "after the user looked"; "Seen beside the prototype" is left unticked):
  1. fx-close-2 is folded into "+1 nearby" and has no arrival line of its own (ticket 14's layout, spec.md:208).
  2. 1 of 3 ring labels shows (the Moon's) on the phone's far day and on the close day. The check accepts at least 1.
  3. The glow is paler than prototype B's: rulerPulse peaks at 0.55/0.30 against B's 0.92/0.34.
- Do not commit the reviewers' leftover output in the worktree (`output-spec1/2.txt`, `output-std1/2.txt`, `shots/spec1`, `spec2`, `std1`, `std2`, `trial`, all untracked under `runtime-checks/2026-12-10-ticket-04/`). It goes when the worktree is removed.
- Other note, no fix asked: the pulse falloff is written twice, in TS and in GLSL, and a comment ties the two together.

gt04's pane (`wM:p1A`) stays open. Nothing more is sent to it.

## Tickets

| Ticket | Builder (pane, model) | Commit | Spec review | Standards review | State |
|---|---|---|---|---|---|
| 04 beat 3 | `gt04`, `wM:p1A`, Opus | `dfd26e7` (round 1 fix) | round 2: `DONE spec-review gt04-spec2: 0 blocking, 4 other` | round 2: `DONE standards-review gt04-std2: 0 blocking, 3 other` | 00:18 EST: step 5 sent (`briefs/gt04-step5.md`). Now **ready to land at `a70b681`** (see above) |
| 05 beat 4 | `gt05`, `wM:p1C`, Opus | `a1db13c` (`DONE builder gt05: 05 committed on guided-tour-05 at a1db13c, ./wf check green, runtime check run2`) | `gt05-spec1`, Sonnet, `wM:p1J` (lane B tab), working since 00:25 EST (`briefs/gt05-spec1.md`) | `gt05-std1`, Sonnet, after spec1 (`briefs/gt05-std1.md`) | round 1 reviews |

gt05's pane end, read by a subagent of mine: run2 had 448 passed, 0 failed. It said these were not seen: touch, a real GPU, a real screen reader, and live NASA data. It left these open: "Seen beside the prototype" is unticked, since a subagent compared only run1's shots and skipped the close-day and drag-right shots; on the phone the caption runs past the bottom, so "How NASA watches NEOs" scrolls inside its box; on the close day the Moon's orbit is wider than the frame, so the Moon and its label may be off screen; drag and wheel still leave the NEO view (ticket 20's); the far-day rock looks dull and grey (ticket 17's lighting); the new Moon-label test was not seen failing first; Vision tension 2 is unticked (the reviewer's box). Its four "Decided without the user" lines: the NASA link is science.nasa.gov/planetary-defense/; the layout points are as in the design, mirrored by the sun; the phone caption scrolls in its box; the Moon label goes above the Moon where it would overlap Earth's. It reads "earth wins" (the user, 2026-12-07) as superseding "17's sun-facing test stays green". All of this went to the spec reviewer to judge.

Dispatch accepted the same-provider Sonnet review: "same-provider review: sonnet reviews a build from its own provider (anthropic) because every other provider's spec-review row is paused or out of usage".

## Waits on the user

Nothing.

## Decided without the user

Nothing yet.

## To file

Nothing yet.

## Friction

- `wM:p19` (`pc-coord8`) was already gone at 00:18 EST; so was the keep-alive shell `wM:p1`.

## Models that ran

- Coordinator: Claude Opus 5.5 (`claude-opus-5-5`).
- Builders 04, 05: Assignment row `builder` / `claude` / `opus`.
