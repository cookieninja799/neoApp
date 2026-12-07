# Spec Review: connected-system-13 (Ticket 13)

Branch: `connected-system-13` at `68c62b7`
Base: `6b56940`
Ticket: `docs/plans/connected-system/issues/13-pullback-every-load.md`
Parent spec: `docs/plans/connected-system/spec.md` (Slice 4, Slice 10 rules 1 and 4; `docs/VISION.md` principle 1)
Checks: `./wf check` passed on `68c62b7` (289 tests, per brief; not rerun).

## Findings

No blocking or non-blocking spec findings.

## Item-by-item verification

1. **Pull-back plays on every page load and every reload, not once per tab session**
   - `src/lib/scene/opening.ts` (`planOpening`): `skipPullback` is now `input.reducedMotion` only. When `reducedMotion` is `false`, `planOpening` returns `startStop = getFirstVisitLandingStop(track, false)` (`earth`) and `playPullback: true` on every call.
   - `src/components/Scene/TrackLayer.tsx`: the opening `useEffect` calls `sceneController.open({ reducedMotion })` without reading or writing `sessionStorage`.
   - `src/lib/scene/trackController.ts`: `open` runs once per controller lifetime (the `opened` guard prevents a resize/track rebuild from restarting the opening) and calls `moveToStop(getTodayStop(t), true)` when `plan.playPullback` is `true`.

2. **Skipped under reduced motion**
   - `src/lib/scene/opening.ts` (`planOpening`): when `input.reducedMotion` is `true`, `startStop` is `getTodayStop(track)` and `playPullback` is `false`.
   - `src/lib/scene/trackController.ts` (`open`): sets `trackPosition` to Today and does not call `moveToStop`, leaving `pullbackActive` `false`.

3. **Wheel, key, or Skip button stops the pull-back**
   - `src/lib/scene/trackController.ts`: `skip()` calls `beginInput()` and `finish(today.trackPosition)` (lands on Today). `scrollBy()` calls `beginInput()` (cancels `motion` and sets `pullbackActive` to `false`) and applies `wheelDeltaU` to `trackPosition`, leaving the camera where the wheel put it without restarting on the next input. `step()`, `escape()`, `togglePlay()`, and `goToStop()` all call `beginInput()` first.

4. **No storage persistence remains for the opening**
   - `git grep -n -E "sessionStorage|pullback-seen|seenThisSession|hasSeenPullback|markPullbackSeen|browserSessionStorage|FlagStorage|PULLBACK_SEEN_KEY" connected-system-13 -- src/` returned no matches.
   - `git grep -n -E "Storage|storage|pullback" connected-system-13 -- src/components/Scene/ src/lib/scene/` returned only in-memory `pullback` / `pullbackActive` state in `TrackReadout.tsx`, `sceneState.ts`, `trackController.ts`, and `trackController.test.ts`.

5. **Removed code in `opening.ts` and tests**
   - `src/lib/scene/opening.ts`: removed only what the ticket retires (`PULLBACK_SEEN_KEY`, `OpeningInput.seenThisSession`, `FlagStorage`, `hasSeenPullback`, `markPullbackSeen`, `browserSessionStorage`, and the `|| input.seenThisSession` check). `CAPTION_WINDOW`, `Caption`, and `captionAt` are unchanged.
   - `src/lib/scene/opening.test.ts`: removed the session-flag tests (`describe("the session flag", ...)` and `"a reload in the same session: opens on Today, no pull-back"`), replaced with `describe("planOpening: every page load", ...)` covering Earth opening, repeated calls, and reduced motion. All `captionAt` tests are intact and unweakened.
   - `src/lib/scene/trackController.test.ts`: removed `seenThisSession` from `controller.open(...)` calls and removed `"a reload in the session opens on Today, still"`. All remaining tests are intact and unweakened.

6. **Do new or changed tests fail before the change?**
   - Against `6b56940`, `OpeningInput` required `seenThisSession: boolean`, so the updated `opening.test.ts` and `trackController.test.ts` fail `tsc --noEmit` on the missing property (as the builder noted). At runtime in Vitest (without type-checking), `undefined` is falsy so `input.reducedMotion || input.seenThisSession` evaluates the same as `input.reducedMotion`.

7. **File ownership**
   - Owned files edited: `src/lib/scene/opening.ts`, `src/lib/scene/opening.test.ts`, `src/components/Scene/TrackLayer.tsx` (opening effect and unused imports only), `docs/plans/connected-system/spec.md` (Slice 4 note and ticket 13 status row).
   - Non-owned files not edited: `track.ts`, `trackController.ts`, `sceneState.ts`, `copy.opening.ts`, `SceneHud.tsx`.
   - `src/lib/scene/trackController.test.ts`: in addition to removing `seenThisSession` from `open(...)` calls, the builder deleted `"a reload in the session opens on Today, still"` (6 lines), which tested the retired flag and could not compile without `seenThisSession`.
   - Standard ticket/verification artifacts added/updated: `docs/plans/connected-system/issues/13-pullback-every-load.md` and `docs/plans/connected-system/runtime-checks/2026-12-06-ticket-13/`.

8. **Runtime-check README and screenshots**
   - `docs/plans/connected-system/runtime-checks/2026-12-06-ticket-13/README.md` reports pull-back durations of 4.60–5.47 s across load and reload on both `?fixture=far` and `?fixture=close` at 1280x800 and 390x844 (under the 6 s cap), with `sessionStorage` empty (`[]`).
   - Inspected screenshots via `git show`:
     - `desktop-far-reload-1-opening.png` (1280x800): Earth large in center, Skip visible, slider at Earth.
     - `desktop-far-reload-2-mid-pullback.png` (1280x800): mid-pullback between Earth and Moon, Skip visible.
     - `desktop-far-reduced-reload-today.png` (1280x800): reduced-motion reload lands on Today, no Skip button.
     - `phone-far-reload-1-opening.png` (390x844): Earth large in center, Skip visible, slider at Earth.
     - `phone-far-reload-3-today.png` (390x844): ends on Today, no Skip button.
   - Caveat noted in README: headless software GL only (SwiftShader), with the clock held from page start for opening frames so slow dev-server first-frame compilation would not eat the 5–6 s wall-clock move.

9. **`Decided without the user:` lines**
   - Ticket body (`every page load, not once per session`): already superseded by the user's confirmation on 2026-12-06 20:33 EST ("every page load, send 13 out"). Does not need to go to the user.
   - Ticket Comments (deleting `"a reload in the session opens on Today, still"` in `trackController.test.ts`): appropriate cleanup of a dead test for the retired flag; no user-facing impact and does not need to go to the user.
