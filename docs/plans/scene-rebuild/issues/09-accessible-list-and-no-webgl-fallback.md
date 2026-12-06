# 09: The accessible list of Today's NEOs, also the no-WebGL fallback

Parent spec: [../spec.md](../spec.md).

## What to build

A keyboard-reachable, screen-reader-readable list of Today's NEOs (collapsible or visually hidden until focused) with the same true numbers as the panel will show, each value tagged `NASA`, the Potentially hazardous classification stated with its in-place explanation from ticket 08, and the last-good label from ticket 05. It is also what shows, with one plain sentence on why there is no picture, when WebGL is unavailable. It replaces the old summary card and card list (their content survives here); it adds no second visual design. No red and green, no "Not Hazardous".

Spec sections: Slice 5 ("The accessible list", "Colour and contrast"), Stories 24, 26, 15, 18, Principles 3, 4, 7.

**Blocked by:** 05, 07, 08.

**Stops at:** 10 (the page is not yet full-screen), 11 (no tap panel yet).

**Where:** local.

**Removes:** `NeoList.tsx` and `Summary.tsx` (the card list, the red and green colouring, the "Not Hazardous" label, the NaN-prone first-element reads).

**One-way door:** no.

**Builder fit:** broad enough for a Standard row (accessibility judgment).

**Size:** M.

**Status:** done (2026-12-06, on branch scene-rebuild-09, not merged)

- [x] Tests first: a pure formatter (NEO to the list's lines: lunar distance leading with km below, diameter as an estimated range, speed, Potentially hazardous with explanation, `NASA` tags) tested for each field, including a NEO with a null Close approach time and a missing lunar figure; seen failing before it exists.
- [x] Browser check: the list is reachable by Tab, reads in order, contrast meets WCAG AA (the builder states how it checked), and with WebGL disabled the list and the one sentence show. Screenshot or captured output.
- [x] A grep shows no `bg-red`, `bg-green`, "Not Hazardous", "danger", "threat" in `src/`.
- [x] `./wf check` passes.

## Comments

- Added pure formatter `src/lib/neo/format.ts` (`formatNeoLines`, `formatNeoDayList`, `formatDaySourceNotice`) and 12 unit tests in `src/lib/neo/format.test.ts` (seen failing before `format.ts` existed, now passing; total suite 7 files / 64 tests).
- Built `src/components/AccessibleNeoList.tsx` (native `<details>`/`<summary>` collapsible list on the page, expanded list with one plain sentence when WebGL is unavailable, American spelling, lunar distances leading with kilometers below, `NASA` tags on every value, Potentially hazardous explanation and NASA link pulled directly from `src/lib/terms.ts`, and ticket 05's stored-day notice when `day.source !== "live"`).
- Wired `src/components/Dashboard/Dash.tsx` to render `AccessibleNeoList` and `src/components/Scene/SceneLoader.tsx` to detect WebGL unavailability via `useSyncExternalStore` and also render the same `AccessibleNeoList` fallback inside `SceneErrorBoundary` with `"The 3D Scene is not shown because WebGL is not available in this browser."`.
- Removed `src/components/Dashboard/NeoList.tsx` and `src/components/Dashboard/Summary.tsx`.
- Decided without the user: non-potentially-hazardous NEOs are labeled `"Not classified by NASA as potentially hazardous"` (avoiding both `"Not Hazardous"` and standalone `"hazardous"` per `GLOSSARY.md`); missing lunar distance renders `"Lunar distance not reported"` while still displaying kilometers below without `NaN`; WebGL availability is probed via `useSyncExternalStore` before mounting `SceneCanvas` in addition to `SceneErrorBoundary` so disabled-WebGL environments never hit an uncaught `ResizeObserver`/renderer exception.
- Scoped grep in `src/` found zero occurrences of `bg-red`, `bg-green`, or `"Not Hazardous"`, and zero occurrences of `"danger"` or `"threat"` outside `src/lib/terms.ts:28` (`"is not a danger on the day shown"`, accepted in ticket 08) and its negative assertions in `src/lib/terms.test.ts`.
- Browser check (headless Chromium against `http://localhost:3099/`, stopped afterward): Tab reached `<summary>`, Enter expanded the list, subsequent Tabs reached each NEO's NASA JPL link in closest-to-farthest order; computed WCAG 2.1 contrast across all 83 visible text elements in the expanded list gave a minimum ratio of 10.46:1 (above 4.5:1 AA); with `--disable-webgl --disable-webgl2 --disable-gpu --disable-software-rasterizer`, `webgl`/`webgl2` were false, zero console/page errors occurred, and `[data-testid="no-webgl-fallback"]` displayed the sentence and all 4 NEOs. Screenshots: `/tmp/sr09-normal-expanded.png`, `/tmp/sr09-no-webgl.png`.
- Stops at: ticket 10 (full-screen Scene layout and removing nested `<Layout>` in `src/app/page.tsx`) and ticket 11 (tap panel reusing `formatNeoLines`).
- Fix round 1 (2026-12-06): added shared `sceneAvailability` store so WebGL-off and Scene-error states hide the drag/orbit hint, unmount the collapsible list (leaving strictly one expanded list in the DOM), and use a single error-boundary mechanism with a neutral sentence (`"The 3D Scene could not be shown right now."`) for runtime crashes; fixed capital-P `Potentially hazardous` casing; led `Closest Miss distance` with kilometers alone when the lunar figure is missing; removed unused `"drawn"` from `ValueTag` and restored original `Dash.tsx` formatting; added `renderToStaticMarkup` tests in `src/components/AccessibleNeoList.test.tsx` and 5 branch tests in `src/lib/neo/format.test.ts` (8 files / 69 tests); re-verified no-WebGL browser check (`/tmp/sr09-no-webgl-r1.png`, 1 list, 0 `<details>`, no drag hint, 0 console/page errors) and `./wf check`.
