# Runtime check, ticket 15: the opening and the camera path

Run on 2026-12-07, local (desktop-2o35kmv), `next dev` on port 3115 from the branch `connected-system-15`, headless Chromium on software GL (SwiftShader), `?fixture=far` and `?fixture=close`, at 1280 by 800 (`desktop`) and 390 by 844 (`phone`, touch, which opens in compressed distances). Script: `rc.mjs` (ticket 13's pattern), run with `node rc.mjs shots|drag|duration|reduced`. It needs `playwright-core` and a Chromium, and a dev server at `RC_BASE`. In `shots` the clock is held from page start and stepped forward 40 ms at a time to reach each distance, because a running clock on software GL overshoots. Numbers come from the dev handle (`window.__scene`): the camera's distance from Earth, its elevation above the Moon's orbital plane, Earth's silhouette worked from the distance and field of view, the ring's material opacity, and every NEO's projected position.

## What was seen

| Frame | desktop far | desktop close | phone far | phone close |
| --- | --- | --- | --- | --- |
| Opening: distance, elevation, Earth's silhouette, ring opacity | 3.02, 9.2°, 0.848, 0 (hidden) | 3.02, 9.2°, 0.848, 0 | 6.53, 9.2°, 0.81, 0 | 6.53, 9.2°, 0.81, 0 |
| About 10 Earth radii | 10.9, 11.7°, ring 0 | 12.5, 15.3°, ring 0.001 | 10.2, 9.5°, ring 0 | 10.2, 9.9°, ring 0 |
| About 24 | 28.3, 16.4°, ring 0.42 | 30.4, 23.5°, ring 0.48 | 24.5, 13.8°, ring 0.55 | 25.0, 36.9°, ring 0.55 |
| About 40 | 40.5, 18.6°, ring 0.55 | 42.1, 27.0°, ring 0.55 | at Today (below) | at Today (below) |
| Today: elevation, NEOs in frame (largest NDC) | 55.0°, 4/4 (0.42) | 55.0°, 4/4 (0.79) | 55.0°, 4/4 (0.97) | 55.0°, 4/4 (0.97) |

- **Opening** (`*-1-opening.png`): Earth fills the frame, no Moon ring across it. On the desktop the readout covers Earth's lower part; on the phone the HUD covers about the lower two thirds of Earth. That is ticket 16's to fix (the ticket says not to move the HUD here). A thin line at the horizon, broken by Earth, is the ruler's 100 lunar distance ring seen almost edge-on, with its label "100 lunar distances · 2 min 8 s of light travel" drawn over Earth. It is the ruler's, not the Moon ring (whose opacity reads 0).
- **The climb** (`*-2-at-10.png`, `*-3-at-24.png`, `*-4-at-40.png`): the elevation rises frame by frame and the ring fades in. On the phone the camera never goes past 32.7 Earth radii, because the phone opens in compressed distances, so the "about 40" frame is Today. In compressed distances the ring is drawn smaller, and its fade is measured against the ring as drawn (see the ticket's Comments). So at 24.5 radii on the phone it is already full, and it shows as a line above Earth, not across it.
- **Today** (`*-5-today.png`): the view is from above, with the ruler and Moon rings as ellipses around Earth and today's NEOs around them. On the phone the NEOs sit near the frame's edges (largest NDC 0.97, the compressed fit's margin), and the HUD covers the lower half of the frame.
- **A drag, then a scroll** (`drag`, desktop far, `desktop-far-drag-*.png`): the drag was 40 px down the screen at Today, then four wheel turns in. The camera rose from 55.0° to 72.4° (17.4°; the first reading, 6 s after the drag, was 70.4°: damping is slow on software GL). After the scroll it was at 40.3°. The same scroll without the drag gives 22.3° at the same slider value (360): the drag is still there, 18.0° above the track (the last 0.6° is damping that was still settling).
- **Reduced motion** (`reduced`, `prefers-reduced-motion: reduce`, far day, `*-far-reduced-today.png`): the page opens on Today (slider 1000) at 55.0°, with no Skip shown, and nothing changes over the next 3 seconds (the same distance and elevation).
- **Pull-back seconds**, from Skip shown to Skip gone (ticket 05's measure, `duration`): desktop far 5.98, desktop close 5.81, phone far 5.39, phone close 5.25. The cap is 6. They are longer than ticket 13's 4.6 to 5.5 because the Earth stop now sits near the track's near end (3.02 against 2.75 Earth radii), so the span from Earth to Today is almost the whole track.
- No console errors in `shots`.

## Leaving a NEO view (fix round, 2026-12-07)

The spec review asked whether leaving a NEO view folds the NEO view camera's elevation into the drag offset. `neoview` scenario (desktop far): no drag, Today or the Earth stop button, pick the first NEO in "View from a NEO…", wait 5 s, press "Back to Earth", wait 8 s, read the camera. The track's elevation at the Earth stop is 9.2°.

- Before the fix: the camera came back at **−30.8°** (entered from Today) and **−36.7°** (entered from the Earth stop), below the Moon's plane. The NEO view's move back, which places the camera after the track layer each frame, had been read as a drag and clamped to −0.8 rad.
- After the fix: **9.2°** in both cases (`desktop-far-neoview-from-*-back-to-earth.png`). The `drag` scenario, run again, still keeps a real drag (17.7° at Today, 18.0° above the undragged camera after the scroll).

## What was not seen

- Nothing ran on a real GPU or in a real browser window: headless software GL only, at a few frames a second. Damping and the ring's fade were read at held clocks, not watched in motion at 60 fps.
- The drag at the pole clamp (77°) was not checked at runtime; the unit test covers it. An earlier run with a 120 px drag read 78.7° while damping was still running: OrbitControls' damping, applied after the track layer, carries the camera a little past the clamp until it settles back. Seen once, in passing.
- The phone was not dragged; no touch drag was driven.
- A resize during the climb, and coming back from a NEO view, were not driven.
