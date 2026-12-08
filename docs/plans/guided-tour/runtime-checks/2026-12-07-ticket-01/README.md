# Runtime check — guided-tour 01 (fix round 2)

- **Commit checked:** `d2d8631` (branch `guided-tour-01`, rebased onto `origin/master` `373e84a`, including connected-system 17's new rocks and lighting from `668ea4f`)
- **Date:** 2026-12-08
- **Browser:** Headless Chromium (Playwright) with SwiftShader WebGL against `npx next dev --webpack -p 3041`
- **Script:** [`check.mjs`](./check.mjs)
- **Raw output:** [`output.txt`](./output.txt) (**43/44 passed**; line 28 is documented honestly below)
- **Settle rule:** Every end/settled screenshot waited until camera distance (`< 0.2%` delta) and `orbit.target` (`< 0.1` ER delta) remained stable for at least 1.0 s (5 × 200 ms polls), and every Today landing additionally required `orbit.target.length() < 5` and `[data-testid="readout-stretch"] === "All of today's NEOs"`.

## Side-by-side comparison with prototype A and `master`

1. **Beat 1 opening (`shots/gt01-desktop-far-beat1.png` beside `docs/research/2026-12-07-prototype-against-build/shots/full-proto-a-1280_06-replay.png`):**
   - `full-proto-a-1280_06-replay.png` (2026-12-08 snapshot day, 6 NEOs, camera at `24,106 km` / `0.063 LD`): Earth fills the center with the HUD readout (`DISTANCE FROM EARTH`, `Skip to overview (Space)`, `Closest today: (2016 NV) (14.2 LD · 18.3 s light)`) on the left, `SCROLL TO FLY` on the right, and a bottom legend bar.
   - `shots/gt01-desktop-far-beat1.png` (`FAR_DAY` fixture, 2026-12-06, 4 NEOs): Earth's live projected radius is `320.0 px` (`earthLeft = 320.0 px`, diameter `640 px` = 80% of the 800 px viewport height; `output.txt` line 3), matching prototype A's dominant Earth framing while removing the right-edge stops and bottom legend during the tour. Beat 1's card sits cleanly to the left (`beat1Right = 280.0 px < earthLeft = 320.0 px`, 40 px clear of Earth's disc), showing `"What are NEOs?"`, the description, the lunar-distance gloss (`"A lunar distance is the distance from Earth to the Moon, about 384,400 km."`), the 4 NEOs with distances and estimated diameters, the Potentially hazardous note, and `"More about NEOs"`.

2. **Desktop Skip landing (`shots/gt01-desktop-far-skip.png` beside `full-proto-a-1280_07-esc-skip.png` and `full-master-open-1280_02-t15.png`):**
   - **Different days note:** `full-proto-a-1280_07-esc-skip.png` and `full-master-open-1280_02-t15.png` were captured on the 2026-12-08 6-NEO snapshot day (closest `(2016 NV)` at `14.2 lunar distances`, farthest `(2015 VC105)` at `170 lunar distances`), where `full-proto-a-1280_07-esc-skip.png` reads `291.1M km` / `757.26 LD` and `full-master-open-1280_02-t15.png` reads `197 million km` / `511 lunar distances` / `10 min 56 s`. Our `shots/gt01-desktop-far-skip.png` uses the 4-NEO `FAR_DAY` fixture (2026-12-06; closest `(fixture far 1)` at `105 lunar distances`, farthest `(fixture far 4)` at `124 lunar distances`), where Today settles at `143 million km` / `372 lunar distances` / `7 min 57 s` (`dist = 22443.2 ER`, `targetLen = 0`; `output.txt` line 19).
   - **Layout & label parity with `full-master-open-1280_02-t15.png`:** Both show the identical `master` HUD (top-left readout at `"All of today's NEOs"`, light-speed controls, True/Compressed distance control, bottom-left legend, right-edge stops column with `"All of today's NEOs"` active and `"View from a NEO..."` picker), plus `"Start the tour again"` at bottom-right in `gt01-desktop-far-skip.png`. The Earth label `"Earth (smaller than a pixel from here)"` is centered directly below Earth's marker (`width = 226 px`, `height = 20 px`, `visibility = visible`, `centerX = 640 px`, `overlappingPills = 0`; `output.txt` line 19), and the `"100 lunar distances · 2 min 8 s of light travel"` ring label appears cleanly at the top of the 100 LD ring, matching `full-master-open-1280_02-t15.png`.

3. **Phone Skip & beat 5 landing (`shots/gt01-phone-far-skip.png` and `shots/gt01-phone-far-beat5-end.png` beside `docs/research/2026-12-07-prototype-against-build/shots/full-master-390_02-t15.png`):**
   - `full-master-390_02-t15.png` (2026-12-08 6-NEO snapshot day) shows Earth centered inside the compressed Moon's orbit ring, NEO pills around the ring, `"View from a NEO..."` top-right, readout at `"All of today's NEOs"` with stops row at bottom, and `"Distances compressed DRAWN"` + `Key` button on the bottom bar.
   - `shots/gt01-phone-far-skip.png` (Skip from beat 4) and `shots/gt01-phone-far-beat5-end.png` (beat 5 natural end) match `full-master-390_02-t15.png` in framing and controls: Earth is centered at `(195, 422)` (`dist = 32.67 ER`, `targetLen = 0`, `earthInView = true`; `output.txt` lines 34–35), Moon's orbit ring and all 4 NEO pills are visible, `[data-testid="readout-stretch"]` reads `"All of today's NEOs"`, the `"All of today's NEOs"` stop button is highlighted, and `"Start the tour again"` sits cleanly top-right below `"View from a NEO..."`.

## Beat × Input matrix (`output.txt` citations)

| Beat | Wheel fwd | Wheel back | Swipe up | Swipe down | Next | ArrowDown / ArrowRight | ArrowUp / ArrowLeft | Space | PageDown | PageUp | Esc | Skip |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Beat 1 (`intro`)** | 6-event burst -> `pullback` (L7) | stays `intro` (L6) | `pullback` (L11, L32) | stays `intro` (L6) | `pullback` (L11) | `pullback` (L11) | stays `intro` (L6) | tested on B2/B4; same handler | `pullback` (L11) | stays `intro` (L6) | skips to `ended` (L21) | settles at Today (L27, L36, L39) |
| **Beat 2 (`pullback`)** | tested via B1->B2/B3->B4 | `intro` (L11) | tested on B1/B4 | `intro` (L11, L33) | `light` (L12, phone B3) | tested on B1/B4 | `intro` (L11) | `light` (L11) | tested on B1/B4 | `intro` (L11) | closes NEO panel when `held` without skipping (L8, L25) | tested from B1/B3/B4 |
| **Beat 3 (`light`)** | 8-event trackpad flick -> `rock` (L14) | `pullback` (L14) | tested on B1/B4 | tested on B2/B4 | `rock` (desktop-close, phone) | tested on B1/B4 | tested on B2/B4 | tested on B2/B4 | tested on B1/B4 | tested on B2/B4 | closes NEO panel when `held` (L13) | settles at Today from compressed B3 (L19) |
| **Beat 4 (`rock`)** | stays/steps `rock` (L15) | `light` (L15) | `rock` (L15) | `light` (L15) | `handover` -> Today (L26, L34, L38) | `rock` (L15) | `light` (L15) | `handover` -> Today (L17) | `rock` (L15) | `light` (L15) | not separately pressed on B4 | settles at Today from B4 on phone (L35) |
| **Beat 5 (`handover`)** | ends by itself at Today (L17, L26, L34, L38) | — | — | — | — | — | — | — | — | — | — | — |

## Screenshots captured and inspected (all 27 PNGs)

- **Desktop `FAR_DAY` (1280×800):**
  - `shots/gt01-desktop-far-beat1.png` (`output.txt` L1–L5): Earth centered (`earthRadius = 320 px`), beat 1 card left of Earth (`right = 280 px < 320 px`), lunar-distance gloss, 4 NEOs with distances & sizes, Potentially hazardous note, `"More about NEOs"`, Skip & Next (`64×44`, `185×44`).
  - `shots/gt01-desktop-far-beat2-end.png` (`output.txt` L9): Settled beat 2 at `dist = 22443.2 ER`, 100 LD ring, `"Earth (smaller than a pixel from here)"` centered, 4 non-overlapping NEO pills, Skip & bright Next.
  - `shots/gt01-desktop-far-beat3-end.png` (`output.txt` L12): Settled beat 3 compressed view (`dist = 16.1 ER`), `"Distances compressed DRAWN"` badge top-left under title card, Earth + Moon's orbit, no NEO pills.
  - `shots/gt01-desktop-far-beat4-end.png` (`output.txt` L14): Settled beat 4 (`dist = 6310.5 ER`, `targetLen = 6310.5 ER`) after 8-event trackpad flick from beat 3; connected-system 17's cratered shaded rock centered above `"← Earth DRAWN"`, bottom card showing caption, `(fixture far 1) CLOSEST`, Miss distance, Speed, `DRAWN` lines, and none of the 4 hidden controls.
  - `shots/gt01-desktop-far-beat5-end.png` (`output.txt` L17): Beat 5 natural end at Today (`143 million km`, `372 lunar distances`, `"All of today's NEOs"`), `"Earth (smaller than a pixel from here)"` centered (`centerX = 653`, `overlappingPills = 0`), `"100 lunar distances · 2 min 8 s of light travel"` visible, `"Start the tour again"` bottom-right.
  - `shots/gt01-desktop-far-skip.png` (`output.txt` L19): Skip from compressed beat 3 settled at Today (`143 million km`, `"All of today's NEOs"`), `"Earth (smaller than a pixel from here)"` centered (`centerX = 640`, `overlappingPills = 0`).
  - `shots/gt01-desktop-far-autostep.png` (`output.txt` L22): Auto-step fired at ~5.8 s with no input (`beat = pullback`, `phase = playing`, beat 1 card gone, pull-back underway).
- **Desktop `CLOSE_PASS_DAY` (1280×800):**
  - `shots/gt01-desktop-close-beat1.png` (`output.txt` L24): Beat 1 listing `(fixture close 1)`..`(fixture close 4)` (`0.3` to `8.2 lunar distances`) clear of Earth.
  - `shots/gt01-desktop-close-beat2-end.png` (`output.txt` L25): Settled beat 2 (`dist = 1486.8 ER`) after mid-pullback label click froze the moving camera at `1279.1 ER` for 1.5 s and Esc resumed `playing` to `1486.8 ER`.
  - `shots/gt01-desktop-close-beat3-end.png`: Settled beat 3 compressed view with `"Distances compressed DRAWN"` badge, Earth + Moon's orbit, no NEO pills.
  - `shots/gt01-desktop-close-beat4-end.png`: Settled beat 4 on `(fixture close 1) CLOSEST` (`115,320 km`, `0.3 lunar distances`, `12.2 times as wide as the full Moon`), cratered rock centered, 4 controls hidden.
  - `shots/gt01-desktop-close-beat5-end.png` (`output.txt` L26) & `shots/gt01-desktop-close-skip.png` (`output.txt` L27): Both settled at Today (`9.5 million km`, `24.6 lunar distances`, `"All of today's NEOs"`, `"10 lunar distances · 13 s of light travel"`, `"Moon · 1 lunar distance"`, `"Earth (smaller than a pixel from here)"` centered, all 4 close NEOs clear).
- **Busy day (12 NEOs, dev-only `?fixture=busy`):**
  - `shots/gt01-desktop-busy-beat1.png` (`output.txt` L28): Focused `tour-beat1-scroll` scrolled to `(fixture busy 2)`..`(fixture busy 12)` with `"Scroll for more ↓"` visible; wheel event passed through without `preventDefault()` (`wheelPassed = true`) and `ArrowDown` did not step the tour (`beat = intro`), though headless Chromium did not advance `scrollTop` beyond `20` on `ArrowDown` (hence line 28 `FAIL`).
  - `shots/gt01-phone-busy-beat1.png` (`output.txt` L29): Intro + lunar gloss above Earth; Earth clear; 3 whole unsliced rows (`(fixture busy 1)`..`(fixture busy 3)`) below Earth with `"Scroll for more ↓"`, 10 items total + `"and 2 more"` inside the scroll box, touch-scrolled to `90` without stepping.
- **Phone `FAR_DAY` & `CLOSE_PASS_DAY` (390×844, touch):**
  - `shots/gt01-phone-far-beat1.png` (`output.txt` L30–L31) & `shots/gt01-phone-close-beat1.png` (`output.txt` L37): Intro + lunar gloss above Earth (`introBottom = 219.6 < earthTop = 266.0`), Earth clear, 3 whole unsliced rows below Earth (`listTop = 604.5 > earthBottom = 578.0`, `wholeRowsVisible = 3`, `slicedRows = 0`), `"Scroll for more ↓"`, Skip (`60×44`) & Next (`184×44`, `"Swipe up or tap Next"`).
  - `shots/gt01-phone-far-beat2-end.png` (`output.txt` L32) & `shots/gt01-phone-close-beat2-end.png`: Settled beat 2 compressed views with `"Distances compressed DRAWN"` badge and NEO pills.
  - `shots/gt01-phone-far-beat3-end.png` & `shots/gt01-phone-close-beat3-end.png`: Settled beat 3 compressed views with `"Distances compressed DRAWN"` badge, Earth + Moon's orbit, no NEO pills.
  - `shots/gt01-phone-far-beat4-end.png` & `shots/gt01-phone-close-beat4-end.png`: Settled beat 4 on closest NEO, cratered rock centered, `"← Earth DRAWN"`, caption + `DRAWN` lines, 4 controls hidden.
  - `shots/gt01-phone-far-beat5-end.png` (`output.txt` L34), `shots/gt01-phone-far-skip.png` (`output.txt` L35, Skip from beat 4), `shots/gt01-phone-far-skip-beat1.png` (`output.txt` L36, Skip from beat 1), `shots/gt01-phone-close-beat5-end.png` (`output.txt` L38), `shots/gt01-phone-close-skip.png` (`output.txt` L39): All 5 settled cleanly at Today (`dist = 32.67 ER`, `targetLen = 0`, `earthInView = true`, `readout-stretch === "All of today's NEOs"`, Earth + Moon's orbit + NEO pills visible).
- **Reduced motion, No WebGL, Zero-NEO day, Stored day:**
  - `shots/gt01-reduced-motion-desktop.png` (`output.txt` L40) & `shots/gt01-reduced-motion-phone.png` (`output.txt` L41): No auto-step at 5.5 s; Next cuts immediately to waiting beat 2 (`dist: 3.0 -> 22443.2` desktop, `6.5 -> 32.7` phone), no arrival-time ("light") lines, and `"Earth (smaller than a pixel from here)"` visible on desktop.
  - `shots/gt01-no-webgl.png` (`output.txt` L42): No tour HUD; `"What are NEOs?"`, description, and `"More about NEOs"` head the accessible NEO list.
  - `shots/gt01-empty-day-beat1.png` (`output.txt` L43): `"No NEOs have a Close approach on 2026-12-08."` in beat 1; beat 3 steps directly to `handover` (no beat 4).
  - `shots/gt01-stored-day-beat1.png` (`output.txt` L44): Title card shows `"Showing 2026-12-08: NASA's feed is not available right now."` during beat 1.

## Rewritten checks verified failing when broken

Each of the 5 rewritten checks was run against broken behavior / wrong input and observed failing:
1. **Phone Skip readout/camera check:** checking `[data-testid="readout-stretch"] === "All of today's NEOs"` 100 ms after clicking Skip (before settling) failed (`stretch: ""`).
2. **Pinch check:** sending a wheel event with `ctrlKey: false` instead of `ctrlKey: true` stepped the tour off `pullback` to `light` and failed.
3. **Reload mid-tour check:** checking `beforeReload === "light"` while still on beat 1 failed (`beforeReload: "intro"`).
4. **Drag-at-beat-4 check:** omitting the drag left `neo-view-hud` visible (`cardOpen: true`) and failed `cardAfterDrag === false`.
5. **Mid-pullback label hold check:** omitting the label click during beat 2 allowed the camera to keep pulling back (`d1 = 3.1 ER -> d2 = 4.9 ER`) and failed the freeze assertion.

## What was not seen

- **Headless `ArrowDown` scrollTop advance on `desktop-busy` (`output.txt` line 28):** `TourHud` passed both `wheel` (`wheelPassed = true`) and `ArrowDown` without stepping the tour (`beat = intro`), and `page.mouse.wheel(0, 80)` scrolled `0 -> 80` in the prior run, but in `task-623` headless Chromium did not advance `scrollTop` past `20` on synthetic `ArrowDown` presses.
- **Physical hardware input & real screen reader speech:** real trackpad inertia on macOS/Windows, physical two-finger touch pinch on a phone, and live NVDA/VoiceOver audio announcements were not run (verified via Playwright events, DOM attributes, `aria-label="Next"`, `aria-describedby`, and `tour-live-region` text).
- **`master`'s own phone leave of a NEO view:** not separately captured on `origin/master`; our phone Skip-from-beat-4 shot (`gt01-phone-far-skip.png`) was compared against `master`'s settled phone overview (`full-master-390_02-t15.png`).
- **Two-finger touch pinch on phone:** `ctrl+wheel` pinch was checked on desktop (`output.txt` line 10); multi-touch two-finger pinch was verified via unit tests and `TourHud`'s `touches.size >= 2` guard, not simulated in Playwright.
- **Dev-only `?fixture=busy`:** the 12-NEO busy-day fixture is a dev-only fixture added for testing beat 1's 10-name phone cap and overflow scroll; real live NASA days vary in NEO count.
- **Next/Skip during beat 4's 1.1 s flight (spec non-blocking 2):** `NeoViewLayer.tsx` is outside this ticket's owned files and was not edited.
