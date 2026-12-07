# Ticket 04 runtime check, 2026-12-06

Headless Chromium with SwiftShader (software GL), dev server on branch `connected-system-04`, `?fixture=far|close`, at 1280x800 (desktop) and 390x844 (phone). Script: `rc.mjs` (copy of ticket 11's pattern; needs `playwright-core`, which was found only in another project's `node_modules`).

Seen:
- No console errors in any of the four runs. `logarithmicDepthBuffer` true, near 0.05, far 1000000.
- The legend shows the true-proportion line tagged DRAWN. The Earth pip label "Earth, a pip smaller than a pixel at this scale" shows in all four.
- The fixtures hold 4 NEOs (the page header says "5 NEOs", the real day). All 4 markers project inside the viewport in all four runs and are visible in the screenshots (the coordinator looked at desktop-close and phone-far; the earlier coordinator at all four). None lost.
- Earth is a pip by design at this framing. The Moon ring is a small ellipse on the close day and sub-pixel on the far day.
- Phone-width frame rate in software GL, not a real phone: 22.3 fps (far), 17.4 fps (close).

Not seen: a real phone, a real GPU, picking by touch, reduced motion.

Known in the pictures: the legend's Moon label still reads "to scale of nothing else" (`MOON_ORBIT_LABEL` in `src/lib/neo/overlay.ts`, wrong beside the true-proportion line); the Next dev badge covers the legend's first row at phone width (development only).

Screenshots: `shots/{desktop,phone}-{far,close}.png`.
