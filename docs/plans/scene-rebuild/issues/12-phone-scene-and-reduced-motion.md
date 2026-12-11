# 12: Phone Scene and reduced-motion Scene

Parent spec: [../spec.md](../spec.md).

## What to build

Two tiers of the plain Scene (the additions' phone and reduced-motion forms are built in each addition's own ticket, which depends on this one). **Phone** (detected by viewport width and/or coarse pointer): keeps every NEO with its size, speed and order of distance, the tap for true numbers, the Moon's orbit and the legend; caps `dpr` at 1.5. **Reduced motion** (`prefers-reduced-motion: reduce`, read in the browser and re-read when it changes): nothing moves on its own (no NEO motion, no auto-rotation, no pulsing, no automatic travel along the camera track or the light ruler of the connected-system plan), the visitor can still drag, and the Scene renders on demand (`frameloop="demand"` with `invalidate()`). A phone with reduced motion gets the still, light Scene. Expose the two tier flags in one place so the addition tickets read them from there.

Spec sections: Slice 6 (reduced motion, phone Scene, "Desktop is the showcase", combined tier), Stories 22, 23, Principle 7. Do not build bloom or post-processing: that is the held addition 13 (amped.md), which has no ticket.

**Blocked by:** 10, 11.

**Stops at:** None.

**Where:** local. Needs a phone-width browser and a reduced-motion setting.

**Removes:** Nothing.

**One-way door:** no.

**Builder fit:** broad (rendering performance, judgment). Standard row or above.

**Size:** M.

**Status:** ready-for-agent (built 2026-12-11 on branch `scene-rebuild-12`, not merged; reviews pending)

- [x] Tests first: the tier decision as a pure function (viewport width, pointer type, motion preference in; tier flags out), tested for phone, desktop, reduced motion and the combination; seen failing before it exists.
- [x] Runtime check, desktop and phone width, with screenshots: all NEOs still drawn and tappable on phone; with reduced motion on, nothing moves by itself (the builder says how they checked), and toggling the setting live changes it. Evidence: [runtime-checks/2026-12-11-ticket-12/](../runtime-checks/2026-12-11-ticket-12/README.md), runs `fix1` (91 passed, 0 failed) and `fix2` (92 passed, 0 failed: every NEO of the day opens its own panel from a canvas tap on the phone, 4 of 4 in compressed and in true distances; reduced motion also with the opening tour running; how stillness was shown is in its README).
- [x] `dpr` is capped at 1.5 on the phone tier (stated with the line that sets it): `src/components/Scene/SceneCanvas.tsx:159`, `dpr={[1, tier.dprCap]}`, where `tier.dprCap` is `PHONE_DPR_CAP` (1.5) on the phone tier (`src/lib/scene/tier.ts`).
- [x] `./wf check` passes (on this slice: builder and coordinator runs; it is re-run when the wiring lands).

## Comments

- Note from ticket 11 review (2026-12-06, left for this ticket, none blocking ticket 11): on a phone the NEO panel (a sheet) does not contain keyboard focus; the sheet covers the Scene and the legend; the Potentially hazardous explanation starts below the fold; the list's "Open panel" button is 26 px tall, under the 44 px touch target.

- Narrowed 2026-12-06 (connected-system overtakes, applied with the user's yes): this ticket is the tier function, the one place that exposes the flags, the `dpr` cap and `frameloop="demand"`. The drops (glow, most of the starfield, trails, fine geometry) are applied by connected-system 04, 08 and 09, which rewrite those files. The `CameraFitter` resize note moved: `CameraFitter` is replaced by the camera track (connected-system 05), which keeps the lesson that a resize must not reset the visitor's camera. Write the tier function in new files first; the wiring edit to the canvas component waits until connected-system 04 has landed.

- Implementation note (2026-12-06, narrowed wave 2 slice on `scene-rebuild-12`): added pure tier module `src/lib/scene/tier.ts` (with `tier.test.ts`, 10 tests, seen failing before `tier.ts` existed) and browser hook `src/lib/scene/useSceneTier.ts` (with `useSceneTier.test.tsx`, 4 tests covering SSR via `renderToStaticMarkup`, `window` reads, snapshot stability, live resize/media-query updates, and unsubscribe cleanup). No existing Scene or UI files were edited.
- Acceptance boxes waiting on later tickets: the runtime-check box (desktop/phone/reduced-motion screenshots), the `dpr`-applied box, and `frameloop="demand"` wiring wait for connected-system 04 (canvas) and connected-system 05 (loader). The ticket 11 review phone-sheet notes above (focus containment, sheet covering Scene/legend, Potentially hazardous explanation below the fold, 26 px "Open panel" button) also remain open for the wiring / UI follow-up.
- Decided without the user: phone tier uses logical OR (`viewportWidth < 768 || pointer === "coarse"`) with `PHONE_WIDTH_BREAKPOINT_PX = 768` (matching Tailwind's `md` breakpoint) so both narrow viewports and coarse-pointer tablets/landscape phones get the lighter tier.
- Decided without the user: desktop DPR cap is `DESKTOP_DPR_CAP = 2` (matching `SceneCanvas.tsx`'s current `dpr={[1, 2]}`), paired with `PHONE_DPR_CAP = 1.5`.
- Decided without the user: `useSceneTier` returns the desktop, motion-allowed tier on the server and before the first browser read via `useSyncExternalStore`, matching "Desktop is the showcase" without hydration mismatch.
- Reviews of the narrowed slice (2026-12-06, coordinator): spec review claude sonnet and standards review claude haiku, findings in `docs/agents/handoffs/briefs-2026-12-06/review-sr12-spec-findings.md` and `review-sr12-standards-findings.md`. No blocking finding. Accepted as they are: `allowsAutoMotion` stays (the later wiring tickets read the name; it always equals `!reducedMotion`), `frameloop` is read as `tier.frameloop`. Fixed: the `./wf check` box above. This ticket stays `ready-for-agent` after the slice lands: the runtime-check box, the `dpr` wiring and the `frameloop="demand"` wiring wait for connected-system 04 and 05.

- Implementation note (2026-12-11, builder sr12 on the Mac mini, the wiring): `SceneCanvas` reads `useSceneTier()` and sets `dpr={[1, tier.dprCap]}` (line 159) and `frameloop={tier.frameloop}` (line 162). Under `demand`, `DemandFrames` (in `SceneCanvas.tsx`) calls `invalidate()` on every change of `sceneStore`, `rulerController` and `tourController`, through the pure `subscribeDemandFrames` (`src/lib/scene/demandFrames.ts`, 3 tests); the drag asks through `OrbitControls`, a prop change through React. Earth's spin, the Moon's orbit and a NEO's tumble advance by `autoMotionDelta(tier, delta)` (`tier.ts`, 3 tests), which is 0 under reduced motion, so a frame drawn for a drag turns none of them. Guided-tour 05's files were not touched.
- Implementation note (2026-12-11, the ticket 11 review's phone-sheet notes): the sheet is `max-h-[55dvh]` (was 78) over a backdrop tinted 10% (was 45%), so the top of the Scene stays in view; on a phone (below `sm`) it is `aria-modal="true"` and Tab and Shift+Tab wrap inside it (`containedTabTarget`, `src/lib/focusContain.ts`, 5 tests); for a Potentially hazardous NEO the classification and its explanation lead the details (on every width; for any other NEO the order is unchanged); the list's "Open panel" button is `min-h-11` (44 px) below `sm`. Tests: 3 in `NeoPanel.test.tsx`, 1 in `AccessibleNeoList.test.tsx`, each seen failing first.
- Runtime check (2026-12-11): [runtime-checks/2026-12-11-ticket-12/](../runtime-checks/2026-12-11-ticket-12/README.md), 57 passed, 0 failed. Nothing moves by itself, shown by: 0 frames drawn in 3 s idle (three.js's render counter), Earth's rotation, the Moon's place and the camera exactly equal, and two canvas screenshots 3 s apart byte-identical; at desktop width, phone width, and after a live toggle with `page.emulateMedia`. A drag still turns the camera (Earth stays put in the frames it draws).
- Decided without the user: under reduced motion `OrbitControls` damping is off (`enableDamping={!tier.reducedMotion}`), so the camera stops when the drag stops instead of gliding on by itself.
- Decided without the user: the phone sheet stays a modal over the Scene (tap outside, Close or Esc closes it) rather than a non-modal sheet beside a live Scene, since the review asked for focus to be contained. The legend ("Key", under "More" on a phone) is behind the open sheet; the panel's own explanation of Potentially hazardous now leads, which is what the legend's gold ring stands for.
- Decided without the user: the Potentially hazardous classification moves to the top of the details on desktop too, not only on the phone, so the reading order (and screen-reader order) is the same on every width.
- Fix round 1 (2026-12-11, from spec review sr12-spec1, reviewer claude sonnet):
  - **N1, NEOs on one spot.** On the phone's default compressed distances, fx-far-3 and fx-far-4 of the fixture far day are drawn 1.6 px apart. Their tap areas overlap, and before this fix the NEO nearer the camera (fx-far-4) always took the tap, so fx-far-3 could not be opened by tap. Now a tap goes to the NEO whose drawn centre is nearest the tap point: `nearestOnScreen` (`src/lib/scene/nearestPick.ts`, 3 tests) and `neoUnderPointer` (`NeoObject.tsx`, 1 more test in `SceneLabels.pick.test.ts`), each seen failing first.
  - **The phone tap check.** The runtime check now taps every NEO of the day and fails if any does not open its own panel. Run `fix1`: 4 of 4 in compressed distances and 4 of 4 in true distances. At 1.6 px apart a finger cannot aim for one of the pair; the list and Distances: True still reach both. The NEO view's double tap (`NeoViewLayer`, guided-tour 05's file, not touched) still takes the first hit.
  - **N4, the tour.** Reduced motion with the opening tour running is now in the check, desktop and phone. The tour does not step by itself, nothing is drawn while idle, and Next steps it with a cut, not travel.
  - **N6.** The unrelated `environments.md` line is off this branch.
- Decided without the user (N3): the ticket 11 note says "the sheet covers the Scene and the legend". This ticket reduces that and does not remove it. The sheet is 55% of the screen height (was 78%) over a 10% tint (was 45%), so the top of the Scene is in view. Earth, the Moon's label and the bottom HUD with the legend ("Key", under More) are still behind the open sheet. The note is closed by "reduced", not by "uncovered": a sheet that covers nothing would have to be non-modal beside a live Scene, which conflicts with the same note's ask for focus containment (see the modal decision above).
- Fix round 2 (2026-12-11, from standards review sr12-std1, reviewer claude sonnet):
  - **Correction to fix round 1's note.** It said `neoUnderPointer` had "1 more test in `SceneLabels.pick.test.ts`". That test covers `neoClickHandler` with a pick passed in; it did not test `neoUnderPointer`. Now `src/components/Scene/NeoObject.pick.test.ts` (5 tests, seen failing first) tests `neoUnderPointer`, `neoHitProps` (the hit sprite's name and `userData`, now spread onto the sprite) and `neoHitClickHandler` (the Scene's click, now used by `NeoObject`). It builds the hit sprites with real three.js objects and a camera. The name filter in `neoUnderPointer` is gone: it was redundant with the `userData` check, so a mutation removing it changed nothing.
  - **The sheet's focus wiring.** `NeoPanel` now uses `panelKeyAction` (Escape, and Tab wrapping only as a sheet) and `sheetDialogProps` (`aria-modal`), both tested in `NeoPanel.test.tsx` (5 tests seen failing first, plus 1 server-render test that passed already).
  - **One `usePhoneLayout`.** `NeoPanel` drops its own `matchMedia` state and uses `usePhoneLayout` from `SceneHud.tsx`. `SceneHud.tsx` is not this ticket's file and was not edited.
  - **Mutations run, and what catches each.** Each was applied, the tests run, and the file restored.
    - Caught by unit tests:
      - `neoUnderPointer` returns null: the 3 `neoUnderPointer` tests and the `neoHitClickHandler` test.
      - The candidate's Y flipped, and the pointer's Y flipped: the two overlap tests and the `neoHitClickHandler` test.
      - The `userData` filter dropped: "skips hit objects that carry no NEO".
      - The pick dropped in `neoHitClickHandler`: the `neoHitClickHandler` test. Ignored in `neoClickHandler`: that test and the `SceneLabels.pick` overlap test.
      - `userData` removed from `neoHitProps`: all 5 `NeoObject.pick` tests.
      - Tab containment disabled: "as a sheet, Tab and Shift+Tab wrap". Containment on desktop too: "as a side panel, Tab leaves the panel".
      - `aria-modal` false in `sheetDialogProps`: "is aria-modal as a sheet".
    - Not reachable by a unit test, since the repo has no DOM or R3F test renderer and adding one is a new dependency. Each was run against the runtime check and fails it:
      - The hit props not spread on the sprite (JSX): `[phone] compressed distances: every NEO … opens its own panel` (3/4, not fx-far-3).
      - `aria-modal={false}` in the JSX: `[sheet] the sheet is a modal dialog on the phone`.
      - The phone-layout breakpoint set to 9999px (`SceneHud.tsx`): `[sheet] on desktop the side panel is not modal`.
      - The key handler not moving focus: no check failed at first, since focus stuck on the last control is still inside the sheet. The check now also asks that Tab on the last control reaches the first and Shift+Tab on the first reaches the last (`[sheet] Tab on the last control goes to the first …`), and it fails on that mutation.
  - Runtime check `fix2`: 92 passed, 0 failed (fix1's 91 and the wrap check).
