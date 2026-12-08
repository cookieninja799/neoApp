# Standards review: connected-system 17 at `f61dcd2` against `master`

**Verdict: does not pass.** 2 blocking findings, 7 others.

**Check (quoted, not rerun):** `check-2026-12-08T01-41-13-774Z.log` in the builder's worktree: "Check OK: plans, agents, typecheck, lint, test, build", 45 files, 508 tests passed. The log is from 20:41 and `f61dcd2` was committed at 20:52, after `rc.mjs` was edited, so the check did not see the final `rc.mjs`. No source file changed in that commit.

Paths below are on `connected-system-17`. `RC` = `docs/plans/connected-system/runtime-checks/2026-12-06-ticket-17/`.

## Blocking

### 1. BLOCKING: `rc.mjs` no longer tests what a visitor can do (`RC/rc.mjs:180`, `:256-291`)

The answer to the brief's question is no. `domClick` calls `el.click()`, which fires `click` only, with no `pointerdown`.

- **The app stops the ruler on `pointerdown`.** `RulerHud.tsx` (`stopOnPress`) calls `rulerController.stop()` for any press outside the ruler, the stop buttons included. A real tap on "All of today's NEOs" after pausing therefore removes the pulse. `domClick` on `stop-today` (`:276`) skips that, so the camera arrives with the pulse still engaged.
- **Running to the end does not give that frame either.** `rulerController.tick` sets `idle` at `u >= 1`, and `RulerLayer` then hides the pulse. So the four "Today stop, pulse engaged" shots show a state the visitor cannot reach this way. (A pause timed just short of the end could look similar; the script does not do that.) The ticket's checked box "the pulse visible as a soft glow at the Today stop" rests on these shots. The `stop-today` DOM click predates the rebase round.
- **Phone:** the ruler controls are inside the closed "More" fold (`hidden`). The script presses them without opening it, so it does not show that a visitor can reach them, or what the screen looks like with More open while the ruler runs.
- **A missing control passes silently.** `domClick` does nothing when the selector matches nothing. The Playwright clicks it replaced would have thrown.
- **It was applied to desktop too**, where the controls are visible and need no workaround.

Fix: on phone, tap `readout-more`, then use real `locator.click()` / `tap()` everywhere. Capture the pulse in a state a visitor gets (a run in progress, or paused by the ruler's own button).

### 2. BLOCKING: the runtime-check evidence is false at `f61dcd2` (`RC/README.md:6`, `:20-27`)

Rule: `docs/agents/merge-danger.md`, "Evidence here" ("Say plainly what wasn't shown at runtime"). The rebase round regenerated all the shots and did not touch the README.

- It says the ruler shots were "kept from round 3" and "unchanged from round 3". All 8 changed in `f61dcd2`.
- It says the cyan-white arc is visible "in all 8 shots". I opened the PNGs. **`phone-close-ruler-today.png` and `phone-far-ruler-today.png` show no pulse.** The two phone mid shots show at most a sliver at the very top edge, behind the title card. On desktop it is an arc along the top edge or corners, not a ring near the 10 / 100 LD rings. `visible: true` is the object's flag, not what is on screen.
- The readouts are stale:

| Shot | README | PNG |
|---|---|---|
| desktop-far-ruler-mid | 8.52 LD | 43.2 LD |
| phone-far-ruler-mid | 18.7 LD | 59.3 LD |
| desktop-close-ruler-mid | 6.63 LD | 3.39 LD |
| phone-close-ruler-mid | 6.75 LD | 10.5 LD |
| desktop-far-ruler-today | 369 LD | 372 LD |

- The "mid-travel" frames barely traveled: the clock reads "light time traveled 0 s" (desktop close) and "2 s" (desktop far).
- The luminance figures at `:14-17` are the round-5 ones; the builder's rebase report gives different numbers (98.2 against 99.0, and so on).

The user's 2026-12-07 comment on this ticket (the light is not seen traveling to the rings) makes this the part the evidence most needs to be right about. Whether the pulse itself must change is for the spec review.

## Not blocking

### 3. The builder's final report has no Evidence or Merge danger section

Rule: `merge-danger.md`, "Where the template goes" and "Evidence here". The rebase report (the last one, read from pane `wK:p2M`) has a Summary only, and names no test that failed before and passes after. The round-5 report did have "Merge danger": "One-way doors: None" is correct (no deploy, key, secret or history door in the diff). Its blast radius, "Scene (procedural NEO rock meshes)", is too narrow for the branch, which also changes the lights, every rock's overview glow and the light pulse. Use the Scene as the radius and say all three.

### 4. Rock build cost: true on first open, not after leaving (`src/components/Scene/RockyNeo.tsx:54-92`)

Confirmed in code: nothing is built on mount, and opening a NEO view builds that one rock. But from reading the code (not run): on Back or Next NEO, `isTarget` goes false while `activated` is still false, so the geometry is disposed and the mesh gets `EMPTY_GEOMETRY` while still visible. The next frame (`:71`) sees `visible`, sets `activated`, and **builds the same rock again**. So the departing rock blanks for a frame, costs a second build during the camera move, and is then kept. Setting `activated` when `isTarget` is true would fix it. No test covers the lazy rule.

### 5. Every rock now re-renders on every Scene state change (`RockyNeo.tsx:48`) (judgement call)

`useSceneState()` re-renders "when any field changes", including `trackPosition`, which changes each frame in the pull-back and ruler runs. With 20 NEOs that is 20 React re-renders a frame, to read `neoViewTarget`. Select that one field, as `SceneLights` reads the store directly.

### 6. Colors and light are not named as drawn (VISION principle 3; ticket "What to build")

The ticket says "the shape, craters, colors and light are invented and stay tagged `drawn`". The only tag a visitor reads is "View, shape and spin: DRAWN". "Shape" can cover craters; the warm tan of a Potentially hazardous rock and the sunlight (which now turns with the camera on backlit rocks) are not covered. The branch adds or changes no visitor string, and `copy.view.ts` is outside "Files you own", so this may be a follow-up.

### 7. Left behind by the rounds (smells, judgement calls)

- `sceneLights.ts:71`, `:94`: hemisphere `skyColor` / `groundColor` are identical in both rigs, blended in `blendLightRig`, and never applied by `SceneLights.tsx`. Dead.
- `rockGeometry.ts:164`: `rockFaceCount`'s `hazardous` argument is now ignored, and the test still loops over it.
- `rockGeometry.ts:320`: `Math.min(ROCK_RADIUS_MAX, 1.249)` is always 1.249. It copies `NEO_VIEW_ROCK_REACH` from `track.ts` as a literal, and the 1.3 bound test can no longer fail at the top.
- `pulseProfile.ts:29` and `:69`: the profile is written twice, in TypeScript and in GLSL. `pulseIntensity` has no production caller, so its 5 tests do not check what is drawn.
- `rc.mjs:155-232`: crop code for round-by-round eyeballing; it writes to a fixed `/tmp/cs17-crop-*` path, and the nearest-NEO crop is made only to be deleted.

### 8. Stale comments and decision records

- `RockyNeo.tsx:36`: "~8 ms per desktop rock"; the README measures ~14.3 ms desktop, ~7.7 ms phone. No committed script reproduces either.
- Ticket "Decided without the user" entries still give 6 vs 10 craters and broad ridges 0.19 vs 0.15 (code: 16 vs 22, 0.15 vs 0.14), pulse widths 0.025 / 0.28 / 0.85 (code: 0.018 / 0.14 / 0.90), and fill color `#7ea4d4` at 0.22 (code: `#6e95c4` at 0.25). Later "Fix round" lines change some of these, but the user reads the "Decided" lines as current.

### 9. Camera-aware key light (`sceneLights.ts:134`, `:141`) (judgement call)

`neoViewKeyPosition` switches hard at `dotCam >= 0.45` and flips side at `dotRight < -0.05`. While the camera moves (into, out of or between NEO views) crossing either line would jump the light in one frame. Not seen running. The tests check one case well on each side of 0.45, with nothing at the boundary or on the side flip. The departure from the ticket's "from `SUN_DIRECTION`" is recorded in the ticket; judging it belongs to the spec review.

## Checked, no finding

- **Files:** every changed source file is in "Files you own". `NeoViewLayer.tsx` is untouched.
- **Visitor strings:** none added or changed in the diff.
- **Tests:** none loosened to pass. The "distinct silhouette" test was replaced by the stated shape trait, and the "no crack" and crater-bowl tests are stronger than before.
- **Gates:** no lint rule, gate or model changed. `rc.mjs` gives no pass or fail verdict, so the stub-checker run in the role card does not apply.
