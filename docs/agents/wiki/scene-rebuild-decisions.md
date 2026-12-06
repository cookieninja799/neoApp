# Scene rebuild: decisions before the spec

The user's answers, taken one at a time on 2026-12-06, to the questions a read-only survey of the app raised before a spec could be written. The survey was a subagent's report in the chief-of-staff session of that day, against `1f8d287`; it is not filed in the repo. Related: [project-background](project-background.md), `docs/VISION.md`, the open entry in `docs/plans/findings/INBOX.md`.

## What the survey found, as of `1f8d287`

- `src/` was 411 lines in 8 files, one route, no tests. `OrbitalVisualization.tsx` drew satellites from a TLE file fetched from unpkg; no NEO data reached the 3D view.
- `Dash.tsx` fetched NASA's `/neo/rest/v1/feed/today` from the browser with `NEXT_PUBLIC_NASA_API_KEY`, so the key shipped to every visitor. No cache, no fallback.
- A `.env` was committed at `e5fbd1b` and untracked at `e5d1cab`; a pattern search matched one key-like line in it. The chief of staff recommended the user rotate the NASA key. Whether the user did is not recorded as of 2026-12-06.
- `package.json` listed a stray `three.js@0.77.1` beside the real `three`.

## Decisions

- 2026-12-06, Q1, other dates: "yes today only for now". The first version shows today only, with the last good day as the fallback. This answers the first open question in `docs/VISION.md` for now; the vision file was not edited on that date.
- 2026-12-06, Q2, Horizons: "yes stay invented for now". Approach directions stay invented in the first version; Horizons is left for later. This answers the second open question in `docs/VISION.md` for now.
- 2026-12-06, Q3, the 3D library: "yes go with react-three-fiber". The rebuild leaves `react-globe.gl`. The survey had found the globe library's model geographic (latitude, longitude, altitude over a spinning Earth) and had not tested its camera range or glow effects.
- 2026-12-06, Q4, beyond the scene: "yes to all three". (a) Upgrade Next, React and eslint first, as the first ticket, before the scene is built. (b) Add a test runner and test the data layer (fetch, normalising, last-good-day fallback) and the mapping from NEO data to scene values; no tests of the 3D rendering. (c) Keep the agent workflow files in the repo, and have the README say in two lines that the app is built with an agent workflow and where it lives.
- 2026-12-06: with Q4 the user confirmed the chief of staff's reading in [project-background](project-background.md) that the code is on show too.
