# Findings inbox

Raw notes that are not tickets yet: something the user saw while using the product, a quirk a runtime check hit, a gripe said in passing. Anyone appends; nobody builds from here.

Each entry is one dated line: what was seen, where, and who saw it. Keep the user's own words when they said it.

At triage (`triage` skill, with the user) each line becomes a ticket in a plan, a line in an existing ticket's Comments, or is struck through with the reason. A line that has been triaged says where it went.

## Open

## Triaged

- ~~2026-12-06: The 3D view (`src/components/OrbitalPath/OrbitalVisualization.tsx`) plots low-Earth-orbit satellites from a globe.gl demo dataset, not NEOs. This goes against `docs/VISION.md` principle 2 and its "Not doing" list; the vision calls for an Earth-centred scene of today's NEOs with the Moon's orbit as a yardstick. Seen by the agent in the vision grilling session; the user agreed it becomes a ticket. Triaged 2026-12-06 (the user agreed): became tickets `docs/plans/scene-rebuild/issues/07-scene-in-react-three-fiber.md` (draws NEOs, removes the satellite code) and `10-full-screen-scene-page-overlays.md` (the Scene becomes the page).~~ Closed 2026-12-06 on branch `scene-rebuild-07`: `OrbitalVisualization`, `react-globe.gl`, `satellite.js`, and all `unpkg` fetches removed and replaced by the react-three-fiber Scene (`src/components/Scene/`).
