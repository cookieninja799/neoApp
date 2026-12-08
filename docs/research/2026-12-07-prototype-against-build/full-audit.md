# Full side-by-side audit: `prototype-scale` beside `master` (2026-12-07)

Audited 2026-12-07 at 20:47 EST, extending [findings.md](findings.md) (which covered three complaints against a preview branch) to the full experience across all three prototype variants (`?variant=a|b|c`) and `master`.

## Run record

- **Prototype:** `prototype-scale` at `5b93cef`, worktree `~/projects/neoApp-prototype-scale`, edited nothing. Served on `http://localhost:3040` (`npm run dev -- -p 3040`), stopped before handoff. Tested `?variant=a`, `?variant=b`, `?variant=c` on the snapshot day (2026-12-08 UTC, 6 NEOs) and `?day=close` (invented close-pass demo day, 5 synthetic NEOs from `0.4` to `112.5` LD).
- **`master`:** `~/projects/neoApp` at `7bc5a46` (ahead of the `b961ef0` noted in the brief; tickets 01–16 and 18 landed; tickets 17, 19, 20, 21 open `ready-for-agent`). Served on `http://localhost:3041` (`npm run dev -- -p 3041`), stopped before handoff. Tested `/` (snapshot day, 6 NEOs) and `/?fixture=close` (close-pass fixture day, `0.3` to `8.2` LD).
- **Other servers:** ports `3020` and `3030` were left untouched.
- **Browser & viewports:** headless Chromium 1248 via `playwright-core` with SwiftShader WebGL (`scenarios/capture.cjs`). Run at `1280×800` (desktop) and `390×844` (phone, `touch: true`). All new scenarios (`scenarios/full-*.json`), screenshots (`shots/full-*.png`), and `document.body.innerText` dumps (`text/full-*.txt`) are saved in this folder.
- **Not run, and why:**
  - `prototype-scale` `?variant=default`: skipped because it is the pre-connected-system `master` baseline, not a prototype variant.
  - `Variant B` `20× preview` button tap on `390×844`: skipped; `1×` real-time pulse and phone layout were captured (`shots/full-proto-b-390_01-t5.png`), and `20×` behaviour was verified on desktop (`shots/full-proto-b-1280_03-20x.png`).
  - `master` `Compressed` toggle click on `1280×800`: skipped; compressed overview layout was captured on `390×844` where `master` defaults to compressed (`shots/full-master-390_02-t15.png`).
  - `master` `Back to Earth` button on `390×844`: `clickText` timed out after 10 s in `master-neo-390` even though the pill is visible top-right (`shots/full-master-neo-390_01-neo-view.png`); not retried with a coordinate click.

---

## What the prototype has that `master` lacks

Ranked by how much of the prototype's impression each row carries (researcher's judgment, ordered from highest impact to lowest).

| # | What it is | Where in the prototype | What `master` does | Screenshot pair (proto, `master`) | Ticket (Status) |
|---|---|---|---|---|---|
| 1 | **Calm, minimal HUD (3–4 surfaces instead of 8)** — only title, one context card, one rail/stepper, and legend; no permanent slider, light-rate bar, or mode toggle stacking on the left. | Variants A, B, C (`VariantA.tsx`, `VariantB.tsx`, `VariantC.tsx`). | Shows 8 simultaneous HUD surfaces on desktop overview (title, distance+slider, light-speed+4 rate buttons, True/Compressed toggle, legend, right stop rail, `View from a NEO…` select, `Today's NEOs list`). Touches the user's HUD verdict in `hud-at-the-right-moment-2026-12-07.md` ("it's just a dashboard"). | `shots/full-proto-a-1280_02-t15.png`, `shots/full-master-open-1280_02-t15.png` | `19-hint-fade-and-controls-where-they-apply.md` (`ready-for-agent`, covers hint fade only; card count/summoning has no ticket) |
| 2 | **Broad glowing light wavefront from Earth at the overview, with live `Light ETA` countdowns on every NEO** — the pulse starts on load, rings are labelled (`1 LD · Moon · 1.28 s`), and the camera stays still so you watch the wave cross the solar neighborhood. | Variant B (`VariantB.tsx`: custom radial pulse shader `uRadius`, live `Light ETA` per NEO, `1×` / `20× preview`). | Light pulse only runs after clicking `Run at light speed`; camera travels outward with the front (leaving NEO labels off-frame by 21 s); NEOs have no live `Light ETA` countdown; wavefront is a thinner band. | `shots/full-proto-b-1280_01-t5.png`, `shots/full-master-light-1280_02-light-9s.png` | `17-rocks-light-and-pulse.md` (`ready-for-agent`, covers pulse look; keeping camera still & always-on ETAs reverse `06-light-ruler.md`) |
| 3 | **High-detail sculpted asteroid with 10 rimmed impact craters and dramatic key sunlight** — smooth vertex-colored rock with crater bowls, raised rims, and deep shadow contrast. | Variant C (`VariantC.tsx`: indexed `SphereGeometry` with 10 seeded craters, vertex color tinting, strong directional sun + dim ambient). | Draws a flat-shaded low-poly icosahedron (`RockyNeo.tsx` / `rockGeometry.ts`) with flatter lighting. | `shots/full-proto-c-1280_01-t5.png`, `shots/full-master-neoview-1280_01-neo-view.png` | `17-rocks-light-and-pulse.md` (`ready-for-agent`) |
| 4 | **Earth and Moon visible in frame by default at the NEO view, with `Earth` and `Moon` labels** — looking past the rock immediately shows where home is and how small it looks. | Variant C (`VariantC.tsx`: `DistantEarthAndMoon` placed in open sky between rock and right stepper). | Earth is off-screen by default (`55°` to the left in `What is drawn here`). On desktop the `← Earth` edge pill is tucked behind the left distance card (only ~2 px peeks out); on phone it sits above the card. | `shots/full-proto-c-1280_01-t5.png`, `shots/full-master-neoview-1280_01-neo-view.png` | None (reverses `07-view-from-a-neo.md` "usual case"; edge-marker visibility touches `18`) |
| 5 | **Drag orbits around the rock and wheel zooms locally without kicking you back to the overview** — you can pan around to find Earth without escaping the NEO view. | Variant C (`VariantC.tsx`: `OrbitControls` with `minDistance={3.2}`, `maxDistance={9.5}`, `enablePan={false}`). | Dragging 260 px or wheeling out immediately exits the NEO view back to the `197 million km` overview. | `shots/full-proto-c-1280_02-drag-right.png`, `shots/full-master-neoview-1280_04-after-drag.png` | `20-neo-view-drag-orbits-the-rock.md` (`ready-for-agent`) |
| 6 | **Two-disc Earth vs. full Moon angular size comparison graphic** — side-by-side Moon and Earth discs inside the NEO card showing apparent width at a glance. | Variant C (`VariantC.tsx`: two-disc SVG/box beside `Estimated diameter` and `Relative speed`). | States the ratio in prose only (`looks about 1/4th as wide as the full Moon`), with no visual disc comparison. | `shots/full-proto-c-close-1280_01-t3.png`, `shots/full-master-neoview-1280_01-neo-view.png` | None (noted in `prototype-gap-list-2026-12-06.md`) |
| 7 | **Uncluttered NEO markers without stretched trails, keeping Earth visible at the overview** — clean dots + pills without grey streak lines crossing rings or pills sitting on Earth's center label. | Variant A & B (`VariantA.tsx`, `VariantB.tsx`: `Earth` label distinct from `(2016 NV)` pill; no stretched trails). | Draws stretched grey trails (`NeoTrail.tsx`) behind every dot; at `1280×800` overview, `(2016 NV) 14.2 lunar distances CLOSEST` overlaps `Earth (smaller than a pixel from here)`. | `shots/full-proto-a-1280_02-t15.png`, `shots/full-master-open-1280_02-t15.png` | `09-art-rocky-shapes-and-trails.md` (`done`, added trails); label overlap is `none` |
| 8 | **12-second eased pull-back with `Replay pull-back` button and `Space`/`Esc` skip** — lingers near Earth and the Moon's orbit (`288,164 km` at 5 s) so the scale transition sinks in, and lets visitors replay it. | Variant A (`VariantA.tsx`: `INTRO_DURATION_SEC = 12.0`, quadratic ease-in-out, `Replay pull-back` button after settle). | Pull-back is 6 s (`DEFAULT_PULLBACK_DURATION_SEC = 6` in `track.ts`), already at `145 million km` by 5 s; has `Skip` while playing, but no `Replay pull-back` button once settled. | `shots/full-proto-a-1280_01-t5.png`, `shots/full-master-open-1280_01-t5.png` | `15-opening-and-camera-path.md` (`done`, matched Earth size/elevation/ring fade, kept 6 s duration) |
| 9 | **Named `NEAREST → FARTHEST` list with `↑ Closer` / `↓ Farther` stepper and `ArrowUp`/`ArrowDown` keys at the NEO view** — shows all today's NEOs with distances and lets you jump to any rock in one click. | Variant C (`VariantC.tsx`: right-hand `NEAREST → FARTHEST` panel with `↑ Closer` / `↓ Farther` and clickable list). | Shows `Previous NEO` / `Next NEO` buttons and `[` / `]` keys (only steps one by one; `ArrowUp`/`ArrowDown` do nothing in NEO view; jumping requires the `View from a NEO…` `<select>`). | `shots/full-proto-c-1280_01-t5.png`, `shots/full-master-neoview-1280_01-neo-view.png` | None (covered partly by `07-view-from-a-neo.md` `done` select menu) |
| 10 | **Per-NEO passenger-jet travel time comparison and `Next arrival` readout** — e.g. `~254 days by passenger jet` in the left light-pulse list and `Next arrival: (2016 NV) in 13.7 s`. | Variant B (`VariantB.tsx`: `PASSENGER_JET_KM_PER_HOUR = 900`, `Next arrival:` line). | Shows light travel time only (`light takes 18 s to reach it`); no passenger-jet comparison or next-arrival countdown. | `shots/full-proto-b-1280_01-t5.png`, `shots/full-master-light-1280_01-light-3s.png` | None |
| 11 | **Clicking a NEO pill in the overview explains `Potentially hazardous` in place with a NASA CNEOS link** — Variant A shows a concise bottom-left callout when a hazardous NEO is clicked, without opening a full-height drawer. | Variant A (`VariantA.tsx`: `Selected NEO` bottom-left card). | Clicking `Closest today` or a NEO opens the full-height right `NeoPanel` drawer (`View from here`, Miss distance, Light time, Earth's apparent size, diameter, speed). | `shots/full-proto-a-neo-1280_01-neo-view.png`, `shots/full-master-neo-1280_01-neo-view.png` | None (HUD summoning touches `hud-at-the-right-moment-2026-12-07.md`) |

---

## What `master` has that the prototype lacks

These work on `master` and are not in `prototype-scale`, so they should not be lost.

| # | What it is | Where on `master` | What the prototype does | Screenshot pair (`master`, proto) | Ticket (Status) |
|---|---|---|---|---|---|
| 1 | **One connected camera track** joining the Earth opening, Moon's orbit, Today overview, light-speed ruler, and NEO views in a single experience without a variant switcher. | `src/lib/scene/track.ts`, `SceneCanvas.tsx`, `TrackLayer.tsx` | Three separate `?variant=a|b|c` pages with a bottom `Proto` switcher. | `shots/full-master-open-1280_02-t15.png`, `shots/full-proto-a-1280_02-t15.png` | `02-track-module.md`, `05-camera-track-in-the-scene.md` (`done`) |
| 2 | **Phone-first `Compressed` distance mode and folded `More` / `Key` HUD** — on `390×844`, `master` defaults to Compressed so Earth, Moon's orbit, and all NEOs fit cleanly on screen, and folds secondary controls. | `src/lib/scene/compressedFit.ts`, `DistanceModeControl.tsx`, `SceneHud.tsx` | Variant A stays in True Scale on phone (Earth tiny, outer NEO clipped); Variant C's stepper overlaps the caption card on phone. | `shots/full-master-390_02-t15.png`, `shots/full-proto-c-390_01-t3.png` | `10-compressed-view-mode.md`, `16-readout-declutter.md` (`done`) |
| 3 | **Rich `NeoPanel` detail drawer and `What is drawn here` honest-scale fold** — full NASA metrics, expandable term explanations (`What is a NEO?`, `About Miss distance`), and `Rock drawn at 43% of its true size` disclosure. | `src/components/NeoPanel.tsx`, `src/components/Scene/NeoViewHud.tsx` | Variant A shows only a hazardous-status card; Variant C shows diameter/speed/light without expandable term definitions or rock-scale disclosure. | `shots/full-master-neo-1280_01-neo-view.png`, `shots/full-proto-a-neo-1280_01-neo-view.png` | `03-words.md`, `11-text-equivalents.md`, `18-neo-view-clear-rock-and-honest-control.md` (`done`) |
| 4 | **Close-pass `Moon · 1 lunar distance` label duplication defect (to note)** — on `master` `/?fixture=close` and light run, `Moon · 1 lunar distance` renders twice in the DOM/scene (`text/full-master-close-1280-02-t15.txt`). | `src/components/Scene/SceneLabels.tsx` / `MoonOrbitRing.tsx` | Variant A & B render `Moon · 1 LD` once. | `shots/full-master-close-1280_02-t15.png`, `shots/full-proto-a-close-1280_02-t15.png` | None (defect observed during run) |

---

## Same in both

- **Opening Earth size & shader:** Both open with Earth filling ~80–85% of the viewport height, using the same day/night terminator, ocean specular, and Fresnel atmospheric rim shader (`VariantA.tsx` and `earthShaders.ts`, matched in ticket 15).
- **Camera elevation & Moon ring fade:** Both rise from `0.16` rad (~9°) at Earth to `0.96` rad (~55°) at Today, and fade the Moon's orbit ring in between `12` and `36` Earth radii (`VariantA.tsx` and `track.ts` / `ringFade.ts`, matched in ticket 15).
- **Concentric reference rings:** Both draw `1 LD`, `10 LD`, and `100 LD` rings with light-travel labels (`1.28 s`, `13 s` / `12.8 s`, `2 min 8 s`).
- **Tap in empty space:** Clicking empty canvas space leaves the current view intact in both builds.
- **Loading state & `NASA` / `DRAWN` tags:** Both show a centered spinner for ~1.3–1.6 s on load and tag real vs. invented values with `NASA` / `DRAWN` badges.

---

## The moments

1. **The slow, dramatic pull-back from Earth past the Moon's orbit (Variant A, `0`–`12` s)**
   - **Screenshot:** `shots/full-proto-a-1280_01-t5.png`
   - **Depends on rows:** #8 (12 s eased pull-back), #1 (minimal HUD leaving the center clear), #7 (clean rings/labels).
2. **The glowing light-speed wavefront sweeping across the rings with live `Light ETA` countdowns (Variant B)**
   - **Screenshot:** `shots/full-proto-b-1280_01-t5.png`
   - **Depends on rows:** #2 (broad glowing wavefront, static camera, live `Light ETA` on every NEO), #10 (passenger-jet comparison).
3. **Standing beside a sculpted, cratered asteroid with Earth and the Moon hanging in the open sky (Variant C)**
   - **Screenshot:** `shots/full-proto-c-1280_01-t5.png` (and `shots/full-proto-c-close-1280_01-t3.png` on a close pass)
   - **Depends on rows:** #3 (10-crater sculpted rock & sunlight), #4 (Earth & Moon in frame by default), #5 (orbit drag without exiting), #6 (two-disc Earth vs. Moon comparison), #9 (`NEAREST → FARTHEST` stepper).

---

## Open questions

(The three questions already in `findings.md` — Earth in frame by default at NEO view, light-run camera/ETAs vs. ticket 06, and NEO-view wheel behavior — are not repeated here.)

Open question (user): Should `master` replace the 8-surface desktop HUD with the prototype's 3–4 surface layout (summoning secondary controls like the slider, light-rate bar, and `Distances` toggle only when needed, per `hud-at-the-right-moment-2026-12-07.md`), or keep the current desktop HUD until ticket 19 is rewritten?

Open question (user): Should `master` restore Variant A's 12-second eased pull-back and `Replay pull-back` button (reversing ticket 15's 6-second duration), or keep the 6-second pull-back?
