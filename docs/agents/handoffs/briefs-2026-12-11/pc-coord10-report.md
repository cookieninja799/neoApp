# pc-coord10 report (coordinator, main PC, 2026-12-11)

Coordinator `pc-coord10`, Claude Opus 5.5, `supervised`, pane `wS:p1`. Brief: [coordinate-pc-10.md](coordinate-pc-10.md). Briefs I write are in my session scratchpad, `/tmp/claude-1000/s/131079214479/scratchpad/briefs/` (lost on reboot; each is summarized below).

No Antigravity until 2026-12-13 00:16 EST: reviews of 20 run on Sonnet (`--model sonnet --builder-provider anthropic`).

## State

09:47 EST: builder `cs20` (Opus) started on `connected-system-20` from `master` at `77f1336`.

## Tickets

| Ticket | Builder (pane, model) | Commit | Spec review | Standards review | State |
|---|---|---|---|---|---|
| connected-system 20, drag orbits the rock | `cs20`, `wS:p2` (tab "Lane A: connected-system 20 (opus)"), Opus; dispatch gave rung `trusted` | `adebd21` | `cs20-spec1`, Sonnet, `wS:p4` (moved into the lane tab), `briefs/cs20-spec1.md`: running | `cs20-std1`, Sonnet, `wS:p5` (moved into the lane tab), `briefs/cs20-std1.md`: running (same-provider line as spec1's) | 09:47 EST: building (`briefs/cs20-build.md`). Built: see below. Spec review 1 started |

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

Dispatch, spec1: "same-provider review: sonnet reviews a build from its own provider (anthropic) because every other provider's spec-review row is paused or out of usage (paused: [2] gemini-4-hydrogen-low until 2026-12-13T00:16:00-05:00, [3] gemini-4-hydrogen-medium until 2026-12-13T00:16:00-05:00; out of usage: [4] grok-4.7)"

`briefs/cs20-build.md` in short: the ticket; 05's pose and Comments (wheel decided, the "Earth is off screen" sentence, NeoViewHud.tsx not its file); VariantC's OrbitControls and the drag shots by path; the runtime check at both sizes and both days with a `--label` check.mjs in `runtime-checks/2026-12-06-ticket-20/`; the builder sets Status and ticks boxes; no push.

10:05 EST: the user's arrow-key answer sent to `cs20` (`briefs/cs20-arrows.md`, via `./wf dispatch --resume`): turning is click-drag only, no arrow key turns the view, ArrowUp/ArrowDown stay free for NEO stepping (guided-tour 25), the keys hint and the ticket's keyboard bullet and box are edited to match, with the user's words in Comments.

10:06 EST, from lead-coord1: new grant, permissions.md "Before going away" item 4 (`da2ef90`). I may answer Yes on approval cards in this repo's panes whose command stays inside the repo and its worktrees. Cards with sudo, permission or settings files, pushes other than to master or a ticket branch, deletes outside a worktree, or money still go to the user, listed under "Waits on the user".

From lead-coord2, who took over from lead-coord1: guided-tour 26 landed on master (`8950a5d..8bd9ee1`). It edits 3 lines of `src/lib/scene/track.ts` (a stop's name is now the NEO's name). cs20 rebases onto it before its ready to land. If the conflict is awkward, gt26's standards review says the change could move to the caller through `getKnownNeo(id)?.name`.

## Waits on the user

- **Answered, 2026-12-11 about 10:02 EST (relayed by cos37; permissions.md `da2ef90`):** arrow keys or drag to turn the NEO view? The user: "no it should be click drag like prototype." Sent to the builder at 10:05 EST.

## Decided without the user

Nothing yet.

## To file

Nothing yet.

## Friction

- The `wM` workspace is gone; dispatch put the builder in my own workspace `wS`, in a new tab "Lane A: connected-system 20 (opus)".

- 10:07 EST: my `git commit -am` (`aeb873d`) also took lead-coord1's uncommitted lines in `lead-coord1-digest.md`, since we share this checkout. The text is theirs, unchanged, and pushed under my message. From now on I stage only my report by path.

## Models that ran

- Coordinator: Claude Opus 5.5 (`claude-opus-5-5`).
- Builder 20: Assignment row `builder` / `claude` / `opus`.
