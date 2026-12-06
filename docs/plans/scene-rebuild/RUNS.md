# Runs: scene-rebuild

One dated `## ` entry per run that builds or waits, newest last, each with a `Models:` line ([models.md](../../agents/models.md)).

## 2026-12-06: ticket 01, landed

Ticket 01 (upgrade to Next 16, React 19, ESLint 9, with a test runner) landed on `master` at `db29fcb` (the builder's `12de9d4`, rebased by `./wf land`) and was pushed. Local chief-of-staff session.

Models: coordinator claude-fable-5-2, builder gemini-4-neon-medium (agy, Herdr pane `sr01`), standards review claude sonnet, spec review claude sonnet (Herdr panes, `./wf dispatch --model sonnet`). The builder also ran both reviews itself first, headless (`claude -p --model sonnet`), against its card; the pane reviews were run from scratch afterwards.

**Summary.** `next@^16.5.0`, `react`/`react-dom@~19.3.1` (held under 19.4 for `@react-three/fiber` 9), `eslint@^9.39.5` with a flat `eslint.config.mjs`, `vitest@^5.1.2`; `lint` is `eslint .`, `test` is `vitest run`, and `test` is a pre-commit step in `check.steps`. Removed: the `next lint` script and `.eslintrc.json`. Decided without the user (in the ticket's Comments, confirmed by the chief of staff): `agentRules: false` and `experimental.agentUpgrade: false` in `next.config.mjs`, so `next dev` does not append to `AGENTS.md`; `.agents/**` ignored by ESLint (`next lint` never linted it).

**Evidence.** `src/lib/utils.test.ts` failed before the runner existed (`Missing script: "test"`) and passes after: 1 file, 2 tests. `./wf check` green three times: the builder's, the chief of staff's in the worktree, and `./wf land`'s on the rebased branch (`Check OK: plans, agents, typecheck, lint, test, build`). Both reviews: no check weakened; standards no findings; spec two scope nits (the `next.config.mjs` opt-outs, the spec table row set to `done` before the merge), both kept. Runtime: the builder saw the NEO summary, the NEO list and the `react-globe.gl` globe render on React 19 in headless Chromium (SwiftShader); so tickets 01 and 07 stay separate. Not shown: dragging or zooming the globe in a real browser.

**Merge danger.** Not a one-way door: `git revert db29fcb` undoes it. Blast radius: the build, lint and test tooling and the one page.

Left open: the first `./wf land` failed its check because the main checkout's `node_modules` were still the Next 14 set (fixed with `npm ci` on the land branch, then landed); the stale build also rewrote `tsconfig.json` and `package-lock.json`, which blocked land's own clean-up. After a ticket that changes dependencies lands, each checkout needs `npm ci`.

## 2026-12-06: ticket 02, landed

Ticket 02 (drop the stray and unused dependencies, add `engines`, rename the package) landed on `master` at `6fdc072` (the builder's `682939c`, rebased by `./wf land`) and was pushed. Local chief-of-staff session.

Models: coordinator claude-fable-5-2, builder gemini-4-neon-medium (agy, Herdr pane `sr02`), standards review claude haiku, spec review claude haiku (Herdr panes, the Assignment's default local rows; the builder started no review of its own).

**Summary.** Removed: `three.js@^0.77.1`, `class-variance-authority`, `@radix-ui/react-icons`, each with a grep showing no import in `src/` or a config file (in the ticket's Comments). Kept: `tailwindcss-animate` (used at `tailwind.config.ts:77`), and `react-globe.gl`, `satellite.js`, `three` for ticket 07. Added `engines.node >=20.9`. Decided without the user: the package name `neo-app`.

**Evidence.** No new unit test fits a removal; the proof is typecheck and build. `./wf check` green three times (builder, chief of staff in the worktree, `./wf land` on the rebased branch): `Check OK: plans, agents, typecheck, lint, test, build`, 2 of 2 tests. Standards review: no findings; it checked the removals and the lockfile diff itself. Spec review: two nits, no requirement missed (the type packages kept without a note saying tsc uses them; "the page still renders" ticked on an HTTP 200 with SSR markup from `next start`). Not shown: the page in a browser.

**Merge danger.** Not a one-way door: `git revert 6fdc072` undoes it. Blast radius: build and dependencies.

Left open: the first run with the per-worktree agy git rules (`bc7d126`): no File access card, `git status` and `git commit` worked in the sandbox; `./wf preflight` in the worktree fails only on `fetch origin` (no network in the sandbox); `git commit` printed a non-fatal `packed-refs.lock: Read-only file system` warning. Next 16's Turbopack build fails on the `node_modules` symlink `./wf worktree:deps` makes, so the builder replaced it with an `npm ci` in the worktree.

## 2026-12-06: ticket 03, landed

Ticket 03 (server NEO-day module with one shared NEO type) landed on `master` at `0f63b6a` (the builder's `9a8b7d1` and fix round `5641616`, rebased by `./wf land`) and was pushed. Local chief-of-staff session.

Models: coordinator claude-fable-5-2, builder gemini-4-neon-medium (agy, Herdr pane `sr03`), standards review claude sonnet, spec review claude sonnet (Herdr panes, `./wf dispatch --model sonnet`). The fix round was read by the coordinator, not re-reviewed.

**Summary.** `src/lib/neo/types.ts` (the shared `Neo`, `NeoDay` types), `src/lib/neo/day.ts` (`fetchNeoDay`: explicit UTC start and end date, key, fetch and clock as arguments, validation at the edge, the Close approach chosen by date, errors returned not thrown), a trimmed real NeoWs fixture for 2026-12-06 (4 NEOs, `links` removed at both levels because they held the key), tests. Not wired to the page (ticket 04). Removed: nothing. The NeoWs field shapes ticket 14 needs, and the fixture's request and capture time (2026-12-06T12:01:40Z), are in the ticket's Comments.

**Evidence.** `src/lib/neo/day.test.ts` failed before `day.ts` existed and passes after; 3 files, 15 tests. `./wf check` green (builder, chief of staff in the worktree, `./wf land`). Both reviews: no blocking finding. Fixed in the fix round: the exact time is `null` unless the epoch falls on the requested UTC date and agrees with `close_approach_date_full` to the minute; the `orbiting_body === "Earth"` preference has a test. Left as they are, by the chief of staff's call: the km/h speed fallback, six repeated error literals, and `secret-check.test.ts` passing without checking on a machine with no key configured. The chief of staff searched the whole branch diff for the key's value twice: no match. Not shown: the module called from a running page; the reviewers could not tell the fixture from an invented one by the tests alone.

**Merge danger.** Not a one-way door: no key is committed, no `NEXT_PUBLIC_` variable added or moved; `git revert` undoes it. Blast radius: a module nothing imports yet.

## 2026-12-06: ticket 08, landed

Ticket 08 (terms and links content, written once) landed on `master` at `979fea1` (the builder's `3f1cc95` and fix rounds `db962c9`, `a604f1d`, rebased by `./wf land`) and was pushed. Local chief-of-staff session.

Models: coordinator claude-fable-5-2, builder gemini-4-neon-medium (agy, Herdr pane `sr08`), standards review claude haiku (first pass and recheck), spec review claude sonnet (Herdr panes).

**Summary.** `src/lib/terms.ts`: the five terms (Potentially hazardous, Miss distance, Close approach, NEO, lunar distance), each with a plain explanation and one `https` CNEOS link, and `getNeoJplLink` (https, `nasa.gov` hosts, `null` otherwise). Nothing consumes it yet (tickets 09 and 11). Removed: nothing. Decided by the user during the run: product text uses American spelling (`docs/agents/standards.md`, "Rules").

**Evidence.** `src/lib/terms.test.ts` failed before the module existed and passes after; 2 files, 11 tests. `./wf check` green (builder, chief of staff in the worktree, `./wf land`). First reviews: one important finding (the Potentially hazardous text did not say it is "not a danger on the day shown", and the test only matched "day shown") and nits; all fixed in the fix round and confirmed by the recheck. The five URLs answered HTTP 200 for the builder and again for the spec reviewer. One nit left: the spelling test names three British words, not the whole rule. Not shown: the text on a screen.

**Merge danger.** Not a one-way door: `git revert` undoes it. Blast radius: none yet.

Left open: the Potentially hazardous explanation is one long paragraph with NASA's definition in it; ticket 11 decides how the panel shows it.

## 2026-12-06: ticket 06, landed

Ticket 06 (the pure scene values module) landed on `master` at `3d96408` (the builder's `d51b35f` and fix round `4ad45ff`, rebased by `./wf land`) and was pushed. Local chief-of-staff session.

Models: coordinator claude-fable-5-2, builder gemini-4-neon-medium (agy, Herdr pane `sr06`), standards review claude haiku, spec review claude sonnet (Herdr panes). The fix round changed tests and three exports only and was read by the coordinator, not re-reviewed.

**Summary.** `src/lib/scene/values.ts` (`mapNeosToSceneValues`): per NEO a size, speed and distance in Scene units, the Potentially hazardous flag passed through, and invented shape seed, glow and direction from a stable hash of the id. `MOON_ORBIT_RADIUS = 6`, `MAX_NEO_DISTANCE = 18`. No `three` or DOM import. Removed: nothing. For ticket 07 (in the ticket's Comments): the default view frames at least `MAX_NEO_DISTANCE`; the output is sorted by Miss distance, so a consumer keys by id.

**Evidence.** `src/lib/scene/values.test.ts` failed before the module existed and passes after; 4 files, 26 tests. `./wf check` green (builder, chief of staff in the worktree, `./wf land`). Both reviews: no blocking finding, and no input found that breaks a property after dense sweeps by both reviewers. Fixed in the fix round: the order test now compares values inside the ring, the curves are swept densely, the invented values' own bounds are asserted, and determinism is tested with the id at different indexes. Left as they are, by the chief of staff's call: the 32-bit hash (two ids can share invented values), invalid inputs clamped to the nearest distance, a Miss distance within 1e-16 of 1 lunar distance landing on the ring. Not shown: anything drawn (ticket 07).

**Merge danger.** Not a one-way door: `git revert` undoes it. Blast radius: none yet.

## 2026-12-06: ticket 04, landed (one-way door, the user's yes)

**One-way door:** the NASA key moved from the client (`NEXT_PUBLIC_NASA_API_KEY`) to the server (`NASA_API_KEY`). The user said "yes land 04" on 2026-12-06, after both reviews. No host is linked: `NASA_API_KEY` must be set on a host before the first deploy that includes this ticket.

Ticket 04 landed on `master` at `010ca32` (the builder's `a58ea6a` and fix round `2554e48`, rebased by `./wf land`) and was pushed. Local chief-of-staff session.

Models: coordinator claude-fable-5-2, builder gemini-4-neon-medium (agy, Herdr pane `sr04`), standards review claude sonnet, spec review claude sonnet (Herdr panes, `./wf dispatch --model sonnet`). The fix round (one import, one dependency, a test alias) was read by the coordinator, not re-reviewed.

**Summary.** `src/app/page.tsx` is an async server component that calls `getTodayNeoDay()` in `src/lib/neo/server.ts` (15-minute cache per UTC date, in-flight requests shared, errors not cached, `import "server-only"`) and passes plain data to `Dash`, `Summary` and `NeoList`, which use the shared `Neo` type. The rename is made in `.agents/workflow/config.json` (`preflight.env.required`), the README, `docs/agents/environments.md` and `docs/agents/merge-danger.md`. Removed: `"use client"` and the browser fetch in `Dash.tsx`, every `NEXT_PUBLIC_NASA_API_KEY` read, the three duplicate NEO interfaces. Added dependency: `server-only`.

**Evidence.** `src/lib/neo/server.test.ts` (6 tests) and the `NEXT_PUBLIC_` source scan failed before the change and pass after; 4 files, 22 tests. `./wf check` green (builder, chief of staff in the worktree twice, `./wf land`). Both reviews, by their own reading: no path for the key to reach the browser (props, RSC payload, error messages, logs, NASA's `links`); 0 blocking findings. Fixed in the fix round: the build now fails if a client component imports `server.ts` (the builder imported it from a throwaway client component and recorded the build error). The chief of staff searched for the key's value after the final build: 0 matches in the branch diff, 0 files in `.next/static`, 0 in `.next/server`. Runtime, by the builder: `next start`, HTTP 200, 4 NEOs for 2026-12-06 fetched server-side. Not shown: the page in a real browser.

**Merge danger.** One-way door, named above. `git revert` undoes the code; a revert would put the key back in the browser, so it would itself be a door. Blast radius: every visitor of `/`.

Left open: the user's `.env.local` still holds the old `NEXT_PUBLIC_NASA_API_KEY` line, which nothing reads and the user can delete. A failed NASA call is retried on every load until ticket 05. The cache is per process.

## 2026-12-06: ticket 07, landed

Ticket 07 (the Scene in react-three-fiber) landed on `master` at `4f3245b` (the builder's branch, squashed to `3931cab` before landing, rebased by `./wf land`) and was pushed. Local chief-of-staff session.

Models: coordinator claude-fable-5-2, builder gemini-4-neon-medium (agy, Herdr pane `sr07`), standards review claude sonnet, spec review claude sonnet, recheck claude sonnet (Herdr panes, `./wf dispatch --model sonnet`). Fix round 2 (a credit sentence, one ticket line, the squash) was verified by the coordinator, not re-reviewed.

**Summary.** `src/components/Scene/` (`SceneLoader`, `SceneCanvas`, `Earth`, `MoonOrbitRing`, `NeoObject`, `Starfield`, `constants.ts`, an error boundary): a client-only Scene loaded without server rendering, Earth with a local texture, the Moon's orbit ring and a Moon marker, one object per NEO from `src/lib/scene/values.ts`, orbit and zoom controls, a pick that shows "Selected NEO" with the Potentially hazardous term explained from `src/lib/terms.ts`. Added: `@react-three/fiber` 9, `@react-three/drei` 10 (decided without the user: used for `OrbitControls` and `useTexture` only; its CDN-fetching features must not be used). Removed: `OrbitalVisualization.tsx`, `react-globe.gl`, `satellite.js`, the unpkg fetches; the INBOX entry about satellites is closed. The Earth texture is NASA SVS visualization 2915 (`bluemarble-1024.png`), with NASA's credit and reuse words in the README.

**Evidence.** No automated test of the 3D rendering (the user, 2026-12-06); the per-NEO invented values moved into `values.ts` with tests; 6 files, 43 tests. `./wf check` green (builder, chief of staff in the worktree three times, `./wf land`). First reviews: the texture's license claim was wrong (the first file matched Wikimedia Commons' CC BY-SA 3.0 copy, uncredited), invented values sat in the components, a hazardous NEO was drawn 8% larger, no fallback without WebGL, stale globe references, the hazardous badge unexplained, NEOs hard to tell from stars: all fixed in fix round 1. The recheck downloaded NASA's file and found it byte-identical to the committed one, and found the credit one sentence short: fixed in fix round 2. The branch was squashed to one commit so the Wikimedia file is in no landed commit (`git log master..HEAD -- public/textures` listed only the `.png`). Runtime, by the builder in headless Chromium with software WebGL: 4 NEOs of 2026-12-06, drag, zoom and a pick, 0 third-party requests; screenshots under `~/.gemini/antigravity-cli/brain/bffb1111-58ab-487f-bfeb-dc941c051c2d/scratch/` (not committed). Not shown: a real GPU, a phone, reduced motion, a Potentially hazardous NEO on screen (the day had none), the error boundary catching a real WebGL failure.

**Merge danger.** Not a one-way door: `git revert 4f3245b` undoes it. Blast radius: the Scene card on `/`.

Left open: in the default view Earth is about 25 px across and dark in the screenshots; the user has been asked to judge it in a browser.

## 2026-12-06: ticket 05, landed

Ticket 05 (last good day and snapshot floor) landed on `master` at `c9171e1` (the builder's `76c5d6a` and fix round `8e6b1de`, rebased by `./wf land`) and was pushed. Local chief-of-staff session.

Models: coordinator claude-fable-5-2, builder gemini-4-neon-medium (agy, Herdr pane `sr05`), standards review claude sonnet, spec review claude sonnet (Herdr panes). The fix round was read by the coordinator, not re-reviewed.

**Summary.** When NASA fails, sends a malformed body or takes over 5 seconds, `src/lib/neo/server.ts` returns the last day the server fetched (`last-good`, kept in the server process's memory) or else the committed real day `src/lib/neo/snapshot-2026-12-06.json` (`snapshot`), never labeled as today or `live`; fallbacks are not cached. The old page shows "Showing <date>: NASA's feed is not available right now." with `role="status"`. A missing `NASA_API_KEY` takes the same path and is logged once on the server. Removed: the "Error: ..." text.

**Evidence.** New tests failed before the change and pass after; 6 files, 52 tests at landing. `./wf check` green (builder, chief of staff in the worktree twice, `./wf land`). Both reviews: no blocking finding; fixed in the fix round: the missing-key log line with a test, and a test for a body that never finishes. The chief of staff searched the branch diff for the key's value: 0 matches; the snapshot has no `api_key` and no `links`. Runtime, by the builder: with an invalid key the page returned HTTP 200, the label and the snapshot's 4 NEOs. Not shown: the last-good path at runtime; the label inside the new Scene card (ticket 10 moves it).

**Merge danger.** Not a one-way door. Blast radius: every visitor of `/` when NASA is down.

Left open: after a server restart with NASA down the page shows the snapshot, since the last good day is per process (the ticket's Assumption 8).

## 2026-12-06: ticket 09, landed

Ticket 09 (the accessible list of Today's NEOs, also the no-WebGL fallback) landed on `master` at `2e5a090` (the builder's `7647173` and fix round `eb7d99e`, rebased by `./wf land`) and was pushed. Local chief-of-staff session.

Models: coordinator claude-fable-5-2, builder gemini-4-neon-medium (agy, Herdr pane `sr09`), standards review claude sonnet, spec review claude sonnet (Herdr panes). The fix round was read by the coordinator, not re-reviewed.

**Summary.** A pure formatter (`src/lib/neo/format.ts`) turns a NEO into the list's lines (Miss distance in lunar distances with kilometers below, estimated diameter range, relative speed, Close approach, the Potentially hazardous classification with its explanation and link from `src/lib/terms.ts`), each tagged `NASA`. `src/components/AccessibleNeoList.tsx` shows them as a collapsible, keyboard-reachable list on the page, and expanded in place of the Scene when WebGL is not available (one sentence says why) or the Scene fails (a neutral sentence). In either fallback the page holds one copy of the list and no "Drag to orbit" hint. Removed: `NeoList.tsx`, `Summary.tsx`, the red and green coloring, "Not Hazardous".

**Evidence.** New tests failed before the change and pass after; 8 files, 69 tests at landing. `./wf check` green (builder, chief of staff in the worktree before the fix round, `./wf land`). Both reviews: no blocking finding; fixed in the fix round: the hint with no Scene, the list rendered twice, the WebGL sentence shown for any Scene error, the casing of "Potentially hazardous", a rendered test of the explanation and the stored-day notice, and tests for the untested formatter branches. Runtime, by the builder before the fix round (headless Chromium, WebGL disabled): the sentence and all 4 NEOs, zero console errors, minimum contrast 10.46:1 by script. Not shown: the page in a browser with WebGL off after the fix round (the builder's pane was signed out before its done line was read; the chief of staff read the diff); a Potentially hazardous NEO or a stored day on screen (the day had neither; covered by the rendered test).

**Merge danger.** Not a one-way door. Blast radius: screen.

Left open: the list sits above the Scene in the old page layout until ticket 10.

## 2026-12-06: ticket 10, landed

Ticket 10 (the Scene is the page: full-screen layout, title, date, legend) landed on `master` at `ae4d9b5` (the build `cfac230`, fix round `161ff7f`, second fix round `ae4d9b5`; on the branch they were `2ad52d2`, `f353a85`, `a329b87`, rebased by `./wf land`) and was pushed. Local chief-of-staff session on omarchy; the first ticket built on the main PC (`desktop-2o35kmv`), started over `ssh pc`.

Models: coordinator claude-fable-5-2 (omarchy), builder gemini-4-neon-medium (agy, Herdr pane `sr10` on the main PC), spec review claude sonnet, standards review claude sonnet, review of the second fix commit claude sonnet (Herdr panes on omarchy, `--model sonnet`, reading the branch fetched over ssh, because a Claude pane on the main PC stayed on the folder trust dialog).

**Summary.** The Scene fills the viewport (`src/components/Scene/SceneLoader.tsx`); the page renders inside the root layout, so `<html>` appears once. Overlays: a title card with the day's date, the NEO count tagged `NASA` and the stored-day notice (text from the pure `src/lib/neo/overlay.ts`, which takes the date from the day, never the clock); an always-visible legend with the ticket's sentence and "Moon's orbit, to scale of nothing else", tagged `drawn`; a "Today's NEOs list" button that opens ticket 09's list in a drawer (focus moves in, and back on Escape or Close). An empty day shows Earth, the Moon's orbit and one sentence. With WebGL off the list is the page's content. The default camera is fitted to the viewport's aspect (`src/components/Scene/cameraFit.ts`) so Earth, the whole Moon's orbit and every NEO are in frame; lights were raised. Removed: `Dashboard/Dash.tsx`, `CollapsibleNeoList.tsx`, the `h-96` card, the page's import of the layout, the list's `collapsible` prop.

**Evidence.** New tests failed before the change and pass after; 10 files, 84 tests at landing. `./wf check` green (builder each round, chief of staff in the worktree after the build, `./wf land`). Spec review of the build: 2 blocking (on a phone 2 of 4 NEOs out of frame and the orbit cropped, though the builder's report said verified; the empty day never rendered), fixed in the first fix round. Standards review of `f353a85`: none blocking, five fixed in the second fix round (drawer focus, sentences written twice, a dead prop, camera elevation written twice, unnamed drawn numbers). Review of `a329b87`: none blocking. Runtime, by the builder (headless Chromium, SwiftShader, a local port): desktop 1280×800 and phone 390×844 with the stored snapshot day, an empty day at both widths through a local stub it reverted, the drawer's focus by keyboard, contrast 16:1 and above against the panels by script; WebGL off on the first build only. Not shown: a live NASA day or a last-good day, a Potentially hazardous NEO, the page with WebGL off after the fix rounds, any of it on a real phone or GPU.

**Merge danger.** Not a one-way door. Blast radius: one screen (`/`).

Left open: Earth is about 46 px across at 1280×800 after the camera fit; the user decided on 2026-12-06 to land this as is and give Earth's size its own ticket (22, `needs-info` on the proposed 15% minimum). From the last review, not fixed: no test asserts that the list's defaults still show the stored-day notice and the empty-day sentence (the WebGL-off path); the ticket's comment says all drawn constants were named when only the reviewed ones were; the open drawer names "Today's NEOs list" several times to a screen reader. `CameraFitter` resets the user's orbit and zoom on resize (noted on ticket 12). The Moon's orbit label is in the legend, not on the ring (decided without the user).

## 2026-12-06: ticket 11, landed

Ticket 11 (tap a NEO: the panel with its true numbers and terms) landed on `master` at `4f11829` (the build `5d6cde8` and the fix commit `4f11829`; on the branch they were `22ba9a8` and `3dcf928`, rebased by `./wf land`) and was pushed. Local chief-of-staff session on omarchy; built on the main PC, as ticket 10 was.

Models: coordinator claude-fable-5-2 (omarchy), builder gemini-4-neon-medium (agy, Herdr pane `sr11` on the main PC), spec review claude sonnet, standards review claude sonnet (Herdr panes on omarchy), review of the fix commit claude sonnet (a subagent). One fix round.

**Summary.** `src/components/NeoPanel.tsx`: tapping or clicking a NEO opens its panel, a bottom sheet on a phone and a side panel on desktop, with name, estimated diameter range, speed, Miss distance (lunar distances first, kilometers below), Close approach, the Potentially hazardous classification with its in-place explanation, and a link to the NEO's NASA JPL page, each value tagged `NASA` or `drawn` as in the list. Terms (NEO, Miss distance, lunar distance, Close approach, Potentially hazardous) have inline expandable notes that work by touch, mouse and keyboard, one link each. The panel closes by tap outside, Close and Esc. The panel and `AccessibleNeoList` share `formatNeoLines` and one tag badge; the list gained an "Open panel" button per NEO (focus returns to the list's header button on Esc). `SceneLoader.tsx` replaces ticket 07's temporary selection text. Removed: that selection text, the list's `selectedNeoId` and `aria-pressed`.

**Evidence.** The test that the panel's lines equal the list's lines for a NEO failed before the change and passes after; 11 files, 90 tests at landing. `./wf check` green (builder, coordinator in the worktree, `./wf land`). Reviews: spec and standards, then a review of the fix commit; no blocking finding in any. The fix round, with real code changes: the panel's `drawn` note and the `formatNeoPanel` wrapper removed, the tag badge shared, the desktop panel closes on a press outside, phone button targets raised to 44 px or more, `SceneLoader` updater purity and focus-return bookkeeping fixed. Runtime, in a headless browser on a live NASA day at desktop and phone width (and by the builder at 1280x800 and 390x844 on the stored day): tap opens the panel, term notes open, tap outside closes on a phone, the keyboard path list to "Open panel" to the panel heading to a term note to Esc and back. Not seen in a browser: a NEO that NASA itself classifies as Potentially hazardous (only a forced flag), real touch events, a screen reader. No unit test covers Esc, focus, toggling or the outside-press listener; they were checked by hand only.

**Merge danger.** Not a one-way door: `git revert 4f11829 5d6cde8` undoes it. Blast radius: one screen (`/`). No host is linked, so the push deployed nothing.

Left open, for ticket 12 (noted there): on a phone the sheet does not contain focus; the sheet covers the Scene and the legend; the Potentially hazardous explanation starts below the fold on a phone; the list's "Open panel" button is 26 px tall, under the 44 px target. The untested behavior above.

## 2026-12-06: ticket 12 (narrowed), the tier function, landed in part

The pure part landed on `master` at `7b805f2` (build) and `0b57a32` (ticket note), rebased by `./wf land`, and pushed. Status stays `ready-for-agent`: the narrowed ticket (overtakes.md) builds the tier function in new files now; the runtime-check box, the `dpr` cap and `frameloop="demand"` wiring wait for connected-system 04 (the canvas) and 05 (the loader). Built on the main PC in a Herdr pane in parallel with connected-system 11 and 04.

Models: coordinator claude-sonnet-5-5 (chief of staff's subagent), builder agy gemini-4-neon-medium (Herdr pane `sr12`, lane B, `--model`), spec review claude sonnet, standards review claude haiku (Herdr panes `rv-sr12-spec`, `rv-sr12-std`, `--model`, in the builder's worktree).

**Summary.** `src/lib/scene/tier.ts`: pure `resolveSceneTier` (viewport width, pointer type, reduced-motion preference in; `phone`, `reducedMotion`, `dprCap`, `frameloop` and `allowsAutoMotion` out), with `PHONE_WIDTH_BREAKPOINT_PX` (768), `PHONE_DPR_CAP` (1.5) and `DESKTOP_DPR_CAP` (2). `src/lib/scene/useSceneTier.ts`: the one hook that reads the window and the two media queries, re-reads on resize and on change, and answers the desktop motion-allowed tier on the server. Nothing is wired; no component was edited.

**Evidence.** `tier.test.ts` (10) and `useSceneTier.test.tsx` (4) fail on `master` (modules missing, `./wf baseline` with the branch's files copied) and pass on the branch; 183 tests in 16 files; `./wf check` green in the builder and in `./wf land`. Reviews: spec, three findings (one real: the `./wf check` box was unticked and unexplained; two nits: `allowsAutoMotion` is derived, `frameloop` is a field and not a constant), standards, two judgement-call smells (the same `allowsAutoMotion`, and `sameTier` listing the fields by hand) and one question on the check box. The check box was ticked and the comment written in `0b57a32` (docs only, not re-reviewed); the nits were accepted as they are, logged in the ticket's Comments. Not shown: nothing renders, so no browser check; the hook's browser mount and re-render were not tested (no `jsdom` or testing library in `package.json`), only the server render and the snapshot and subscription layer.

**Merge danger.** Not a one-way door: new unreferenced files, `git revert` undoes it. Blast radius: nothing on screen yet.

Decided without the user (builder, under the ticket's Comments): phone is a narrow viewport OR a coarse pointer, with the breakpoint at 768 px; the desktop `dpr` cap is 2 (what `SceneCanvas.tsx` uses now); the server and the first read give the desktop, motion-allowed tier.

Friction: the builder's `./wf check` failed once on the `next/font/google` fetch and passed on a re-run (network).
