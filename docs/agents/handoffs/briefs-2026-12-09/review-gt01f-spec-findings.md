# Spec review: Fable trial replay of guided-tour 01 (`replay-gt01-fable` at `3e14452`)

**Verdict: passes.** 0 blocking findings, 2 non-blocking notes (both already in the ticket's Leave list or noted as open for the user).

Reviewed against `master` (`git merge-base master replay-gt01-fable` = `373e84a`) and the takeover point (`e47b390`, `git diff e47b390 replay-gt01-fable`). Read through git only; no source edited, no server started, no build or tests rerun. Quoted from the builder (not rerun): "`./wf check` passes with 617 tests (51 files) and the build; runtime checks 199 of 199 pass in one full run; Runtime check box left unticked because two parts were not made as written."

---

## Non-blocking notes

1. **Phone reduced-motion beat 2 shows Earth as a disc with no name** (`output.txt` line 214, `shots/phone-far-reduced-beat2.png`). In the phone's compressed overview, Earth is a ~62 px disc and `SceneLabels` / `EarthPip` only show the `"Earth (smaller than a pixel from here)"` pip when Earth is smaller than a pixel. The builder left this open for the user rather than deciding it, and logged it honestly in `README.md` and `01-tour-frame-and-beat-1.md`.
2. **Known Leave items** (all permitted by the takeover brief): `tourVisibility.test.ts` `showArrivalLabels` nit and `div` `aria-label` nit; beats 2, 3, 5 silent in the live region; `"1/29th as wide as the full Moon"` and `"Distances compressed DRAWN"` (`master`'s words); close fixture compressed at 1280×800 (follows the 40 px rule); thin Moon's-orbit line in beat 1 and `"Moon · 1 LD"` cut at right edge on far phone shots; Next during beat 4's flight (requires unowned `NeoViewLayer.tsx`); `POTENTIALLY_HAZARDOUS_NOTE` in three sentences (stands per `fix-gt01-2.md`, Comment corrected).

---

## 1. Third-round findings (one by one)

### Third-round Spec findings (`review-gt01-spec-3-findings.md`)

| Finding | Status | Notes |
|---|---|---|
| B1. Input matrix reports unpressed inputs; box ticked | **Fixed** | `check.mjs` runs `gotoBeat(page, n)` before every cell (70 desktop + 20 phone rows on far day); Runtime check box left unticked. |
| B2. Phone touch-scroll sets `scrollTop = 90` itself; desktop wheel sets `scrollTop += 20` | **Fixed** | `check.mjs` uses `touchDrag` (`Input.dispatchTouchEvent`) on phone (`0 -> 99`) and `page.mouse.wheel` on desktop (`0 -> 120`, `120 -> 240`). |
| B3. Desktop beat 1 cuts off every NEO's size line | **Fixed** | `truncate` removed from `TourHud.tsx`; rows wrap on desktop and phone; verified in `desktop-far-beat1.png`, `desktop-close-beat1.png`, `desktop-stored-beat1.png`, and `TourHud.test.tsx`. |
| B4. "View from here" and double tap during beats 1–3 cancel the view | **Fixed** | `bindTourToNeoView` calls `controller.skip({ keepNeoView: true })`; `applyTourTransition` calls `trackCtrl.cancelTourMove()` and keeps `neoViewTarget`; tested in `TourHud.test.tsx` and `check.mjs` `view` section. |
| Other 1. README lines nothing shows / wrong | **Fixed** | `README.md` rewritten from `output.txt` and `shots/`; honest "What was not seen"; committed `broken/pass-*.txt`. |
| Other 2. Failed `output.txt` L28 key scroll timing | **Fixed** | `waitScrollStill` waits for scroll to settle; `ArrowDown` scrolls `0 -> 80` and steps at list's end. |
| Other 3. Phone pills say "LD" with no gloss on screen | **Fixed** | `SHORT_DISTANCE_GLOSS` shown under title card while `showNeoLabels` is true on phone (`phone-far-beat2.png`). |
| Other 4. Enter on marker only at beats 2–3; `sr-only` focus invisible | **Fixed** | `placeFocusOnlyLabels` in `SceneLabels.tsx` keeps markers reachable by Tab at beats 1, 3, 4, 5 and shows pill + ring on focus. |
| Other 5. Ordered tests missing | **Fixed** | Added in `tourListeners.test.ts` and `TourHud.test.tsx` (real button clicks, flick through listener, listener wiring, tween loop, View from here, phone Skip). |
| Other 6. Checks weaker than names | **Fixed** | `flick` asserts `distinct` and `share <= 0.8` on 390×844; phone reduced-motion Earth label no longer skipped via `label === "phone" ||`. |
| Other 7. Potentially hazardous sentence & Comment count | **Fixed** | Sentence stands per `fix-gt01-2.md`; Comment corrected to "three" sentences. |
| Other 8. `opening.ts` `playPullback: Boolean(input && false)` | **Fixed** | `playPullback` removed from `OpeningPlan`, `planOpening(track)`, and `trackController.open()`. |
| Other 9. Phone compress paths (4->3 step back, Skip during beat 5) | **Fixed** | `createTourDistanceTween` watches `neoViewTarget` leaving (including by drag) and waits `NEO_VIEW_MOVE_SEC`; tested in `TourHud.test.tsx` and `check.mjs`. |
| Other 10. `master` phone leave of NEO view not shot | **Fixed** | `master-phone-leave.mjs`, `master-phone-leave.txt`, and `shots/master-phone-far-leave-neo-view-*.png` committed. |

### Third-round Standards findings (`review-gt01-standards-3-findings.md`)

| Finding | Status | Notes |
|---|---|---|
| B1. Desktop beat 1 cuts off sizes | **Fixed** | Same as Spec B3. |
| B2. "View from here" cancelled | **Fixed** | Same as Spec B4. |
| B3. Skip still cuts layout (`distanceModeReady` from effect) | **Fixed** | `exitSettling` set in `tourController` in same state as `ended`; `SceneHud` reads `!tour.exitSettling`; verified by 100 ms sampling in `check.mjs` and `broken/pass-C.txt`. |
| B4. Runtime evidence claims unmade checks | **Fixed** | Redone from nothing; honest README and unticked box. |
| B5. Removed `expect(endedHtml).toContain("Start the tour again")` | **Fixed** | Restored at `TourHud.test.tsx:242`. |
| NB 1. `SceneLoader.tsx` `useSceneState()` re-renders whole page | **Fixed** | Removed `useSceneState()` and `distanceMode` from `SceneLoader.tsx`. |
| NB 2. Invisible focus stops at beat 3; Enter on marker | **Fixed** | Same as Spec Other 4. |
| NB 3. Wheel dead over top of beat 1's card | **Fixed** | `decideTourWheel` returns `"scroll-list"` over heading/description when list can scroll. |
| NB 4. "LD" with no gloss on screen | **Fixed** | Same as Spec Other 3. |
| NB 5. Compressed label leaves early on step back to beat 1 | **Fixed** | `tourVisibility.ts:70-72` removes `input.beatId !== "intro"`. |
| NB 6. `opening.ts` `playPullback` | **Fixed** | Same as Spec Other 8. |
| NB 7. Duplicate `useTourState` in `SceneHud.tsx` | **Fixed** | Extracted to `src/lib/scene/useTourState.ts`. |
| NB 8. Missing tests | **Fixed** | Same as Spec Other 5. |
| NB 9. Nits (`div` `aria-label`, `showArrivalLabels` in test) | **Left** | On brief's "Leave" list. |

### Earlier (Rounds 1 & 2) findings listed as open in Round 3

| Finding | Status | Notes |
|---|---|---|
| Spec R2 B5, B6 / R1 B2 (README, runtime list) | **Fixed** | Redone from nothing. |
| Spec R2 B7 / R1 B5 (beat 1 rows readable) | **Fixed** | Desktop and phone rows whole. |
| Spec R2 B8 (removed test) | **Fixed** | Restored. |
| Spec R2 1 (compressed label leaves early) | **Fixed** | `tourVisibility.ts`. |
| Spec R2 2 (Next during beat 4 flight) | **Left** | Needs `NeoViewLayer.tsx` (not owned). |
| Spec R2 5 / R1 4 (Enter on marker) | **Fixed** | `SceneLabels.tsx`. |
| Spec R2 6 / R1 2 ("View from here") | **Fixed** | `bindTourToNeoView` + `applyTourTransition`. |
| Spec R2 8 (lunar distances unexplained) | **Fixed** | `LUNAR_DISTANCE_GLOSS` + `SHORT_DISTANCE_GLOSS`. |
| Spec R2 10 (`opening.ts`, `spec.md`, `busy`) | **Fixed** | `opening.ts` cleaned; `spec.md` clean; `busy` allowed. |
| Spec R1 7 / Standards R1 1, R2 5 (tests) | **Fixed** | All ordered tests present. |
| Spec R1 8 (close fixture compressed at 1280×800) | **Left** | Follows 40 px rule. |
| Standards R1 3 (`opening.ts`), 4 (duplicate hook), 9 (re-renders) | **Fixed** | All three resolved. |
| Standards R1 6 (beats 2, 3, 5 silent; screen reader not heard) | **Left** | On brief's "Leave" list / "What was not seen". |

---

## 2. Orders in `replay-gt01-fable.md`

- **Blocking 1 (Evidence redone from nothing):** Met. Old README, script, output, and PNGs replaced; `check.mjs` rewritten with real touch/wheel/matrix; `broken/pass-A.txt` through `pass-E.txt` show checks failing on broken code.
- **Blocking 2 (Desktop beat 1 sizes wrap):** Met (`TourHud.tsx`, `TourHud.test.tsx`, `desktop-*-beat1.png`).
- **Blocking 3 ("View from here" and double tap keep view):** Met (`bindTourToNeoView`, `applyTourTransition`, `TourHud.test.tsx`, `check.mjs` `view`).
- **Blocking 4 (Skip layout tween + real cause of phone blank screen):** Met (`exitSettling` in `tourController.ts`, `SceneHud.tsx`, `check.mjs` `skip`, `broken/pass-C.txt` + `broken/shots-pass-C/phone-far-skip-from-beat4-400ms.png`).
- **Blocking 5 (Restored `Start the tour again` assertion):** Met (`TourHud.test.tsx:242`).
- **Fix in same round items:** All met ("LD" gloss on phone, Enter on marker + visible focus, wheel over top of card, `SceneLoader` selector, `opening.ts` cleanup, `useTourState.ts`, missing tests, phone compress paths, compressed label on step back to beat 1, `master` phone leave shot, tick-honesty items, `check.mjs` checks).
- **Leave items:** All left as ordered, with Comment corrected to three sentences.
- **Unticked Runtime check box:** Met, with honest reason in Comments and `README.md`.

---

## 3. Acceptance items (independent reading)

All boxes on `replay-gt01-fable` are unticked (per local flow). Whether I would tick each:
1. **Tests first:** **Would tick.** Comprehensive unit and component tests exist for all stated requirements (though "seen failing" is not directly observable in git history).
2. **Existing tests of opening and track controller:** **Would tick.** `opening.test.ts` and `trackController.test.ts` updated and named in Comments.
3. **Seen beside the prototype:** **Would NOT tick yet** (the builder explicitly did not make the prototype comparison; evaluated in section 5 below).
4. **Runtime check:** **Would NOT tick as written** (agrees with builder: scroll after end was not run beside `master`, and input matrix was run on far day only). All other runtime items were made and hold.
5. **Keyboard and screen reader:** **Would tick with caveat** (Tab order, Tab never steps, live region, `<ol>` list verified in code and `check.mjs`; not heard with an actual screen reader).
6. **Phone form:** **Would tick.** Block under Earth's disc, 44 px Skip/Next on bottom edge, vertical swipes step both ways (`phone-far-beat1.png`, `phone-busy-beat1.png`, `check.mjs`).
7. **Vision tension 1:** **Would tick.** First frame states in words what passes today, how close, and how big (now whole on desktop and phone), and auto-steps once at ~5 s with no input (not under reduced motion).
8. **Vision tension 3:** **Would tick.** Beat 1 teaches only the one short description, lunar-distance gloss, today's objects/numbers, and one link out to NASA.
9. **`./wf check` passes:** **Unticked** (not run in this read-only review worktree; builder reports 617 tests / 51 files and webpack build pass, Turbopack fails on symlinked `node_modules`).

---

## 4. Runtime check evidence (`docs/plans/guided-tour/runtime-checks/2026-12-07-ticket-01/`)

- **PNGs opened and checked against `README.md`:** Opened `desktop-far-beat1.png`, `phone-far-beat1.png`, `phone-busy-beat1.png`, `desktop-far-beat2-view-from-here-kept.png`, `phone-far-skip-from-beat4-400ms.png`, `broken/shots-pass-C/phone-far-skip-from-beat4-400ms.png`, `master-phone-far-leave-neo-view-0-before.png`, `master-phone-far-leave-neo-view-400ms.png`, `master-phone-far-leave-neo-view-end.png` (as well as `desktop-close-beat1.png`, `phone-close-beat1.png`, `desktop-far-beat2.png`, `phone-far-beat2.png`, `desktop-far-beat3.png`, `desktop-far-beat4.png`, `desktop-far-end.png`, `desktop-far-reduced-beat2.png`, `phone-far-reduced-beat2.png`, `desktop-far-no-webgl.png`, `desktop-empty-beat1.png`, `desktop-stored-beat1.png`). Every `README.md` description matches what the PNGs and `output.txt` show.
- **`check.mjs` & broken-code outputs (`broken/pass-A.txt`..`pass-E.txt`):** The checks genuinely test the behaviors and fail when broken (`pass-A`: 76 fail; `pass-B`: 10 fail; `pass-C`: 10 fail including the phone Skip blank screen; `pass-D`: 2 fail; `pass-E`: 1 fail). Matrix runs `gotoBeat(page, n)` before every single cell; phone touch-scroll uses `touchDrag`; desktop wheel uses `page.mouse.wheel`; `flick` checks `distinct` and `share <= 0.8` on 390×844.
- **Builder-named gaps:** Acceptable / non-blocking for this ticket (prototype comparison done below; scroll after end zooms `22443.182 -> 2032.126` on untouched `TrackLayer`; matrix on close day omitted because input routing is day-independent; Next during beat 4's flight requires unowned `NeoViewLayer.tsx`; phone reduced-motion beat 2 Earth label raised honestly for the user).

---

## 5. Beside the prototype (`prototype-scale` at `5b93cef`)

- **Desktop (`desktop-far-beat1.png` vs `full-proto-a-1280_06-replay.png`):** Earth is ~80% of viewport height, centered, lit, and plainly the subject. The HUD is far calmer than the prototype's four panels. Beat 1's card sits cleanly to the left (40 px gap), and all 4 NEO rows are whole with distances, estimated diameters, and `NASA` tags. Still short: the thin horizontal Moon's-orbit line crosses behind the card unexplained in beat 1; beats 2 and 3 remain plain forms until tickets 02 and 04.
- **Phone (`phone-far-beat1.png` vs `full-proto-a-390_01-t5.png`):** Better than the prototype's phone opening: Earth is large and centered between the intro card above and 3 whole NEO rows below, with 44 px Skip and Next on the bottom edge. Still short: a thin line crosses the top-left of Earth's disc on `phone-busy-beat1.png`, and the Potentially hazardous note is below the scroll on `phone-far-beat1.png`.
- **End of Skip (`desktop-far-end.png` vs `full-proto-a-1280_07-esc-skip.png` and `full-master-open-1280_02-t15.png`):** Lands cleanly at `master`'s "All of today's NEOs" overview with Earth, Moon's orbit, NEO pills, and "Start the tour again".

---

## 6. Strings a visitor reads

All strings in `copy.tour.ts` are plain, calm, American English, with no alarm words or impact claims outside the approved glossary phrase. `POTENTIALLY_HAZARDOUS_NOTE` carries the glossary's meaning in three sentences (stands per `fix-gt01-2.md`, Comment corrected). `SHORT_DISTANCE_GLOSS` (`"LD means lunar distances: 1 LD is from Earth to the Moon."`) is clear and calm.

---

## 7. `Decided without the user:` lines

All nine `Decided without the user:` lines added by `gt01-fable` (wrapping beat 1 rows, keeping NEO view on "View from here"/double tap, `exitSettling` flag, phone 4->3 & beat 5 leave wait, `SHORT_DISTANCE_GLOSS`, Tab-reachable markers with visible focus pill, wheel over top of beat 1 card, `event.timeStamp` debounce, watching `neoViewTarget` leave) are settled by the ticket, spec, `fix-gt01-2.md`, or existing patterns and fail the product-question test in `docs/agents/workflow.md`. None needed to go to the user.

---

## 8. Files owned and tests

Every source file edited against `master` is in "Files you own" (with `tourListeners.ts` + `.test.ts` and `useTourState.ts` extracted from owned files `TourHud.tsx` and `SceneHud.tsx`). No forbidden file (`track.ts`, `TrackLayer.tsx`, `RulerLayer.tsx`, `NeoViewLayer.tsx`, `SceneCanvas.tsx`, `rulerController.ts`, `space.ts`, `copy.ts`, rock files) was touched. No test was weakened or removed (`Start the tour again` assertion restored; `opening.test.ts` updated for removing dead `playPullback`).

---

## 9. `master`'s `668ea4f` and `merge-tree`

- `git --no-pager merge-base --is-ancestor 668ea4f replay-gt01-fable` exited `0`: **yes**, `668ea4f` is in the branch.
- `git --no-pager merge-tree --write-tree master replay-gt01-fable` failed with `fatal: unknown rev --write-tree` (git on this machine does not support `--write-tree`). Running `git --no-pager merge-tree 373e84ae460e43f449fde23651cc0ebb2f8c591c master replay-gt01-fable` shows conflicts in the guided-tour 01 files (`01-tour-frame-and-beat-1.md`, `TourHud.tsx`, `TourHud.test.tsx`, `SceneHud.tsx`, `SceneLabels.tsx`, `SceneLoader.tsx`, `opening.ts`, `opening.test.ts`, `tourController.ts`, `tourController.test.ts`, `tourVisibility.ts`, `tourVisibility.test.ts`, `trackController.ts`, `trackController.test.ts`, `useTourState.ts`) **because `master` already landed Opus's build of guided-tour 01 at `b8743ff`** (this replay branch never lands).

DONE spec-review gt01f-spec: passes
