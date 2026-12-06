# Scene rebuild: decisions before the spec

The user's answers, taken one at a time on 2026-12-06, to the questions a read-only survey of the app raised before a spec could be written. The survey was a subagent's report in the chief-of-staff session of that day, against `1f8d287`; it is not filed in the repo. Related: [project-background](project-background.md), `docs/VISION.md`, the open entry in `docs/plans/findings/INBOX.md`.

## What the survey found, as of `1f8d287`

- `src/` was 411 lines in 8 files, one route, no tests. `OrbitalVisualization.tsx` drew satellites from a TLE file fetched from unpkg; no NEO data reached the 3D view.
- `Dash.tsx` fetched NASA's `/neo/rest/v1/feed/today` from the browser with `NEXT_PUBLIC_NASA_API_KEY`, so the key shipped to every visitor. No cache, no fallback.
- A `.env` was committed at `e5fbd1b` and untracked at `e5d1cab`; a pattern search matched one key-like line in it. The chief of staff recommended the user rotate the NASA key. Whether the user did is not recorded as of 2026-12-06.
- `package.json` listed a stray `three.js@0.77.1` beside the real `three`.

## The spec and the amped spec

- 2026-12-06: the spec was committed at `288fdf6`, `docs/plans/scene-rebuild/spec.md`, Status `needs-info` with six open questions for the user. It requires Next 16 and React 19, because `@react-three/fiber@9` needs React 19.
- 2026-12-06, the user: "you also spin up a neon bot that takes the spec and cranks it up a few notches to make it more fun and interactive", then "own herdr pane and branch yes". Started with `./wf dispatch builder spec-amp … --worktree scene-rebuild-amped`: agent `spec-amp`, pane `w7:p7` in the first tab of workspace `w7`, `gemini-4-neon-medium` on the builder row, worktree `~/Projects/neoApp-scene-rebuild-amped`, branch `scene-rebuild-amped`, brief `docs/agents/handoffs/briefs-2026-12-06/spec-amp-neon.md`. It proposes additions in `docs/plans/scene-rebuild/amped.md` and revises the spec on its branch; the user picks.
- Friction on that dispatch: the first try was refused for capacity (2.13 GiB available, 0.63 projected, minimum 1.50) until the user closed the browser; the second stopped with status `banner` on Antigravity's "Auto is now the default agent mode" promo, cleared with `herdr agent send-keys spec-amp esc` and `./wf dispatch --resume`.

## Decisions

- 2026-12-06, Q1, other dates: "yes today only for now". The first version shows today only, with the last good day as the fallback. This answers the first open question in `docs/VISION.md` for now; the vision file was not edited on that date.
- 2026-12-06, Q2, Horizons: "yes stay invented for now". Approach directions stay invented in the first version; Horizons is left for later. This answers the second open question in `docs/VISION.md` for now.
- 2026-12-06, Q3, the 3D library: "yes go with react-three-fiber". The rebuild leaves `react-globe.gl`. The survey had found the globe library's model geographic (latitude, longitude, altitude over a spinning Earth) and had not tested its camera range or glow effects.
- 2026-12-06, Q4, beyond the scene: "yes to all three". (a) Upgrade Next, React and eslint first, as the first ticket, before the scene is built. (b) Add a test runner and test the data layer (fetch, normalising, last-good-day fallback) and the mapping from NEO data to scene values; no tests of the 3D rendering. (c) Keep the agent workflow files in the repo, and have the README say in two lines that the app is built with an agent workflow and where it lives.
- 2026-12-06, spec open question 1, where the last good day is kept: "yes to q1". The server serves the last day it fetched, and one real day committed in the repo is the floor under it; the label says which day is shown.
- 2026-12-06: the Neon agent finished at `b16670f` on `scene-rebuild-amped`: thirteen additions in `docs/plans/scene-rebuild/amped.md`, its top five (ride-along camera, "Play today" scrubber, postcard, size comparison stage, daily sky palette) woven into the spec on that branch. The chief of staff recommended its top five plus 6 (hover whisper), 7 ("Tour today") and 8 (true-scale toggle), holding 9 to 13 for a second round. The user: "your recs are perfect". So additions 1 to 8 are in.
- 2026-12-06, spec open question 2, how invented values are marked: the chief of staff had recommended an always-visible legend line plus "NASA" and "drawn" tags in the panel, and read "your recs are perfect" as covering it too. Chief of staff's reading; the user was told so and had not objected as of that message.
- 2026-12-06: round 2 on `scene-rebuild-amped` finished at `de237c5`: additions 6 to 8 and the two answered questions are in the spec there; five open questions remained.
- 2026-12-06, the phone scene: "yes to q3". Phones keep every NEO, the tap for true numbers, the Moon's orbit, the legend and all eight additions in their phone form; they drop glow, most of the starfield, trails and fine NEO geometry; pixel ratio is capped at 1.5.
- 2026-12-06, how a potentially hazardous NEO looks: "yes". A thin warm-gold halo ring and a slightly different shape; no red, no pulsing, no warning symbol; tapping it explains NASA's classification in place and that it says nothing about an impact.
- 2026-12-06, lunar distances: "yes". The panel leads with Miss distance in lunar distances (NASA's own figure, tagged "NASA"), with kilometres on the line below.
- 2026-12-06, how the scrubber starts: "yes". Paused at the current UTC time, the scene gently alive, a visible Play button; nothing auto-advances.
- 2026-12-06, the NASA key: "i have yes the one in our local env is a new one". The key committed at `e5fbd1b` is no longer the one in use. The user did not answer, in that message, whether the variable may be renamed to `NASA_API_KEY` or whether the app is deployed anywhere; the chief of staff had the spec treat the rename as decided (its recommendation) and worded the hosting step to hold either way.
- 2026-12-06, later: "yes rename is fine, its not deployed anywhere". The rename to `NASA_API_KEY` is the user's decision, and on that date the app was not deployed anywhere. A check of the user's connected Vercel account the same day had found no project for this repo.
- 2026-12-06: with Q4 the user confirmed the chief of staff's reading in [project-background](project-background.md) that the code is on show too.
- 2026-12-06, the scrubber on a last-good day: "yes to all that". On a last-good or snapshot day the scrubber opens paused at 12:00 UTC of the stored day; the day label says which day is shown. In the spec (slices 3 and 5) and ticket 14.
- 2026-12-06: the user said yes to fixing the spec slips (bloom line struck, the gold-free palette re-attributed as the spec's own rule, the stale comparison reference removed, the slice numbering made unambiguous) and to rewording the two "Open questions" in `docs/VISION.md` as not-now decisions to revisit after the first version (reopening is the user's call).
- 2026-12-06: `scene-rebuild-amped` landed on `master` (d8d7356) and pushed. The spec was broken into 21 tickets (511cdbc), eight of them the additions. The tickets review (a Claude agent reading a Gemini-revised spec) found no contradiction with the vision or the decisions; six slips, listed in the chief of staff report, all fixed or ticketed.
- 2026-12-06: the user said yes to closing the Neon pane (`spec-amp`) and removing its worktree and branch; done the same day.
- 2026-12-06: the user said yes to starting ticket 01 (the upgrade) on the default builder row (`gemini-4-neon-medium`) in its own pane, with reviews on Claude rows.
