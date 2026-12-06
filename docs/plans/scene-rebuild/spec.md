Status: ready-for-agent

# Scene rebuild: from the learning playground to the vision

Written 2026-12-06 by the chief of staff's spec writer, from the vision grilling (`docs/VISION.md`, `GLOSSARY.md`), the open entry in `docs/plans/findings/INBOX.md` (the 3D view plots demo satellites, not NEOs), the read-only survey of the app at `1f8d287`, and the user's four decisions of the same day in `docs/agents/wiki/scene-rebuild-decisions.md`. Every decision below is the user's unless marked "spec default". The user said "yes write the spec" on 2026-12-06. Domain terms are `GLOSSARY.md`'s: **NEO**, **Today's NEOs**, **Scene**, **Close approach**, **Miss distance**, **Potentially hazardous**.

`ready-for-agent` because all open questions have been answered by the user on 2026-12-06; this spec is ready to be broken into tickets (`to-tickets`).

*Amped revision (2026-12-06, branch `scene-rebuild-amped`):* The user picked additions 1 to 8 from [amped.md](amped.md) for this version and held 9 to 13 for a second round once the Scene exists, and answered all open questions on 2026-12-06. This revision weaves additions 1 to 8 and all user decisions into the plain spec without removing any requirement.

## Tickets

Written 2026-12-06 (`to-tickets`), from the slices in "Order and dependencies". Tickets 13 to 20 are the eight additions (1 to 8 in [amped.md](amped.md)), one each, so each can be built, judged and dropped alone; additions 9 to 13 of amped.md are held and have no ticket. Ticket 21 (slice 7) is meant to be built last.

Compressed distances are now a named mode; see `docs/plans/connected-system/spec.md`. Tickets 13, 20 and 22 are closed (`wontfix`) into that plan's tickets 07, 10, and 05 and 10; they are not deleted.

| # | Ticket | Blocked by | Status |
|---|---|---|---|
| 01 | [Upgrade to Next 16, React 19 and ESLint 9, with a test runner](issues/01-upgrade-next-react-eslint-test-runner.md) | - | done |
| 02 | [Drop the stray and unused dependencies, add `engines`, rename the package](issues/02-dependency-clean-up.md) | 01 | done |
| 03 | [Server NEO-day module with one shared NEO type](issues/03-server-neo-day-module.md) | 01 | done |
| 04 | [Move the NASA key to the server; the page reads the day](issues/04-key-to-server-page-reads-day.md) | 03 | done |
| 05 | [Last good day, labelled](issues/05-last-good-day.md) | 03, 04 | done |
| 06 | [Scene-values module (pure mapping from NEOs to Scene values)](issues/06-scene-values-module.md) | 03 | done |
| 07 | [The Scene in react-three-fiber, replacing the satellite globe](issues/07-scene-in-react-three-fiber.md) | 01, 04, 06 | done |
| 08 | [Terms and links content, written once](issues/08-terms-and-links-content.md) | 01 | done |
| 09 | [The accessible list of Today's NEOs, also the no-WebGL fallback](issues/09-accessible-list-and-no-webgl-fallback.md) | 05, 07, 08 | done |
| 10 | [The Scene is the page: full-screen layout, title, date, legend](issues/10-full-screen-scene-page-overlays.md) | 05, 07, 09 | done |
| 11 | [Tap a NEO: the panel with its true numbers and terms](issues/11-neo-panel-true-numbers.md) | 07, 08, 10 | done |
| 12 | [Phone Scene and reduced-motion Scene](issues/12-phone-scene-and-reduced-motion.md) | 10, 11 | ready-for-agent |
| 13 | [Addition 1: Ride-along camera](issues/13-addition-1-ride-along-camera.md) | 11, 12 | wontfix |
| 14 | [Addition 2: 24-hour Close approach scrubber](issues/14-addition-2-24-hour-close-approach-scrubber.md) | 03, 10, 12, connected-system 01 | ready-for-agent |
| 15 | [Addition 3: Shareable postcard](issues/15-addition-3-shareable-postcard.md) | 11, 12 | ready-for-agent |
| 16 | [Addition 4: Interactive size comparison stage](issues/16-addition-4-size-comparison-stage.md) | 11, 12 | ready-for-agent |
| 17 | [Addition 5: Daily sky signature and factual caption](issues/17-addition-5-daily-sky-signature.md) | 10, 12 | ready-for-agent |
| 18 | [Addition 6: Pointer hover whisper and starfield parallax](issues/18-addition-6-hover-whisper-and-parallax.md) | 10, 11, 12, connected-system 04 | ready-for-agent |
| 19 | [Addition 7: Guided Highlight Tour](issues/19-addition-7-tour-today.md) | 11, 12, connected-system 05, connected-system 07 | ready-for-agent |
| 20 | [Addition 8: True-scale reality check](issues/20-addition-8-true-scale-toggle.md) | 10, 12 | wontfix |
| 21 | [Clean-up, metadata and README](issues/21-clean-up-metadata-readme.md) | 12 | ready-for-agent |
| 22 | [Earth's size in the default view](issues/22-earth-size-in-the-default-view.md) | 10 | wontfix |

## Problem Statement

A visitor who arrives from the author's GitHub or portfolio is meant to see, within ten seconds, what is passing Earth today, how close and how big, and leave having learned something. Today's app does none of that (all `file:line` references are to `1f8d287`).

- **The Scene is not the page and is not about NEOs.** `src/app/page.tsx:9-13` stacks a summary card, a list of cards and a `h-96` card holding the 3D view. That view (`src/components/OrbitalPath/OrbitalVisualization.tsx`) draws low-Earth-orbit satellites from a TLE file fetched from unpkg at run time (`:32`), propagated with `satellite.js` on a fake clock (`:44-71`). No NEO data reaches it: `MyGlobe` takes no props. This contradicts principle 2 and the "Not doing" line on satellites.
- **A true number is not one tap away, and the page can alarm.** The list colours Potentially hazardous NEOs `bg-red-200` and the rest `bg-green-200`, and labels the rest "Not Hazardous" (`src/components/Dashboard/NeoList.tsx:40,45`). "Potentially Hazardous" is never explained (`NeoList.tsx:45`, `Summary.tsx:50`). Principle 4 is contradicted. The only link out is one "Learn More" per card (`NeoList.tsx:46`).
- **The Scene can fail to load.** NASA's feed is fetched in the browser (`src/components/Dashboard/Dash.tsx:44`); on any failure the dashboard becomes the text "Error: ..." (`Dash.tsx:70-72`). There is no cache and no last good day. The 3D view also depends on unpkg for data and textures (`OrbitalVisualization.tsx:32,110-111`).
- **The API key is public.** `NEXT_PUBLIC_NASA_API_KEY` (`Dash.tsx:43`) is compiled into the JavaScript every visitor downloads. A `.env` was also committed at `e5fbd1b` and untracked at `e5d1cab`; a pattern search matched one key-like line (`docs/agents/wiki/scene-rebuild-decisions.md`). The user confirmed on 2026-12-06 that the key has been rotated and the key committed at `e5fbd1b` is no longer in use.
- **There is no phone Scene and no still Scene.** Nothing reads `prefers-reduced-motion`; the 3D view re-propagates every satellite every 3 seconds (`OrbitalVisualization.tsx:44-71`).
- **The code is on show too** (user, 2026-12-06, via `docs/agents/wiki/scene-rebuild-decisions.md`). It is 411 lines in 8 files, with no tests (no test script in `package.json`), the NEO type declared three times (`Dash.tsx:7`, `NeoList.tsx:4`, `Summary.tsx:3`), a page that imports the root layout and wraps itself in it (`page.tsx:2,8`, nesting `<html>`), the metadata still "Create Next App" (`layout.tsx:7-10`), Next 14.2.7 pinned (`package.json:16`), `eslint` at `^8`, and a stray third-party `three.js@0.77.1` (`package.json:24`).

## Solution

A visitor opens the app and meets the Scene: full-screen, Earth-centred, with the Moon's orbit drawn as a yardstick and Today's NEOs around Earth. Each NEO's size, speed and place in the order of distance come from NASA's data for the day; its shape, glow and the direction it comes from are invented, and the page says so. NEOs that NASA classes as Potentially hazardous look distinct and never menacing. Everything else is an overlay on the Scene: a short title and the date, a legend, and a panel that opens when a NEO is tapped, showing its true numbers, with terms explained where they appear and links out to NASA.

The data comes from the server, so the key never reaches the browser. If NASA's feed fails, the visitor sees the last day the app has, labelled with its date. On a phone the Scene is lighter; with reduced motion it is still.

Today only, with approach directions invented (user, 2026-12-06). The app is rebuilt in react-three-fiber (user, 2026-12-06), after Next, React and eslint are upgraded (user, 2026-12-06).

To turn the Scene into a tactile showpiece people play with and share (additions 1 to 8 from [amped.md](amped.md), picked by the user on 2026-12-06), the visitor can also: ride along beside any NEO looking back toward Earth; scrub or play through today's 24-hour UTC timeline to watch each Close approach happen in order; snap and share a dated postcard PNG of their current view with true `NASA` numbers and a `drawn` credit baked in; open an interactive min/max size-comparison stage inside the NEO panel; arrive each day to a calm, deterministic sky palette and one-line factual summary driven by Today's NEOs; feel subtle hover highlights and starfield parallax under the pointer; take a guided 3-stop Highlight Tour of today's closest, largest, and fastest NEOs; and toggle a true-scale reality check between Earth and the Moon's orbit.

## User Stories

The visitor, on any device:

1. As a visitor, I want the Scene to fill the screen when the page opens, so that I see what is passing Earth today without scrolling or reading first.
2. As a visitor, I want to see Earth in the middle with the Moon's orbit drawn around it, so that I have something familiar to judge distances by.
3. As a visitor, I want each of Today's NEOs shown as its own object, so that I can count how many are passing today.
4. As a visitor, I want bigger NEOs drawn bigger than smaller ones, so that I can tell at a glance which is large.
5. As a visitor, I want faster NEOs to move faster than slower ones, so that speed is visible and not only a number.
6. As a visitor, I want NEOs that pass closer to Earth drawn nearer to it, so that I can read the order of closeness from the picture.
7. As a visitor, I want to see which NEOs pass inside the Moon's orbit and which outside, so that I can feel how close "close" is.
8. As a visitor, I want a NEO that NASA classes as Potentially hazardous to look different from the others, so that I can find them, without it looking threatening.
9. As a visitor, I want the Scene to be different tomorrow, because tomorrow's NEOs drive it, so that coming back is worth it.
10. As a visitor, I want every visitor to see the same Scene for the same set of NEOs, so that I can say "look at the one on the left" to a friend (a NEO's invented look and direction are stable, not random per page load).
11. As a visitor, I want to drag or pinch to turn the view and zoom, so that I can look around Earth and the NEOs.
12. As a visitor, I want to tap or click a NEO and see its true numbers (name, estimated diameter, speed, Miss distance, and whether NASA classes it Potentially hazardous), so that I can get the real figure for anything I am looking at.
13. As a visitor, I want those numbers given in units I can feel as well as in kilometres (Miss distance leading with lunar distances and kilometres below, plus a visual size comparison against a familiar landmark), so that "4,200,000 km" means something.
14. As a visitor, I want the app to tell me plainly which things in the Scene are drawn for effect (the shape, the glow, the direction a NEO comes from, the compressed distances), so that I never mistake the picture for a map.
15. As a visitor, I want "Potentially hazardous" explained next to every place it appears, in words that say it is NASA's classification of a NEO's orbit and size and not a danger on this day, so that I am informed and not alarmed.
16. As a visitor, I want "Miss distance", "Close approach" and "NEO" explained where they appear, so that I do not need to know astronomy.
17. As a visitor, I want links from each term and each NEO to NASA and related sources, so that I can read more if I want to.
18. As a visitor, I want a calm tone throughout, so that the app informs me and does not frighten me.
19. As a visitor, I want a day with no NEOs to show Earth and the Moon's orbit with a plain sentence saying so, so that the page is never blank or broken.
20. As a visitor, I want the page to keep working if NASA's service is down, showing the last day the app has with that day's date clearly labelled, so that I always get a Scene.
21. As a visitor, I want to be able to tell the Scene is showing an earlier day, not today, so that I am not misled about what is passing now.
22. As a visitor on a phone, I want a lighter Scene that still shows all of Today's NEOs and still opens the true numbers on a tap, so that it runs smoothly and I lose nothing I came for.
23. As a visitor who has set my device to reduce motion, I want a still Scene (nothing moving by itself), so that I am not made uncomfortable and the page does not drain my battery.
24. As a visitor using a keyboard or a screen reader, I want the NEOs and their true numbers available as a list I can reach without the 3D canvas, so that the content is not locked inside a picture.
25. As a visitor on a slow connection, I want the page to show something useful while the Scene loads, so that I do not stare at a blank screen.
26. As a visitor with no WebGL, I want the same list of NEOs with a plain sentence about why there is no picture, so that I still learn something.

The author, on GitHub:

27. As the author, I want the NASA key kept on the server, so that no visitor downloads it.
28. As the author, I want one shared NEO type, so that the shape of NASA's data is written once.
29. As the author, I want tests on the data layer and on the mapping from NEO data to Scene values, so that those can be changed with confidence and a reader can see the app is tested.
30. As the author, I want current Next, React and eslint, and no stray or unused dependencies, so that a visitor reading the code does not see a two-year-old project.
31. As the author, I want the old satellite code and its dependencies gone, so that the repo contains only the app it is.
32. As the author, I want the README to describe the app as it is, and to say in two lines that the app is built with an agent workflow and where it lives, so that a reader is not surprised by the workflow files.
33. As the author, I want the page title, description and document structure to be right, so that a shared link and the HTML are not boilerplate.
34. As the author, I want a clear note of what has to change in the hosting settings (the renamed key), so that the deploy does not break silently.

The visitor — interactive additions (1 to 8 from [amped.md](amped.md), picked 2026-12-06):

35. As a visitor, I want to ride along with any NEO and look back toward Earth, so that I can experience the Scene from the NEO's point of view and return to Earth in one tap.
36. As a visitor, I want to scrub or play through today's 24-hour UTC timeline with markers for each Close approach — starting paused at the current UTC time with a visible Play button — so that I can watch today's passes unfold in order or jump straight to one on my own terms.
37. As a visitor, I want to snap a dated postcard image of my current angle (with Today's NEOs count, true `NASA` numbers and a `drawn` note) and share or download it, so that I can send today's sky to a friend.
38. As a visitor, I want to compare a NEO's estimated diameter visually against a familiar real-world landmark and toggle between NASA's minimum and maximum estimates, so that both its scale and NASA's measurement uncertainty feel concrete.
39. As a visitor, I want each day's Scene to have a calm visual mood and a plain one-line summary driven by Today's NEOs, so that tomorrow's visit feels immediately distinct from today's.
40. As a visitor, I want moving my pointer over a NEO to softly highlight its path and whisper its name and Miss distance, with gentle starfield parallax across empty space, so that exploring the Scene feels responsive before I even click.
41. As a visitor, I want a one-tap guided Highlight Tour of today's closest, largest, and fastest NEOs, so that I can get a calm 15-second story of today's sky without hunting for the standouts.
42. As a visitor, I want a toggle to momentarily relax the Scene's compressed distances toward true Earth–Moon proportions, so that I can feel how vast space actually is and see directly why the default view is compressed.

## Implementation Decisions

Decisions are in the order of the slices. No file paths are given for the new code, because they will move; the existing code is cited by `file:line` against `1f8d287` where the spec describes today.

### Slice 1: Upgrade, test runner, dependency clean-up (first, by the user's decision)

- Upgrade to the current Next major (16.5.0 is `latest` on npm as of 2026-12-06), the React that comes with it, `@types/react`, `@types/react-dom`, and eslint with `eslint-config-next`. Source: `npm view next dist-tags` and the Next 16 upgrade guide (https://nextjs.org/docs/app/guides/upgrading/version-16), which requires Node 20.9+ and TypeScript 5.1+, makes Turbopack the default, and removes `next lint`.
- **Why the jump goes to a React 19 line and not a smaller step:** `@react-three/fiber` 9.x declares peer `react >=19 <19.4` (npm registry, `@react-three/fiber@9.8.2`), and the react-three-fiber docs say Fiber 9 pairs with React 19 and Fiber 8 with React 18 (https://r3f.docs.pmnd.rs/getting-started/installation). Next 14 cannot take React 19 in the App Router, so the upgrade must reach Next 15 or later, and Next 16 is the current line. Landing on 16 once beats 14 to 15 to 16.
- Next 16 removes `next lint` and `eslint-config-next@16` needs ESLint 9 or later and flat config (Next 16 guide, "`next lint` Command", "ESLint Flat Config"; npm peer `eslint >=9.0.0`). Today's `lint` script (`package.json:9`) and `.eslintrc.json` (`{"extends": "next/core-web-vitals"}`) are replaced by an ESLint CLI script and a flat config. The `lint` step in `.agents/workflow/config.json` (`npm run lint`) keeps working if the script name stays `lint`.
- The Next 16 `build` no longer runs linting (same guide). `./wf check` already runs lint as its own step, so nothing is lost.
- Drop `three.js` (`package.json:24`, a 2016 package unrelated to `three`) and any dependency with no import in `src/` after the clean-up. Candidates from the survey: `class-variance-authority`, `@radix-ui/react-icons`; `tailwindcss-animate` is possibly referenced from the Tailwind config (not checked). Keep `three` only if the replacement Scene uses it directly (it will; react-three-fiber lists it as a peer).
- Keep Tailwind 3 or move to 4: a spec default of keeping 3, as nothing in the vision needs 4. Revisit only if the upgrade forces it.
- Add a test runner (spec default: Vitest) with a `test` script, and add a `test` step to `.agents/workflow/config.json` `check.steps` so `./wf check` and the pre-commit hook run it. The test runner is introduced here so that slice 2 can write its first test; this slice's own new test is a small one proving the runner runs the project's TypeScript with its path alias.
- Add an `engines` field matching Next's Node floor (20.9, Next 16 guide), and rename the package from `app`.
- The existing app must still build and render after this slice, with the satellite globe still in place: this is an upgrade and not a redesign. `react-globe.gl` has peer `react: "*"` (installed `package.json`), so it does not block React 19; whether it runs on React 19 is unverified (see Assumptions).

### Slice 2: Server-side NASA fetch, one shared NEO type, key out of the browser

- A server-side module owns the call to NASA's NeoWs feed and returns a **day**: the date it is for, the NEOs on it (normalised, see below) and where it came from (`live`, or the fallbacks of slice 3). The page and the Scene receive plain data; no component calls NASA.
- **NASA key (decided, 2026-12-06):** The variable moves from `NEXT_PUBLIC_NASA_API_KEY` to the server-only `NASA_API_KEY`. Nothing may read the key in a client component. The user confirmed the key committed at `e5fbd1b` has been rotated and is no longer in use, so no rotation step is needed. This ticket renames `.env.local`'s expected name in `.agents/workflow/config.json` (`preflight.env.required`) and in the README, and updates `merge-danger.md`'s paragraph naming `Dash.tsx` in the same change. Wherever the app is deployed, `NASA_API_KEY` is set on the host before the first deploy that includes slice 2; a deploy and a key move are the user's to do (`docs/agents/merge-danger.md`, "One-way doors here").
- **"Today" is the current UTC calendar date** (`GLOSSARY.md`, "Today's NEOs"). The module asks NASA for that date explicitly (a start and end date equal to it), not for a "today" the server computes in some other zone (the feed's own meaning of "today" is unverified; see Assumptions). It does not depend on the visitor's clock.
- **Normalised NEO**, the one shared type, holds only what the product uses and no more: id, name, NASA's JPL page URL, the Potentially hazardous flag, estimated diameter minimum and maximum in metres, relative speed in kilometres per second (derived from NASA's kilometres per hour or per second field), Miss distance in kilometres and in lunar distances, and the Close approach date (and exact UTC time from `epoch_date_close_approach` / `close_approach_date_full`, nullable if absent). Everything is a number, not a string, parsed once at the edge. A NEO with no usable Close approach for the day is dropped, and the module records how many it dropped. Today's code reads only the first element of `close_approach_data` (`NeoList.tsx:43-44`, `Summary.tsx:30-34`) and shows "NaN" when it is missing, since `parseFloat(undefined).toLocaleString()` is "NaN" and the `|| 'N/A'` never fires; the normaliser removes that class of bug by choosing the approach for the requested date and validating each number.
- Drop `detailed=true` unless a field the product needs requires it (spec default: not needed; it adds NASA's orbital data that nothing reads, `Dash.tsx:44`).
- The raw response is validated at the edge (spec default: a schema validator or hand-written guards; a library is allowed). A malformed response is an error, handled by slice 3, not a crash.
- The server module takes its dependencies (the HTTP fetch, the clock, the key) as arguments so tests can supply them.
- Rate limits: NASA's key is free and rate-limited; the visitor load must not translate one-to-one into NASA calls. The server caches a successful day for a stretch of time (see slice 3 and Assumptions).

### Slice 3: Last good day, labelled

- Principle 7: the Scene always loads. The module's result carries a `source`: `live` (fetched for today's UTC date), or `last-good` (an earlier day the server holds, with that day's date), and, if even that is missing, `snapshot` (one real day committed in the repo as the floor).
- On a failed or malformed fetch, or a fetch timeout (spec default: a few seconds), the module returns the best stored day instead of throwing. The page shows a visible label on the overlay: "Showing <date>: NASA's feed is not available right now" (wording is the builder's, in the calm tone). The date is the stored day's, never today's.
- **Storage (decided by the user, 2026-12-06):** two layers. The server serves the last day it fetched successfully, and one real day committed in the repo is the floor under it; the visible label always says which day is shown. What is verified: Next's data cache keeps the last successfully generated data when background revalidation throws (https://nextjs.org/docs/app/guides/incremental-static-regeneration, "Handling uncaught exceptions"), but the default cache is per-instance and held on that instance's file system (same page, "Caveats"), so a fresh deployment or a new instance starts empty and relies on the committed snapshot floor until its first successful fetch.
- A day that came back with zero NEOs is a valid `live` day and is not replaced by the fallback. Only a failure triggers it.
- The label must reach the accessible list as well (story 24), not only the canvas overlay.
- The 24-hour scrubber (slice 5) opens paused at 12:00 UTC of the stored day when the day is `last-good` or `snapshot` (user, 2026-12-06).

### Slice 4: The Scene in react-three-fiber

- Library (user, 2026-12-06): `@react-three/fiber` 9.x with `three`. `react-globe.gl` leaves. `@react-three/drei` is allowed for camera controls and similar helpers (spec default). Fiber 9 lists `three >=0.156` as a peer; the repo has `three@0.167.1` installed and 0.187.0 is `latest` on npm (2026-12-06). The `@types/three` version moves with `three`. Next needs `three` in `transpilePackages` per the Fiber installation page (https://r3f.docs.pmnd.rs/getting-started/installation, "Next.js 13.1 and later"); whether that is still needed on Next 16 is unverified (see Assumptions), and the builder checks it.
- The Scene is a client component loaded without server rendering (as today, `OrbitalVisualization.tsx:9`), receiving the day as props. It has a still, readable poster or text fallback while loading (story 25).
- **Scene content**:
  - Earth at the centre, textured. Its texture is a local file in the repo, not unpkg (today `OrbitalVisualization.tsx:110-111`), so the Scene does not depend on a third party (principle 7). The texture's licence/provenance is recorded in the README (spec default: NASA's Blue Marble, public domain, to be confirmed by the builder).
  - The Moon's orbit as a ring at a fixed radius in Scene units. The Moon itself may be drawn on it. It is the yardstick: "1 lunar distance" is that ring's radius. (Real Earth-Moon mean distance is about 384,400 km; NASA's data also gives Miss distance in lunar distances, so no number needs converting from kilometres in the Scene. Spec default; the field is assumed present, see Assumptions.)
  - One object per NEO in Today's NEOs, and nothing else standing for data. No satellites.
- **The mapping from data to Scene values is a pure module** (the second test seam). Given the normalised NEOs it returns, per NEO: a rendered size, a speed, a distance from Earth in Scene units, and display flags. Rules (spec defaults, all monotonic so the data decides and the art only dresses it, principle 2):
  - Count: one object per NEO.
  - Size: monotonic in the NEO's estimated diameter (midpoint of min and max), compressed into a visible range. Relative sizes are kept: a NEO with twice the diameter is never drawn smaller. A true scale is not possible (a 20 m NEO beside Earth is far below a pixel), and the Scene says so.
  - Speed: monotonic in relative speed; the faster the NEO, the faster the animated motion. Reduced-motion removes the motion (slice 6) but not the ordering information, which stays in the panel.
  - Distance: monotonic in Miss distance, so the order of distance is the data's; distance is compressed so the Moon's orbit ring sits at a fixed radius and a NEO at 1 lunar distance sits on it, one inside sits inside it, and the farthest one still fits the default view (a piecewise or logarithmic curve; the curve is the builder's choice, tested for monotonicity and the ring crossing).
  - Potentially hazardous: a boolean passed straight through, never derived.
  - Ties and equal values are handled deterministically (stable order by id).
- **Invented, and deterministic** (principle 2): shape, surface, glow, trail, and the direction each NEO approaches from are invented, derived from a stable hash of the NEO's id so every visitor sees the same picture of the same NEO and a reload does not re-roll it. (Horizons would supply real directions; the user chose "stay invented for now", 2026-12-06. That is vision open question 2, answered for now only. `docs/VISION.md` was not edited on that date; see Further Notes.)
- **Potentially hazardous look (decided by the user, 2026-12-06; principle 4):** a thin warm-gold halo ring and a slightly different shape, so it does not rely on colour alone. No red, no pulsing, no warning symbol, and no word such as "danger" or "threat" anywhere. Tapping it explains the term in place: it is NASA's classification, based on size and how close the orbit comes to Earth's, and it says nothing about an impact. The same calm treatment is used in the overlay and the list.
- **Interaction**: orbit/zoom camera with limits that keep Earth and the Moon's orbit in view (inference from the Fiber/drei controls; the builder checks the actual limits); each NEO is a pick target; a NEO is also reachable by keyboard through the accessible list (story 24). Selecting a NEO focuses the camera gently (not required) and opens the panel of slice 5.
- **Ride-along camera** (story 35, [amped.md](amped.md) #1): tapping "Ride along" in a NEO's panel (or double-tapping / double-clicking the NEO) glides the camera to match the NEO's motion and turns back toward Earth and the Moon's orbit. Pressing `Esc`, dragging freely, or tapping "Back to Earth" glides smoothly home.
- **24-hour Close approach time scrubber math** (story 36, [amped.md](amped.md) #2): the pure scene-values module maps any UTC minute of the day (00:00–23:59) to each NEO's deterministic position along its invented path arc, reaching its compressed Miss distance at its exact UTC Close approach timestamp (falling back to 12:00 UTC if NASA omits the time of day, marked accordingly).
- **Daily sky signature & calm palette** (story 39, [amped.md](amped.md) #5): the pure scene-values module derives a deterministic sky tint and Earth atmospheric rim colour from Today's NEOs (count, minimum Miss distance, maximum speed), restricted strictly to calm astronomical tones (indigo, slate, teal, soft twilight violet — never red or alarmist, principle 4) and staying out of gold so the warm-gold Potentially hazardous halo always reads clearly (the spec's own rule, following from the user's decided gold halo; not a separate user decision).
- **On-demand frame capture** (story 37, [amped.md](amped.md) #3): the Scene exposes a single-frame capture callback that calls `canvas.toBlob()` synchronously inside a render tick, avoiding `preserveDrawingBuffer: true` and its GPU overhead (MDN / WebGL drawing-buffer behaviour).
- **Pointer hover whisper & subtle parallax** (story 40, [amped.md](amped.md) #6): `@react-three/fiber` pointer events (`onPointerOver` / `onPointerOut`) softly brighten the hovered NEO's path arc and trigger the floating whisper pill of slice 5; moving the pointer across empty space applies a small damped parallax offset to the distant starfield.
- **Guided 3-stop Highlight Tour** (story 41, [amped.md](amped.md) #7): a pure highlight selector in the scene-values module deterministically picks up to three stops from Today's NEOs — closest (lowest Miss distance), largest (highest midpoint estimated diameter), and fastest (highest relative speed), breaking ties by `id` and deduplicating when one NEO holds more than one title. The Scene reuses the camera-glide helper from Ride-along (#1) to visit each stop and return to the Earth–Moon overview.
- **True-scale reality check layout** (story 42, [amped.md](amped.md) #8): a second pure layout curve in the scene-values module relaxes compressed distances to true proportional scale between Earth and the Moon's orbit (Earth's real diameter ~12,742 km vs Moon's mean distance ~384,400 km, a ~1:30.2 ratio) and places each NEO at its true proportional lunar distance, with crisp locator pips so NEOs remain visible; toggling interpolates smoothly between compressed and true-proportion layouts.
- Remove, in this slice, what the Scene replaces: `OrbitalVisualization`, `react-globe.gl`, `satellite.js`, the `three` import there, and the unpkg fetches. They go in the same ticket that adds the Scene, so the repo never carries both (see "Order and dependencies").
- **Not tested by automation** (user, 2026-12-06): the 3D rendering. The builder verifies the Scene in a browser (the runtime check) and reports what they saw.

### Slice 5: Full-screen layout, overlays, tap for true numbers, terms and links

- The Scene takes the full viewport (principle 1). The page's other content is overlays on it: a short title with the day's date (and the `last-good` label when relevant), a legend, and the NEO panel. The old summary card and list cards are removed; their content survives in the overlay/panel and in the accessible list.
- **NEO panel** (opens on tap or click; on a phone as a bottom sheet, on desktop as a side panel; spec default): name; estimated diameter (a range, labelled an estimate); speed; Miss distance leading with lunar distances (NASA's own figure, tagged `NASA`) with kilometres on the line below (decided by the user, 2026-12-06); Close approach date; and the Potentially hazardous classification stated with its in-place explanation (NASA's classification based on size and how close the orbit comes to Earth's, saying nothing about an impact).
- **Marking real vs invented values (decided by the user, 2026-12-06; principle 3):** an always-visible legend line states in plain words what is drawn ("Sizes and speeds are relative; distances compressed; shapes and directions invented"), with the Moon's ring labelled "Moon's orbit, to scale of nothing else". In the panel — and across every overlay, pill, caption, and postcard below — every value is tagged `NASA` or `drawn` consistently.
- **Terms explained where they appear** (principle 6): Potentially hazardous, Miss distance, Close approach, NEO, lunar distance. Each is a short plain-language line (an inline expandable note or a tooltip that also works on touch and with a keyboard), written once in one place so the wording is the same everywhere. The explanation of Potentially hazardous says it is NASA's classification of a NEO whose orbit comes close to Earth's and which is above a size threshold, that it describes the orbit over the long term, and that it is not a danger on the day shown (`GLOSSARY.md`). NASA's own definition, as read on 2026-12-06 (https://cneos.jpl.nasa.gov/about/neo_groups.html): an Earth MOID of 0.05 au or less and an absolute magnitude (H) of 22.0 or less; that page states no impact risk.
- **Links out** (principle 6, and "Not doing: an educational library of its own"): each NEO's NASA JPL page (`nasa_jpl_url`, already in the data, `Dash.tsx:9`), and for each term one link to a NASA or JPL page that explains it. The builder verifies each URL resolves before it is committed and lists them in the ticket; the one verified here is the CNEOS NEO groups page above. The app does not write explanatory articles; it links.
- **The accessible list**: a visually-hidden-by-default or collapsible, keyboard-reachable list of Today's NEOs with the same numbers, the Potentially hazardous classification with its explanation, and the `last-good` label (story 24, 26). It doubles as the no-WebGL fallback. This is an accessibility structure and not the old card list: it adds no second visual design to maintain.
- Replace the page that imports the root layout and wraps itself in it (`page.tsx:2,8`): the page renders inside the root layout the framework supplies, so `<html>` appears once (slice 7 lists the same defect; it is fixed here because the page is rewritten here).
- Colour and contrast: text on the Scene meets WCAG AA contrast (assumption that AA is the bar; not stated by the user), and nothing relies on colour alone to say which NEOs are Potentially hazardous (the shape/ring difference carries it too).
- **Ride-along trigger & HUD pill** (story 35): the NEO panel includes a "Ride along" button; while riding along, a compact HUD pill shows the NEO's Miss distance and speed tagged `NASA`, alongside "View, shape, spin and path: `drawn`" and a "Back to Earth" button.
- **24-hour UTC scrub bar** (story 36; start state decided by the user, 2026-12-06): a slim translucent timeline along the bottom of the Scene with a visible Play/Pause button, tick marks for each Close approach, and the label "UTC · Close approach times: `NASA` · paths: `drawn`". It starts paused at the current UTC time while the Scene stays gently alive (NEOs drifting, Earth turning); nothing auto-advances the timeline, with or without reduced motion. **On a last-good or snapshot day** (slice 3) it starts paused at 12:00 UTC of the stored day instead (decided by the user, 2026-12-06, "yes to all that"); the day label already says which day is shown. On phones it sits above the safe area and collapses while the NEO bottom sheet is open.
- **Shareable postcard ("Snap today's sky")** (story 37): a camera button in the corner composites the captured Scene frame onto an offscreen 2D `<canvas>` with the date (or last-good date), Today's NEOs count, the closest or selected NEO's true numbers, and the footer "Numbers: `NASA` · Positions & shapes: `drawn`". When `navigator.canShare({ files })` returns true (HTTPS + user activation, MDN), it invokes `navigator.share()`; otherwise it downloads the PNG and offers a copy-link action.
- **Interactive size comparison stage** (story 38): inside the NEO panel, tapping "Compare size" opens a lightweight 2D SVG scale stage (no second WebGL context) placing the NEO's deterministic outline (tagged `drawn`) beside a real-world landmark chosen for its size bracket (city bus ~12 m, blue whale ~30 m, football pitch ~105 m, Eiffel Tower ~330 m, Mount Everest ~8,849 m), with a toggle between minimum and maximum diameter estimates (tagged `NASA`).- **Daily factual caption** (story 39): the header pairs the day's date with a plain one-line summary computed from Today's NEOs (for example, count and closest Miss distance in lunar distances, tagged `NASA`).
- **Pointer hover whisper pill** (story 40): hovering a NEO on desktop shows a minimal floating pill with its name and Miss distance in lunar distances (tagged `NASA`).
- **Highlight Tour controls ("Tour today")** (story 41): a single "Tour today" pill starts the 3-stop tour with Next and Stop controls and a calm one-sentence factual caption per stop (closest, largest, fastest — never "most dangerous", numbers tagged `NASA`).
- **True-scale legend toggle ("See true scale")** (story 42): a toggle in the legend switches between the default compressed Scene and true Earth–Moon proportions, labelling Miss distance ratios `NASA` and the locator pips and approach directions `drawn`.

### Slice 6: Phone scene and reduced-motion scene

- **Reduced motion** (principle 7): when the visitor's `prefers-reduced-motion: reduce` is set, nothing moves on its own: no NEO motion, no auto-rotation, no pulsing. The user can still drag to look around (spec default). The Scene renders on demand rather than every frame, which the Fiber docs describe as `frameloop="demand"` with `invalidate()` for manual frames (https://r3f.docs.pmnd.rs/advanced/scaling-performance, "On-demand rendering"). The media query is read in the browser and re-read when it changes.
- **Phone scene (decided by the user, 2026-12-06; principle 7):** detected by viewport width and/or coarse pointer. **Kept:** every NEO (with its size, speed and order of distance), the tap for true numbers, the Moon's orbit, the legend, and all eight additions in their phone form. **Dropped:** glow, most of the starfield, trails, and fine geometry on the NEOs. **Sharpness:** pixel ratio (`dpr`) capped at 1.5. The Fiber docs describe `dpr` as a way to trade resolution for frame rate and instancing for draw calls ("Performance monitoring", "Instancing" in the same page); the number of NEOs on a day is small (tens, not thousands; inference, from the feed size, unverified), so instancing is not expected to be needed.
- Reduced motion and the phone tier combine: a phone with reduced motion gets the still, light Scene.
- **Amped additions on phones and under reduced motion**:
  - *Ride-along*: on phones, launched from the bottom sheet with a top "Back to Earth" pill; under reduced motion, cuts straight to the NEO's still vantage point with no camera glide and no NEO spin.
  - *24-hour scrubber*: starts paused at the current UTC time everywhere (nothing auto-advances, with or without reduced motion); on phones, compact Play/Pause + Next-approach bar collapsing while the bottom sheet is open; under reduced motion, Earth and NEOs are still as well, and scrubbing or tapping a tick snaps directly to still frames.
  - *Shareable postcard*: uses native `navigator.share({ files })` on phones where supported (PNG download fallback); captures the still Scene identically under reduced motion.
  - *Size comparison stage*: crisp 2D SVG everywhere (zero WebGL overhead on phones); under reduced motion, min/max toggles snap immediately with no transition.
  - *Daily sky signature*: static colour uniforms and one-line caption — zero extra cost on phones and identical under reduced motion.
  - *Pointer hover whisper & parallax*: phones have no hover, so tapping a NEO highlights its arc and opens the bottom sheet, while dragging gives the same subtle starfield depth; under reduced motion, parallax and fade transitions are disabled while hover/focus still shows the static name + Miss distance pill.
  - *Highlight Tour ("Tour today")*: on phones, compact Next/Stop controls sit above the bottom sheet; under reduced motion, never auto-advances and never glides — each tap on Next cuts directly to a still view of the next highlight.
  - *True-scale toggle*: identical on phones with zero extra GPU cost; under reduced motion, switches instantaneously between compressed and true-proportion layouts without animation.

### Slice 7: Clean-up

- Page metadata: the title and description are the app's (currently "Create Next App", `layout.tsx:7-10`); add an Open Graph description if cheap.
- Remove stale files: `public/next.svg`, `public/vercel.svg` (create-next-app leftovers; unused by `src/` as far as the survey found), the empty `<footer/>` (`page.tsx:12`), the unused shadcn `ScrollArea` and `ui/` folder if nothing imports them after slice 5 (`src/components/ui/scroll-area.tsx`), `components.json` if shadcn is no longer used, and unused CSS variables and classes (`neo-list-container`, `summary-container` are not defined anywhere, survey).
- README rewrite: what the app is (from `docs/VISION.md`), how to run it (with the renamed key), what the Scene shows and what it invents, the tests, and the data source with its rate-limit note. Plus the two lines the user asked for: that the app is built with an agent workflow and where it lives (`AGENTS.md` and `docs/agents/`; the user keeps the workflow files in the repo, 2026-12-06). Drop the "Contributing", "Learn More" and "Deploying Your Project" boilerplate unless the user wants it, and remove the claim that the globe is a placeholder. The README still states the undecided Horizons and other-dates items, rewritten as "not in this version".
- A dependency check at the end: no unused dependency in `package.json`, no `any` or `@ts-ignore` (none today, survey), `npm audit` reviewed, not auto-fixed.
- Look at the two README screenshots: they show the old UI (`README.md:10,18`), so they are replaced with screenshots of the new Scene.
- History: the `.env` committed at `e5fbd1b` stays in history unless the user decides to rewrite it, which is a one-way door (`docs/agents/merge-danger.md`, "History on `master`"). The spec does not rewrite history; the user confirmed on 2026-12-06 that the key committed there has already been rotated and is no longer in use.

### Modules and seams (summary)

- **Server NEO-day module**: `(date, key, fetch, clock, store) -> day`. Owns NASA's shape, normalising, validation and the fallback order. Replaces the three NEO interfaces and the client fetch.
- **Scene-values module** (pure): normalised NEOs in, per-NEO Scene values out. No `three` import.
- **Scene** (react-three-fiber): draws Scene values; not tested by automation.
- **Overlay and panel** (React): reads the day and the selected NEO; holds the term explanations; not tested beyond what slice 5's tickets decide.
- **Terms and links content**: one place for the wording and URLs.

### Domain terms

Use `GLOSSARY.md`'s terms in code, copy and tests: NEO, Today's NEOs, Scene, Close approach, Miss distance, Potentially hazardous. Avoid the words its "Avoid" lines list: meteor, space rock, daily feed, globe, orbital visualization, dashboard, flyby (as a data term), near miss, "distance from Earth", "dangerous", "threat", and "hazardous" on its own. Terms the glossary lacks and this spec introduces (for `domain-modeling`, not added here): **lunar distance** (the Moon's mean distance from Earth, the Scene's yardstick), **day** (the set of NEOs and its date as the app holds it), **last good day**.

## Order and dependencies

The coordinator's sketched order stands, with three changes and the reasons.

1. **Upgrade and test runner** (slice 1). Blocks everything: Fiber 9 needs React 19. The test runner moves into this slice so slice 2's first test can be written test-first.
2. **Server fetch, shared type, key** (slice 2). Depends on 1 (test runner, Next 16 route and server APIs). It can ship with the old UI still reading the data (a thin change to the existing `Summary` and `NeoList`), so the key leaves the browser early.
3. **Last good day** (slice 3). Depends on 2. Storage is decided (server last-fetched day + committed repo snapshot floor, 2026-12-06).
4. **Scene-values module** (the pure part of slice 4). Depends on 2 only (the normalised NEO). **Change:** it can be built and tested in parallel with 3, and before any 3D exists, because it is the part principle 2 depends on. Addition 2 (24-hour Close approach scrubber) depends on the Close approach time fields (`epoch_date_close_approach` / `close_approach_date_full`) being confirmed against a real NeoWs response in slice 2, with the labelled 12:00 UTC fallback if a NEO omits time of day.
5. **Scene** (the rendering part of slice 4). Depends on 1 (React 19, Fiber) and 4's pure module. Removes the satellite code in the same ticket. **Change:** satellite and `react-globe.gl` removal moves from slice 7 to here, so the repo never holds two 3D stacks. Within the interactive Scene additions, addition 7 ("Tour today") reuses the camera-glide helper from addition 1 (Ride-along) and so comes after it.
6. **Full-screen layout, overlays, panel, terms, links, accessible list** (slice 5). Depends on slices 3 and 4 (the last good day, and the Scene with its pure module). All product choices (`NASA` / `drawn` marking, lunar-distance lead for Miss distance, warm-gold Potentially hazardous look, paused scrubber start) are decided (2026-12-06).
7. **Phone scene and reduced-motion scene** (slice 6). Depends on 5. The phone Scene's kept/dropped list and 1.5 `dpr` cap are decided (2026-12-06).
8. **Clean-up and README** (slice 7). Last; depends on 6. **Change:** the nested layout fix moves into slice 5 because that slice rewrites the page; slice 7 keeps the metadata, stale files and README.

All spec open questions are answered as of 2026-12-06; nothing in slices 1 to 7 waits on a user decision to begin breaking into tickets.

## Principles map

| Principle | Where the spec meets it |
|---|---|
| 1. The scene is the page | Slice 5 (full-screen Scene, everything else an overlay); slice 4 (ride-along, pointer hover whisper); stories 1, 25, 35, 40 |
| 2. Data drives the scene; art dresses it | Slice 4 (pure scene-values module, deterministic invention, 24-hour scrubber math, daily sky signature, highlight selector); slice 2 (the data); stories 3-7, 10, 14, 36, 39, 41 |
| 3. A true number is always one tap away, and an invented one never poses as real | Slice 5 (always-visible legend + `NASA`/`drawn` tags across panel, HUD, scrubber, postcard, hover pill, tour, and true-scale toggle); slice 4 (true-scale toggle proves compression); stories 12-14, 37, 38, 42 |
| 4. Inform, don't alarm | Slice 4 (thin warm-gold halo + distinct shape, no red/pulsing/warning symbol; calm non-gold sky palette; factual tour superlatives only); slice 5 (in-place explanation wherever the term appears, no red/green, no "Not Hazardous"); stories 8, 15, 18, 39, 41 |
| 5. Spectacle beats information density; never beats a true number or the calm tone | Slice 4 and 6 (ride-along, 24-hour scrubber, hover parallax, highlight tour, desktop effects, never at the cost of `NASA` numbers or calm tone); slice 5 (list demoted to an accessible structure, not a visual layer); stories 35-37, 40, 41 |
| 6. Learning happens in the scene | Slice 5 (terms explained where they appear; Miss distance leads with lunar distances; links out to NASA and the JPL page; interactive size-comparison stage); slice 4 (true-scale reality check); stories 13, 15-17, 38, 42 |
| 7. The scene always loads | Slice 3 (server last-fetched day + committed snapshot floor, labelled); slice 4 (no third-party runtime assets); slice 6 (phone scene keeping every NEO + all 8 additions, dropping glow/starfield/trails/fine geometry, `dpr` <= 1.5; still Scene under reduced motion; paused scrubber start); slice 5 (accessible fallback list); stories 20-23, 26 |

## Testing Decisions

- **What a good test is here:** it states external behaviour of a module through its public inputs and outputs, and it would still pass after a refactor that changes nothing a visitor or the next module can see. It does not assert how many times something was called, or private helper names, or that a library function was used.
- **Seam 1, the server NEO-day module** (user: data layer tested, 2026-12-06). It is called with a fake HTTP fetch, a fixed clock and an in-memory store. Cases: a good response gives the normalised NEOs for the clock's UTC date; numbers are parsed to numbers; `epoch_date_close_approach` / `close_approach_date_full` parses to a UTC timestamp when present and `null` when absent; a NEO with no usable Close approach for the day is dropped and counted; a day with zero NEOs is `live`; an HTTP error, a thrown fetch, a malformed body and a timeout each return the stored day with `source` and date set to that day's and never today's; with no stored day and no snapshot the module returns a clear failure value (not an exception) that the page can render; the key is passed to NASA and appears in no returned value; the date asked for is the clock's UTC date even when local midnight differs from UTC midnight.
- **Seam 2, the scene-values module** (user: the mapping tested, 2026-12-06). Pure. Properties: one output per input NEO; the output order of distance equals the input order of Miss distance; a larger estimated diameter never yields a smaller rendered size; a faster NEO never yields a slower speed; a NEO at exactly 1 lunar distance maps onto the Moon's ring radius, one inside maps inside, one outside maps outside; the Potentially hazardous flag is copied; equal inputs give equal outputs and a given NEO id gives the same invented values every call; an empty list gives an empty list; extreme values (a tiny NEO and a huge one, a Miss distance of zero or very large) stay finite and in the visible range; the 24-hour time-offset function places each NEO at its compressed Miss distance at its UTC Close approach timestamp (and at 12:00 UTC when time is null); the daily sky signature is deterministic, always returns a calm palette entry, and stays out of gold so the warm-gold Potentially hazardous halo always reads; the size-comparison bracket selector maps any positive diameter to a valid landmark and finite scale ratio; the 3-stop highlight selector deterministically picks the closest, largest, and fastest NEOs (breaking ties by `id`, deduplicating when one NEO holds more than one title, and returning an empty list for zero NEOs); the true-scale layout curve preserves Earth's proportional ratio to the Moon's orbit (~1:30.2), maps a NEO at `x` lunar distances to `x` times the Moon's ring radius, and keeps extreme values finite.
- **Not tested** (user, 2026-12-06): 3D rendering, camera behaviour and visual look. Those are checked by a person or the runtime check role in a browser and reported with a screenshot, as `docs/agents/merge-danger.md` ("Evidence here") asks.
- **Terms and links content** (slice 5): one small test that every term shown has a non-empty explanation and every link is an `https` URL, so a term cannot ship without its text. The URLs are verified by a person at write time, not by a network test (a network test would make CI depend on NASA).
- **Fixtures**: a trimmed real NeoWs response, committed. NASA's response `links` (self, next, prev) may contain the request URL including `api_key` (assumption, from memory of the API's output; unverified), so the fixture must have `links` removed or checked for the key before commit. A repo-wide check that no committed file contains the key's value is worth adding (a test or a pre-commit step; builder's choice).
- **Prior art:** none in the app (no tests, survey). The workflow's own tests under `.agents/workflow/tests/` use a jest-style runner (`tests/_jest.mjs`) over pure decision modules (for example `land-decision.ts`), which is the same shape as seams 1 and 2 (decision logic separate from I/O); they cover the tooling and not the app.
- Every ticket that changes code names its new test, and the Coordinator checks it fails on `master` and passes on the branch (`docs/agents/workflow.md`, "Decided", 2026-12-06). The upgrade ticket's test is the runner smoke test; a ticket that removes code names the check that proves nothing imports it (typecheck and build).
- `./wf check` runs typecheck, lint, build (`.agents/workflow/config.json`); slice 1 adds the test step.

## Out of Scope

From the vision's "Not doing" (`docs/VISION.md`):

- Accounts, saved objects and alerts.
- An educational library of its own (the app links out).
- Observing data for astronomers.
- Impact risk or prediction of any kind (including a "risk" score, a countdown to impact, a ranking by danger, or wording that implies it).
- Satellites and other non-NEO objects (the Moon is drawn only as the yardstick and is not data).

From the user's decisions (`docs/agents/wiki/scene-rebuild-decisions.md`, 2026-12-06), for the first version:

- Browsing other dates: today only (the last good day is a fallback, not a browsing feature).
- Horizons: approach directions stay invented.
- Automated tests of the 3D rendering.
- Removing or hiding the agent workflow files from the repo.

Also not in this spec: a deploy (a one-way door; `docs/agents/merge-danger.md`), a rewrite of git history, internationalisation, analytics, a backend database, server-side rendering of the 3D Scene, and changes to `docs/VISION.md`, the Assignment or `.claude/settings.json`.

## Assumptions not verified

Each is marked in place above. None has been checked against the vendor's own docs unless a source is given.

1. **NASA's rate limits and what "today" means in the feed.** The NASA API site (https://api.nasa.gov/) did not load its rate-limit text for the fetch tool on 2026-12-06. From memory, a registered key allows on the order of 1,000 requests per hour and the shared `DEMO_KEY` far fewer; treat the numbers as unverified. The spec therefore does not rely on any figure: it requires caching on the server so visitor load does not become NASA load, and it requests an explicit UTC date and does not use `/feed/today`.
2. **The NeoWs fields.** The spec assumes each NEO has `close_approach_data[]` entries with `close_approach_date`, `relative_velocity` (`kilometers_per_second` and `kilometers_per_hour`) and `miss_distance` (`kilometers` and `lunar`). Today's code types only `kilometers_per_hour` and `miss_distance.kilometers` (`Dash.tsx:12-19`); the others are from memory of the API. The builder confirms against a real response and records the exact shape in the fixture. If `lunar` is absent, lunar distance is derived from kilometres using the Moon's mean distance (about 384,400 km), and that constant is written down once.
3. **One entry per requested date in `close_approach_data`.** The spec assumes that for a one-day request each NEO's entry for that day is the one that matches the date; the normaliser selects by date and does not trust index `[0]` (as `NeoList.tsx:43` does).
4. **The `links` field may contain the API key** (see Testing Decisions): from memory; unverified.
5. **`react-globe.gl` on React 19 (slice 1).** Its peer is `react: "*"` (read from installed `package.json`); that it still runs on React 19 for the interim, between slices 1 and 4, is not verified. If it does not, slice 1 and slice 4 merge in the order, or the interim UI shows the list only.
6. **Whether `three` needs `transpilePackages` under Next 16 with Turbopack.** The Fiber installation page says to add it for Next 13.1 and later (https://r3f.docs.pmnd.rs/getting-started/installation); whether that is still needed is not verified. Next 16's guide does not mention it. The builder checks by building without it.
7. **The pairing: `@react-three/fiber@9.8.2` and `@react-three/drei@10.7.9`** are the npm `latest` tags on 2026-12-06 (`npm view`). Fiber's peer range is `react >=19 <19.4`; drei 10's peers are `react ^19`, `three >=0.159`, `@react-three/fiber ^9.0.0`. These are read from the registry. That `next@16.5.0` installs against React inside that range (Next's peer is `react ^18.2.0 || ... || ^19.0.0`, from `npm view next@latest peerDependencies`) is read from the registry; actual install was not run (the spec was written read-only for app files).
8. **Next's data cache as the last-good-day store.** The ISR guide (cited in slice 3) is for page-level and fetch-level revalidation with the default file-system cache; whether it behaves the same under Next 16's cache model for a route handler or a server function (as against Cache Components, `cacheComponents`, which the upgrade guide says not to enable merely to finish the upgrade) is not verified. This is why slice 3 pairs a server-side last-fetched day with a committed snapshot floor (decided 2026-12-06).
9. **Day size.** The spec assumes Today's NEOs number in the tens, not thousands, so instancing and per-NEO draw calls are fine. Unverified; the feed can vary by day and the builder checks the largest day in the fixture.
10. **WCAG AA as the accessibility bar.** Not stated by the user. The spec adopts it as a default.
11. **The visitor-facing wording and URLs for the term explanations** are the builder's; only one URL is verified here (CNEOS NEO groups, read 2026-12-06).
12. **Close approach timestamps and Web Share file support (amped additions).** NeoWs API documentation lists `epoch_date_close_approach` and `close_approach_date_full` on `close_approach_data[]`, to be confirmed against the real response fixture in Slice 2 (with a labelled 12:00 UTC fallback if a NEO omits time of day). `navigator.canShare({ files })` is documented on MDN and supported on mobile Safari/Chrome over HTTPS, with PNG download as the universal fallback everywhere else.

## Open questions

None — all open questions were answered by the user on 2026-12-06 and moved into the Implementation Decisions above.

## Further Notes

- **The vision's open questions were answered "for now" only.** The user answered other dates ("yes today only for now") and Horizons ("yes stay invented for now") on 2026-12-06, and, with the user's yes the same day, `docs/VISION.md`'s "Open questions" now words both as not-now decisions to revisit after the first version. This spec treats them as decided for the first version.
- **INBOX:** the open entry (2026-12-06: the 3D view plots LEO satellites from a demo dataset, not NEOs) is covered by slices 4 and 7. The user agreed on 2026-12-06 that it becomes a ticket; it is now under "Triaged" in `docs/plans/findings/INBOX.md`, naming tickets 07 (replaces the satellite globe with the Scene) and 10 (the Scene becomes the page).
- **Workflow files touched by tickets:** `.agents/workflow/config.json` (the `test` step in slice 1; `preflight.env.required` in slice 2) and `docs/agents/merge-danger.md` and `docs/agents/environments.md` where they name `NEXT_PUBLIC_NASA_API_KEY` or `Dash.tsx` (slice 2). Tickets that change them name them in "Removes" and "What to build".
- **Node:** this machine runs Node 26.13.1; Next 16 needs 20.9 or newer (Next 16 guide). The `engines` field in slice 1 says 20.9.
- **Where tickets are built:** all are `local` by default: the upgrade, the Scene and the layout need a browser and a person's eye (runtime check), and slice 2 and 3's key and host changes wait on the user. Slices 2, 3 and the pure part of 4 could run as `routine` once the test runner exists.
- **Related:** `docs/VISION.md`, `GLOSSARY.md`, `docs/plans/findings/INBOX.md`, `docs/agents/wiki/project-background.md`, `docs/agents/wiki/scene-rebuild-decisions.md`.
