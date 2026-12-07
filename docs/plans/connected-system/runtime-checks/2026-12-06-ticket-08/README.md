# Ticket 08 runtime check, 2026-12-06

Headless Chromium with SwiftShader (software GL), dev server on branch `connected-system-08` (port 3081), `?fixture=far|close`, at 1280x800 (desktop) and 390x844 (phone), plus 1280x800 with `prefers-reduced-motion: reduce`. Script: `rc.mjs` (ticket 04's pattern; needs `playwright-core`, found only in another project's `node_modules`, set `PW`).

Per run, four pictures in `shots/`: `<tier>-<fixture>-today.png` (the Today stop), `-close-earth.png` (camera 9.7 Earth radii out, lit face), `-terminator.png` (camera at the side, day and night edge in view), `-far-camera.png` (beyond the Moon's orbit, off axis).

Seen:
- No console errors in any run (the one dev message is the missing `NASA_API_KEY` notice). `logarithmicDepthBuffer` true, near 0.05, far 1000000.
- Earth: lit side toward the key light, a soft terminator, a thin rim glow, a faint atmosphere with no hard outer edge. The texture is the repo's own Blue Marble.
- Stars: a richer field with several brightness and color classes and a faint band; phones get 900 stars, desktop 2600.
- Bloom present on desktop (the lit limb glows), absent at phone width and under reduced motion. The gold halo on the hazardous NEO stays a ring (close fixture, `desktop-close-today.png`).
- The composer (`EffectComposer` + `UnrealBloomPass` + `OutputPass` from three's own examples, so no new dependency) works with the logarithmic depth buffer: no z-fighting, nothing hiding behind the Earth or the Moon's ring, at the close and the far camera on both fixture days.
- Sky background pixel (100,300) is (5, 8, 20) on desktop with bloom, on phone and under reduced motion: the same color on both paths.
- Frame rate in software GL, not a real phone, over 8 s, by run (three full runs): phone far 25.8, 27.5, 23.3, 31.9 fps (ticket 04: 22.3); phone close 14.2, 14.9, 17.0, 17.0 fps (ticket 04: 17.4). Desktop with bloom in software GL is 2 to 3 fps (the bloom pass at 1280x800 with 4x MSAA, on the CPU); reduced motion 19.4 to 24.8 fps. The desktop figure says nothing about a real GPU.

Not seen: a real phone, a real GPU (desktop bloom speed is unknown there), picking by touch, the daily tint wired (nothing passes a tint yet).

Fixed during the check: a hard outer ring on the atmosphere; a grey twilight stripe; bloom firing on polar snow (a smudge off the limb, now capped under the threshold); the bloom path tone-mapping the sky background darker than the plain path.
