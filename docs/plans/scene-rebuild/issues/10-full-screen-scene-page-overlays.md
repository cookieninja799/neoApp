# 10: The Scene is the page: full-screen layout, title, date, legend

Parent spec: [../spec.md](../spec.md).

## What to build

The Scene fills the viewport. Everything else is an overlay on it: a short title with the day's date and the last-good label when relevant (moved from the old page text, ticket 05), and an always-visible legend line saying plainly what is drawn ("Sizes and speeds are relative; distances compressed; shapes and directions invented"), with the Moon's ring labelled "Moon's orbit, to scale of nothing else". The page renders inside the framework's root layout, so `<html>` appears once (the page no longer imports and wraps itself in the layout). A day with no NEOs shows Earth, the Moon's orbit and one plain sentence saying so. Page title and description are replaced here only where the rewritten page needs them; ticket 21 finishes metadata.

Spec sections: Slice 5 (layout, overlays, legend, nested-layout fix, "Marking real vs invented values"), Stories 1, 14, 19, 20, 21, 33, Principles 1, 3, 7.

**Blocked by:** 05, 07, 09.

**Stops at:** 11 (a tap does not yet show the true numbers).

**Where:** local.

**Removes:** the card layout and `h-96` card around the Scene, the summary card if any remains, and the page's import of the root layout.

**One-way door:** no.

**Builder fit:** broad (layout and look). Standard row or above.

**Size:** M.

**Status:** done (2026-12-06, on branch scene-rebuild-10, not merged)

- [x] Tests first: a pure function for the overlay's date and source text (live, last-good, snapshot, empty day) tested for each case, so the date shown is never today's when the day is stored; seen failing before it exists.
- [x] Runtime check with screenshots at desktop and phone widths: Scene fills the screen without scrolling, legend and title legible (WCAG AA), last-good label shown with the stored day's date, an empty day shows the sentence. The builder says what was not seen.
- [x] The built HTML has a single `<html>` element.
- [x] `./wf check` passes.

## Comments

- Built pure `formatSceneOverlay(day)` and legend constants in `src/lib/neo/overlay.ts` (reusing `formatDaySourceNotice` from `src/lib/neo/format.ts`), tested first in `src/lib/neo/overlay.test.ts` (7 tests, seen failing before implementation, now passing).
- Rewrote `src/app/page.tsx` and `src/components/Scene/SceneLoader.tsx` to render the Scene full-viewport (`h-dvh w-full overflow-hidden`) with translucent high-contrast overlays: top-left title/date/count/`NASA` tag and stored-day notice, top-right keyboard-reachable `Today's NEOs list` toggle + overlay drawer (closes on `Escape`), upper-middle empty-day sentence when `neos.length === 0`, and bottom always-visible legend (`drawn`/`NASA` tags + Moon's orbit label).
- Removed `src/components/Dashboard/Dash.tsx`, `src/components/Dashboard/CollapsibleNeoList.tsx`, the old `h-96` card wrapper, and the nested `<Layout>` import in `src/app/page.tsx` (SSR HTML now has a single `<html>` element). Updated `src/app/layout.tsx` title and description from boilerplate.
- Adjusted Earth framing and lighting in `src/components/Scene/constants.ts`, `src/components/Scene/SceneCanvas.tsx`, and `src/components/Scene/Earth.tsx` (closer default camera `[0, 11.16, 26.64]`, stronger camera-facing key light, ambient/hemisphere lift, subtle Earth emissive fill and atmospheric rim) without modifying `src/lib/scene/values.ts`.
- Decided without the user: placed ticket 09's accessible `Today's NEOs list` behind a top-right overlay button opening a side drawer on desktop / sheet on phone (keeping it 1 Tab from the top, unobstructed over the Scene, and still rendered directly as the main content when WebGL is unavailable).
- Decided without the user: the Moon's orbit label sits in the always-visible legend, not on the ring (chief of staff, 2026-12-06).
- Browser verification in headless Chromium (desktop 1280×800, phone 390×844, and WebGL-off with `--disable-gpu --disable-software-rasterizer`) confirmed full-viewport Scene without scroll, single `<html>`, WCAG AA+ contrast (16.36:1–19.28:1), accessible list drawer open/Escape-close, and clean no-WebGL fallback.
- Fix round: added pure `computeSceneFitRadius` and `computeFittedCamera` in `src/components/Scene/cameraFit.ts` (7 tests in `cameraFit.test.ts`) wired into `SceneCanvas.tsx` so Earth, the full Moon's orbit, and all NEOs fit inside the default view at both 1280×800 and 390×844 without touching `src/lib/scene/values.ts`. Moved the empty-day notice into flex-column flow under `<header>` in `SceneLoader.tsx` so it never collides with the title card (including with the stored-day notice on a 390×844 phone); verified with desktop and phone screenshots of both the 4-NEO snapshot and a temporary local empty-day stub.
- Fix round 2 (standards review): added drawer keyboard focus management (open focuses drawer heading; `Escape` and `Close` return focus to the opener button), consolidated `formatNeoCount` and `formatEmptyDaySentence` in `src/lib/neo/format.ts`, suppressed duplicate stored-day/empty-day notices inside the overlay drawer (while keeping both in the WebGL-off fallback), removed unused `AccessibleNeoList` `collapsible` prop, derived `CAMERA_ELEVATION_RAD` once in `src/components/Scene/constants.ts`, named all inline drawn constants in `constants.ts`, and logged the resize-reset note on ticket 12.
