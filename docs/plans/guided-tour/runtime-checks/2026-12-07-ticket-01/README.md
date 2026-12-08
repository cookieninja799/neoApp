# Runtime check: Guided tour 01 (2026-12-07)

Captured at commit `1a68833` on branch `guided-tour-01` against `npx next dev --webpack -p 3041` in headless Chromium (Playwright with SwiftShader software WebGL) using [`check.mjs`](check.mjs).

## Screenshots (`shots/`)

Every line below was read from the PNG itself at commit `1a68833`:

- [`shots/gt01-desktop-far-beat1.png`](shots/gt01-desktop-far-beat1.png) — Desktop (1280×800), `?fixture=far`, beat 1: large, unobstructed Earth centered in frame; "What are NEOs?" block on the left under the title card (`right=280px`, clear of Earth's disc) listing all 4 NEOs nearest first with distances, estimated diameters (`NASA`), `CLOSEST`, gold dot + Potentially hazardous note once, and "More about NEOs"; Skip and brighter Next ("Scroll or press Next") on the bottom edge; master HUD and ruler ring labels hidden.
- [`shots/gt01-desktop-far-beat2-scroll.png`](shots/gt01-desktop-far-beat2-scroll.png) — Desktop (1280×800), `?fixture=far`, beat 2 reached by wheel burst: beat 1 block hidden, camera pulling back from Earth with the Moon visible above, master HUD hidden, Next dimmed while playing.
- [`shots/gt01-desktop-far-beat3-next.png`](shots/gt01-desktop-far-beat3-next.png) — Desktop (1280×800), `?fixture=far`, beat 3 reached by clicking Next: compressed framing (40 px Moon-orbit rule) holding still with Earth, Moon's orbit, and all 4 NEOs in view, master HUD and NEO name pills hidden, Next dimmed while playing.
- [`shots/gt01-desktop-far-beat4-key.png`](shots/gt01-desktop-far-beat4-key.png) — Desktop (1280×800), `?fixture=far`, beat 4 reached by ArrowDown: closest rock in frame with Earth edge marker on the left and caption-only NEO card above Skip/Next (Previous NEO, Next NEO, "What is drawn here", and Back to Earth hidden).
- [`shots/gt01-desktop-far-skip.png`](shots/gt01-desktop-far-skip.png) — Desktop (1280×800), `?fixture=far`, after Esc Skip: `ended` state at all of Today's NEOs (`143 million km`, 372 lunar distances) with master's full HUD and NEO labels restored and quiet "Start the tour again" button in the bottom-right corner.
- [`shots/gt01-desktop-far-autostep.png`](shots/gt01-desktop-far-autostep.png) — Desktop (1280×800), `?fixture=far`, ~5.5 s after load with no input: beat 1 has stepped by itself to beat 2 (`pullback`), Earth pulling back, Next dimmed while playing.
- [`shots/gt01-desktop-close-beat1.png`](shots/gt01-desktop-close-beat1.png) — Desktop (1280×800), `?fixture=close`, beat 1: large unobstructed Earth with all 4 close-pass NEOs (`0.3` to `8.2 lunar distances`), sizes (`NASA`), `CLOSEST`, gold dot + Potentially hazardous note, and "More about NEOs" on the left.
- [`shots/gt01-phone-far-beat1.png`](shots/gt01-phone-far-beat1.png) — Phone (390×844), `?fixture=far`, beat 1: Earth centered above, "What are NEOs?" block sitting cleanly under Earth's disc (`y=584`, `bottom=776`), Skip and brighter Next ("Swipe up or tap Next") on the bottom edge.
- [`shots/gt01-phone-far-beat2-swipe.png`](shots/gt01-phone-far-beat2-swipe.png) — Phone (390×844), `?fixture=far`, beat 2 reached by vertical touch swipe up: beat 1 block hidden, Earth pulling back, Next dimmed while playing.
- [`shots/gt01-phone-far-skip.png`](shots/gt01-phone-far-skip.png) — Phone (390×844), `?fixture=far`, after Skip: `ended` state with master's phone HUD (compressed view, bottom readout and legend with Key button) and "Start the tour again" at top-right under "View from a NEO...", clear of Earth and the bottom legend.
- [`shots/gt01-reduced-motion-desktop.png`](shots/gt01-reduced-motion-desktop.png) — Desktop (1280×800), `?fixture=far`, `prefers-reduced-motion: reduce`, after clicking Next from beat 1: cut directly to beat 2's final still overview at all of Today's NEOs with NEO labels and static light-time lines shown, Next bright (`waiting`), master HUD hidden.
- [`shots/gt01-no-webgl.png`](shots/gt01-no-webgl.png) — Desktop (1280×800), WebGL disabled: no tour controls, "What are NEOs?" heading, description, and "More about NEOs" link heading `AccessibleNeoList` above the WebGL-unavailable notice.
- [`shots/gt01-empty-day-beat1.png`](shots/gt01-empty-day-beat1.png) — Desktop (1280×800), `?fixture=empty`, beat 1: title card reads `0 NEOs NASA`; beat 1 block shows "No NEOs have a Close approach on 2026-12-08." in place of the list; Earth unobstructed.
- [`shots/gt01-stored-day-beat1.png`](shots/gt01-stored-day-beat1.png) — Desktop (1280×800), `?fixture=stored`, beat 1: title card shows "Showing 2026-12-08: NASA's feed is not available right now."; beat 1 block lists the stored day's 6 NEOs to the left of Earth.

## Verified by script output (`check.mjs`, 23/23 passed)

- **Geometry & tap areas:** desktop beat 1 `x=16, w=264, right=280` (Earth disc starts near `x=300`); desktop Skip `64×44`, Next `185×44`; phone beat 1 `y=584, h=192, bottom=776` (Earth disc ends near `y=580`); phone Skip `60×44`, Next `184×44`.
- **Accessibility & keyboard:** polite live region holds `"What are NEOs? A NEO, or near-Earth object..."` on beat 1; `<ol>` holds 4 `<li>` items and 0 `<button>` elements; Tab sequence is `Today's NEOs list` → `tour-skip` → `tour-next` → `More about NEOs` and never steps or ends the tour.
- **Scroll debounce & keys:** 8 rapid wheel events inside 0.4 s step once (`intro` → `pullback`); `ArrowDown`, `ArrowUp`, `PageDown`, `PageUp`, `ArrowRight`, `ArrowLeft` step forward/back between beats 3 and 4; `Escape` skips to `ended` and post-skip wheel zooms the Track (readout distance changes).
- **Hold/resume & reload:** clicking a NEO label during beat 2 opens its panel and puts the tour in `held`, and `Escape` closes the panel without skipping (`resumed=waiting`); reloading mid-tour restarts on beat 1 (`intro`/`waiting`).
- **Auto-step:** fires at ~5.5 s with no input (`beat=pullback`), does not fire after a click at 2 s (`beat=intro`), and does not fire under `prefers-reduced-motion: reduce` on either desktop or phone.
- **Touch swipes & zero-NEO plan:** vertical touch swipe up steps `intro` → `pullback` and swipe down steps `pullback` → `intro`; on `?fixture=empty`, stepping past beat 3 skips beat 4 (`beat=handover`).

## What was not seen

- Real hardware trackpad flicks, physical touchscreen swipe feel, and hardware-accelerated WebGL frame pacing (tested in headless Chromium with SwiftShader and synthetic wheel/pointer events).
- Real screen-reader spoken output (verified DOM semantics, `<ol>` structure, `aria-live="polite"` text, and Tab focus order).
- Dragging at beat 4 (known gap until `connected-system 20` lands in `NeoViewLayer.tsx`, which this ticket does not own).
- Live `npm run build` (Next 16 Turbopack default) in this sibling worktree because `node_modules` is a symlink outside the worktree root (`npx next build --webpack` compiled and prerendered cleanly).
