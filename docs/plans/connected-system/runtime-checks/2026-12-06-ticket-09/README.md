# Ticket 09 runtime check, 2026-12-06

Headless Chromium with SwiftShader (software GL), dev server on branch `connected-system-09`, `?fixture=far|close`, at 1280x800 (desktop) and 390x844 (phone), each with and without reduced motion. Script: `rc.mjs` (ticket 04's pattern; needs `playwright-core` from another project's `node_modules`, set `PW_CORE`, `BASE`, `OUT`). Shots: `shots/{desktop,phone,reduced,phone-reduced}-{far,close}-{today,near-<id>}.png`.

Seen:
- No console errors in any run (the one "NASA_API_KEY is not set" server notice is expected here).
- Today stop: every NEO has a short, thin, soft line behind it, measured 29.5 to 45.5 px on screen (floor 24, cap 64), longer for faster NEOs (21.3 km/s longer than 6.8 km/s). The lines run sideways to the line from Earth: none points at Earth, none arcs, none ends anywhere. By eye none reads as a prediction.
- Desktop trails fade along their length (fade texture present); phone, reduced-motion and phone-reduced trails are an even line (no texture). Nothing animates in any tier.
- Legend shows the trails line, tagged DRAWN, in all runs.
- Near camera (set by script on a NEO; its near plane lowered): the rock mesh takes over from the marker. Rocks differ by NEO. The Potentially hazardous one keeps big flat pentagonal facets (144 faces desktop, 36 phone) against 320 and 80 for the others, in the warm color already used, no red, no pulse; the gold halo stays on the marker only (seen at the Today stop).
- Faces by tier: desktop 320 / 144 (hazardous), phone 80 / 36.

Not seen: a real phone, a real GPU, touch picking, a trail's fade at real device pixel ratios. The near-camera phone shots are framed too tight by the script (the rock fills the screen). A few trail lengths over 64 px in the logs belong to NEOs far off the near camera's screen edge, where perspective inflates the projection; none were on screen.

Finding for the chief of staff: at the shipped near plane (0.05 Earth radii, about 318 km) no real NEO mesh is ever large enough to pass its marker (a 195 m rock projects under 4 px at the nearest allowed distance), so rocks show only where a later ticket's camera (view from a NEO) lowers the near plane. Until then the Scene shows marker plus trail. The check above lowered `camera.near` by hand.
