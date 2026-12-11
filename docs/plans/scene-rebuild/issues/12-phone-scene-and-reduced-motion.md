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
- [x] Runtime check, desktop and phone width, with screenshots: all NEOs still drawn and tappable on phone; with reduced motion on, nothing moves by itself (the builder says how they checked), and toggling the setting live changes it. Evidence: [runtime-checks/2026-12-11-ticket-12/](../runtime-checks/2026-12-11-ticket-12/README.md) (57 passed, 0 failed; how stillness was shown is in its README).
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
- Found, not fixed (pre-existing, for triage): on the phone's default compressed distances, two NEOs of the fixture far day (fx-far-3 and fx-far-4, about 105 and 120 lunar distances in nearly the same direction) are drawn 0.06 units apart, so one tap there always opens fx-far-4; fx-far-3 is reached with "Distances: True" (under More) or from the list. With true distances the two are about 20 px apart on a phone, within each other's 44 px tap area. Overlapping tap areas have no tie-break beyond the nearest hit.
