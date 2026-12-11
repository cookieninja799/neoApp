# pc-coord10 report (coordinator, main PC, 2026-12-11)

Coordinator `pc-coord10`, Claude Opus 5.5, `supervised`, pane `wS:p1`. Brief: [coordinate-pc-10.md](coordinate-pc-10.md). Briefs I write are in my session scratchpad, `/tmp/claude-1000/s/131079214479/scratchpad/briefs/` (lost on reboot; each is summarized below).

No Antigravity until 2026-12-13 00:16 EST: reviews of 20 run on Sonnet (`--model sonnet --builder-provider anthropic`).

## Hand-over (12:12 EST)

I stop here because my context is past about 150k tokens. Ticket 20 is **not ready to land yet**.

| Pane | Agent | State | Next step |
|---|---|---|---|
| `wS:p2` (tab "Lane A: connected-system 20 (opus)") | `cs20`, builder, Opus | Idle after `DONE builder cs20: 20 committed on connected-system-20 at d5db1e5 (not pushed), ./wf check green end to end (938 tests, build included); all boxes ticked; the hold is unit-tested only` | Dispatch the round-2 reviews, one at a time, on Sonnet (details below the table). At 0 blocking, write ready to land. |

Round-2 reviews:
- `./wf dispatch spec-review cs20-spec2 <brief> --cwd ~/projects/neoApp-connected-system-20 --model sonnet --builder-provider anthropic`, then the same with `standards-review` as `cs20-std2`.
- Brief them from `briefs/cs20-spec1.md` and `briefs/cs20-std1.md`, plus fix round 1, 1b and 1c below. Review from `77f1336`, or from `1d44750` now that the branch is rebased.
- Move each pane into tab `wS:t2`.

What the successor should know:
- **The branch.** `connected-system-20` at `dc20248` or later, rebased onto `1d44750` (gt26 included). Not pushed. The worktree is `~/projects/neoApp-connected-system-20` and now has a real `node_modules` (from `npm ci`), so `./wf check` can build there.
- **fix1c asks for:**
  - Keep 20's scope.
  - The early-press runs are the runtime proof. The hold branch is proven by unit tests only, written honestly in the Slice 10 box and Comments.
  - Do not touch `blendPoses`.
  - Then, in order: Status to not done, `./wf check` green, tick the box, Status done, `./wf check` green again.
- **Late-press runtime cases.** They failed in try8, 8b and 8c (490.87 px on the desktop's far day, 239.6 px on the phone's far day). That is expected, because the blend never yields a usable pose. The cases should be marked as not reachable, not dropped silently: the reviewers should check this. A full run8 had not run as of `dc20248`.
- Under the user's wrap-up (11:56 EST), start nothing new.

## State

09:47 EST: builder `cs20` (Opus) started on `connected-system-20` from `master` at `77f1336`.

**11:45 EST state:** cs20 is on fix round 1b in `wS:p2` (the hold-or-run-on rule during the move in, run8, then `./wf check` in the right order). Last commit `a51889d`, rebased onto `1d44750`. The next step is re-review, spec2 and std2 on Sonnet. No other pane is open.

**11:56 EST, from cos37, the user's word: wrap up.** Finish 20 (fix round 1 and the round-2 reviews) to ready to land, start nothing new, then hand over and end with the done line.

## Tickets

| Ticket | Builder (pane, model) | Commit | Spec review | Standards review | State |
|---|---|---|---|---|---|
| connected-system 20, drag orbits the rock | `cs20`, `wS:p2` (tab "Lane A: connected-system 20 (opus)"), Opus; dispatch gave rung `trusted` | `adebd21` | `cs20-spec1`, Sonnet, `wS:p4` (moved into the lane tab), `briefs/cs20-spec1.md`: `DONE spec-review cs20-spec1: 4 findings, none blocking (1 should fix, 2 to file, 1 minor)`. Pane closed; findings in `briefs/cs20-spec1-findings.md` | `cs20-std1`, Sonnet, `wS:p5` (moved into the lane tab), `briefs/cs20-std1.md`: `NEEDS standards-review cs20-std1: review complete with 4 findings; may the three scratch items above be deleted, since my delete was denied?` (1 blocking, 3 other). Pane closed; findings in `briefs/cs20-std1-findings.md` | Fix round 1 sent (`briefs/cs20-fix1.md`) | 09:47 EST: building (`briefs/cs20-build.md`). Built: see below. Spec review 1 started |

**cs20's done line:** `DONE builder cs20: 20 committed on connected-system-20 at adebd21, 879 tests green, runtime run6 124/124; ./wf check fails only at build because of the linked node_modules (same on master); turning is pointer-only by the user's word; fixes after 14bb4aa not yet reviewed`

- `src/` changes stay within the ticket's files: `NeoViewLayer.tsx`, `copy.view.ts` and its test, a new `neoViewOrbit.ts` and its test, and `track.test.ts`.
- `./wf check`: plans, typecheck, lint and tests pass (74 files, 879 tests). The build fails because the worktree's `node_modules` is a symlink to the main checkout's, and Turbopack will not resolve `next` outside the root. `./wf baseline -- npm run build` fails the same way on master. `npx next build --webpack` passes on the branch. The ticket's `./wf check` box is left unticked for a run where `node_modules` is real.
- Runtime check: run6 passed 124 of 124 (both sizes, both days). Run4 passed 17 of 17 (keys, a drag during the move in, reduced motion).
  - On the phone, the rock's lowest row sits 29 to 38 px above the caption. On the desktop, the rock stays at least 73 px right of the caption column.
  - Touch was tested with CDP touch events in headless Chromium.
  - Not seen: the feel of the drag, a real phone, a real GPU, a screen reader, a pinch, a drag during the tour's rock beat, and 1877x1057.
- The arrow keys turned the view in the first build; they are now removed. The hint reads "[ and ] step between NEOs. A drag turns the view around the rock. Esc leaves this view."
- Decided without the user:
  - Previous and Next go back to the next view's own angle, easing from the turned camera.
  - A drag or wheel during the move in re-bases the move on the current pose and settles in 0.35 s.
  - One wheel notch moves about 10 % farther on a log scale, clamped to 1x to 2x of the view's distance. A pinch uses the same clamp; it was added so two fingers do not move the track behind the view.
- Left open: after a turn, the card's Earth sentence can claim Earth is on screen when it is not. The fix is in `NeoViewHud.tsx`, which the ticket does not allow.
- The builder's own review subagents ran on `14bb4aa`. The commits after it are covered by spec1's brief.

**cs20-spec1, in short.** The reviewer ran `./wf check` itself. Tests passed (879). The build failed with the known symlink error, and the plans step failed on done-with-open-boxes because the `./wf check` box is unticked. `npx next build --webpack` passed. Runtime check `spec1` on port 3077: 155 passed, 0 failed. A probe of a drag during beat 4 and a pinch on the phone passed. Its server is stopped, and its scratch files are in `/tmp/claude-1000/s/031574984567/scratchpad/`.
1. Should fix: a drag during the move into a view makes the camera lurch about 6 times faster. `NeoViewLayer.tsx:267-274` and `:490` finish the move in 0.35 s with an ease-out instead of cancelling it. This was judged from the math and the frame steps, not by eye.
2. To file, high priority: after a turn, the card's "Earth is 28 degrees …" sentence is false; the edge marker says 113. The fix is in `NeoViewHud.tsx`, which this ticket does not own.
3. To file: at 390x844 on the far day, Earth can hide under the caption with no edge marker (`neoView.ts:235-242`).
4. Minor: `NeoViewLayer.tsx:329` swallows clicks for 350 ms after any drag, so a quick tap after a touch drag can be lost.

**cs20-std1, in short.** The reviewer ran `./wf check` itself:
- Tests: 879 passed.
- Plans: failed, done-with-open-boxes.
- Build: failed, the symlink error.
- `next build --webpack` in a scratch copy: passed.
- Runtime check `std1` on port 3072: 155 passed, 0 failed.

Findings:
1. **Blocking:** `./wf check` fails, on the plans and build steps.
2. Other: the card's Earth sentence is false after a turn (`NeoViewHud.tsx:353-356`, computed from the unturned `stop.pose`). This is the same as spec1's finding 2.
3. Other: the test "a drag does not call exit()" cannot fail (`neoViewOrbit.test.ts:212-225` never passes `control`). Putting `exit()` back in the drag handler, or in the wheel handler, fails no test.
4. Other: a trackpad pinch is about 10 times weaker at a NEO view (`NeoViewLayer.tsx:367-373` drops ctrlKey and `WHEEL_PINCH_MULTIPLIER`). Its page size also differs from `trackController.ts:53-65`.

No test caught these mutations:
- A drag or the wheel exiting the view again.
- Every variant of the re-base during the move in.
- The click after a drag no longer swallowed.
- The Earth marker ignoring the caption column.
- The turn not reset on a new NEO.
- The pitch and zoom clamps removed at pose level.
- The drag threshold, the wheel rate, and later drag moves being claimed.

**Fix round 1 (`briefs/cs20-fix1.md`, sent at about 11:00 EST).**
- B1: give the worktree a real `node_modules` (remove only the symlink, then `npm ci`). `./wf check` must then be green, build included, before the box is ticked.
- B2: spec1's lurch. A drag during the move in cancels the move and turns from the current pose. This is the ticket's Slice 10 box, so I count it as blocking. Proof: a unit test, and a per-frame step case in the runtime check.
- B3: make the no-exit test able to fail for the drag and for the wheel.
- Also asked:
  - tests for the mutations that survived;
  - the trackpad pinch through the track's shared wheel normalization;
  - swallow only the one click after a drag's pointerup.
- Then rebase onto `origin/master` (gt26), run `./wf check`, and run the runtime check `run7`.

**Fix round 1 result.** `NEEDS builder cs20: committed at a51889d (not pushed; boxes ticked: tests-first, runtime, keyboard/screen reader, Slice 10; ./wf check open). A press early in the move into a NEO view leaves the rock a dot under the caption or off screen (run7), so which should the drag during the move in do: (a) keep the hold as it is, (b) let the move run on and turn where it arrives (my pick), or (c) hold only once the rock is in frame?`
- B1 done: npm ci on a real `node_modules`. Typecheck, lint, 888 tests and build pass. Plans still fails, because Status says done while the check box is open.
- B2 done in code: the press frame step is 0 px, against 1516 px the frame before. But an early press leaves the rock unseen. Run7: 158 passed, 1 failed (the close-day early hold: the rock is a sub-pixel dot).
- B3 done: input handling moved into a pure `createNeoViewInput`. Every listed mutation now fails a test.
- Pinch: uses the track's shared `wheelDeltaU` and `pinchDeltaU`.
- Click: only the one click after a drag is dropped.
- Rebased cleanly onto `1d44750`, with gt26 underneath.
- No file outside the list was changed.

**Decided without the user (by me), about 11:30 EST, sent as `briefs/cs20-fix1b.md`:** this is option (c). It fails the product-question test's part (c), because it is easy to walk back, and Slice 10 rule 1 together with the budget settles most of it.
- A press during the move in holds the camera only when the held pose sits within the wheel's 2x range of the rock and the whole rock clears the caption.
- Otherwise the move keeps its own timing, and the drag turns where it arrives.
- Proof asked: run8, with early presses at both sizes on both days.

Plans circularity: Status goes back to not done, then `./wf check` must be fully green, then the box is ticked and Status set to done, then the check runs once more.

Dispatch, spec1: "same-provider review: sonnet reviews a build from its own provider (anthropic) because every other provider's spec-review row is paused or out of usage (paused: [2] gemini-4-hydrogen-low until 2026-12-13T00:16:00-05:00, [3] gemini-4-hydrogen-medium until 2026-12-13T00:16:00-05:00; out of usage: [4] grok-4.7)"

`briefs/cs20-build.md` in short: the ticket; 05's pose and Comments (wheel decided, the "Earth is off screen" sentence, NeoViewHud.tsx not its file); VariantC's OrbitControls and the drag shots by path; the runtime check at both sizes and both days with a `--label` check.mjs in `runtime-checks/2026-12-06-ticket-20/`; the builder sets Status and ticks boxes; no push.

10:05 EST: the user's arrow-key answer sent to `cs20` (`briefs/cs20-arrows.md`, via `./wf dispatch --resume`): turning is click-drag only, no arrow key turns the view, ArrowUp/ArrowDown stay free for NEO stepping (guided-tour 25), the keys hint and the ticket's keyboard bullet and box are edited to match, with the user's words in Comments.

10:06 EST, from lead-coord1: new grant, permissions.md "Before going away" item 4 (`da2ef90`). I may answer Yes on approval cards in this repo's panes whose command stays inside the repo and its worktrees. Cards with sudo, permission or settings files, pushes other than to master or a ticket branch, deletes outside a worktree, or money still go to the user, listed under "Waits on the user".

From lead-coord2, who took over from lead-coord1: guided-tour 26 landed on master (`8950a5d..8bd9ee1`). It edits 3 lines of `src/lib/scene/track.ts` (a stop's name is now the NEO's name). cs20 rebases onto it before its ready to land. If the conflict is awkward, gt26's standards review says the change could move to the caller through `getKnownNeo(id)?.name`.

## Waits on the user

- **Answered by cos37: cs20-std1's scratch copies.** The reviewer's own `rm -rf` was refused, and it asked whether `/tmp/claude-1000/s/218683222192/scratchpad/copy`, `mut` and `copy.tar` may be deleted. The chief of staff's answer: leave them alone, a reboot clears them, nothing to ask the user.
- **Answered, 2026-12-11 about 10:02 EST (relayed by cos37; permissions.md `da2ef90`):** arrow keys or drag to turn the NEO view? The user: "no it should be click drag like prototype." Sent to the builder at 10:05 EST.

## Decided without the user

- About 12:12 EST, ticket 20. The builder (`NEEDS` at `dc20248`, 12:11) found that every move into a NEO view hides the rock until a last-frame jump (`blendPoses` in `neoView.ts`, not this ticket). So a late press can never hold in the browser. Its options:
  - widen 20 to fix the blend;
  - give the move its own ticket;
  - land 20 with the early-press proof and the hold branch tested by unit tests only.

  I picked the third, because under the user's wrap-up a wider 20 is new work. The blend goes under To file. Sent as `briefs/cs20-fix1c.md`, together with the order for Status, `./wf check` and the box.
- About 11:30 EST, ticket 20: a drag or wheel during the move into a NEO view holds the camera only when the hold leaves a usable view of the rock (within the wheel's 2x range, rock clear of the caption); otherwise the move runs on and the drag turns where it arrives. Builder's options were (a) always hold, (b) always run on, (c) this. Grounds: Slice 10 rule 1 plus ticket 18's budget; easy to walk back.

## To file

- **Every move into a NEO view hides the rock until a last-frame jump** (`blendPoses` in `src/lib/scene/neoView.ts`). Ticket 20's hold during the move can therefore never apply in the browser. Found by cs20 at `dc20248`.
  - It happens on every move, from Earth and by Next NEO, at both sizes and on both days: the rock stays off screen or under the caption until the last frame, then jumps 220 to 1030 px.
  - The camera moves on an arc about the rock, but the look-at point moves in a straight line from the far start pose.
  - An undisturbed move does the same, frame for frame, so this is likely guided-tour 05's. Not checked on master.
- **High priority:** after a turn at a NEO view, the card's Earth sentence is false. It says "Earth is 28 degrees …" while the edge marker says 113. The sentence comes from `NeoViewHud.tsx:353-356`, which computes it from the unturned `stop.pose`. Ticket 20 makes the false number reachable but does not own that file. From cs20-spec1 (finding 2) and cs20-std1 (finding 2).
- At 390x844 on the far day, Earth can hide under the caption with no edge marker (`neoView.ts:235-242`). From cs20-spec1, finding 3.

## Friction

- The `wM` workspace is gone; dispatch put the builder in my own workspace `wS`, in a new tab "Lane A: connected-system 20 (opus)".

- 10:07 EST: my `git commit -am` (`aeb873d`) also took lead-coord1's uncommitted lines in `lead-coord1-digest.md`, since we share this checkout. The text is theirs, unchanged, and pushed under my message. From now on I stage only my report by path.

## Models that ran

- Coordinator: Claude Opus 5.5 (`claude-opus-5-5`).
- Builder 20: Assignment row `builder` / `claude` / `opus`.
- Reviews of 20, round 1: `spec-review` and `standards-review` / `claude` / `sonnet`, same-provider (agy paused, grok out of usage).
- Subagents that read panes: Sonnet.

NEEDS coordinator pc-coord10: context past 150k; connected-system 20 built at d5db1e5 (./wf check green, 938 tests, all boxes ticked, hold unit-tested only, blend filed); round-2 Sonnet reviews and ready to land left to a successor
