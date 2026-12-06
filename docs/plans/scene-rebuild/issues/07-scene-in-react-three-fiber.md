# 07: The Scene in react-three-fiber, replacing the satellite globe

Parent spec: [../spec.md](../spec.md).

## What to build

Replace the satellite globe with the Scene: a client component loaded without server rendering, receiving the day as props, showing Earth at the centre (texture a local file in the repo, provenance recorded in the README), the Moon's orbit as a ring at ticket 06's fixed radius (the Moon itself optional), and one object per NEO from ticket 06's values, nothing else standing for data. A Potentially hazardous NEO gets a thin warm-gold halo ring and a slightly different shape: no red, no pulsing, no warning symbol. Orbit and zoom controls with limits that keep Earth and the Moon's orbit in view; each NEO is a pick target (it only reports the pick for now; ticket 11 opens the panel). A still, readable poster or text fallback shows while it loads. It sits in the page's existing card; ticket 10 makes it full-screen. Builder checks whether `three` needs `transpilePackages` on Next 16.

Spec sections: Slice 4 (library, Scene content, Potentially hazardous look, interaction, removal, "not tested by automation"), Assumptions 6, 7, 9, Principles 1, 2, 4, 7, Stories 2 to 8, 10, 11, 25.

**Blocked by:** 01, 04, 06.

**Stops at:** 10 (the Scene is not yet the page), 11 (a tap does not yet show numbers).

**Where:** local. A person looks at it in a browser.

**Removes:** `OrbitalVisualization`, `react-globe.gl`, `satellite.js`, the old `three` import there, and the unpkg fetches (TLE file, textures). Closes the INBOX entry about satellites.

**One-way door:** no.

**Builder fit:** broad (3D, judgment about look and camera). Standard row or above; not a narrow-ticket row.

**Size:** L.

**Status:** done (2026-12-06, on branch scene-rebuild-07, not merged)

- [x] Tests first: no automated test of the 3D rendering (user, 2026-12-06). The proof that removal is complete is typecheck, lint and build failing if anything still imports the removed packages, and a grep showing no `unpkg` in `src/`. The pure behaviour was tested in ticket 06.
- [x] `package.json` has `@react-three/fiber` 9.x, `three` and `@types/three` at a pairing that installs without peer errors, and no `react-globe.gl` or `satellite.js`.
- [x] Runtime check with screenshots: Earth, the Moon's orbit ring, one object per NEO of the real day, hazardous ones distinct without colour alone, drag and zoom work, a pick is reported. The builder says what was not seen (phone, reduced motion).
- [x] The Scene makes no request to a third party at run time (network panel or grep, stated in the report).
- [x] `./wf check` passes.

## Comments

- **Docs checked before building:**
  - `@react-three/fiber` v9 installation & React 19 pairing (`https://r3f.docs.pmnd.rs/getting-started/installation`): installed `@react-three/fiber@^9.8.2` and `@react-three/drei@^10.7.9` alongside existing `react@~19.3.1`, `three@^0.167.1`, and `@types/three@^0.167.2` with zero peer dependency errors.
  - Next.js App Router `next/dynamic` with `ssr: false` (`https://nextjs.org/docs/app/guides/lazy-loading#nextdynamic`): `ssr: false` is disallowed in Server Components, so `SceneLoader.tsx` is a Client Component wrapping the `dynamic(() => import("./SceneCanvas"), { ssr: false, loading: ... })` boundary.
  - `transpilePackages` on Next 16: verified experimentally that Next 16.5.0 (Turbopack) compiles and builds `three`, `@react-three/fiber`, and `@react-three/drei` cleanly without adding `transpilePackages` to `next.config.mjs`.
- **Implementation notes:**
  - Added `src/components/Scene/` (`SceneLoader.tsx`, `SceneCanvas.tsx`, `Earth.tsx`, `MoonOrbitRing.tsx`, `NeoObject.tsx`, `Starfield.tsx`, `constants.ts`).
  - Added local Earth texture `public/textures/earth-blue-marble.png` (NASA SVS ID 2915 `bluemarble-1024.png` from `https://svs.gsfc.nasa.gov/2915`, fetched 2026-12-06; credit `NASA/Goddard Space Flight Center Scientific Visualization Studio`; reuse confirmed under `https://www.nasa.gov/nasa-brand-center/images-and-media/`, recorded in `README.md`).
  - Moved per-NEO invented values (`orbitPlaneRoll`, `spinAxis`, `haloTilt`, `shapeScale`) and the shared `createSeededPrng` into `src/lib/scene/values.ts` with tests in `src/lib/scene/values.test.ts` (12 tests); pure presentation constants live in `src/components/Scene/constants.ts` with drawn-not-data comments.
  - Camera defaults to `[0, 18, 42.3]` at `fov: 45` (vertical half-span ≈ 18.9 > `MAX_NEO_DISTANCE = 18`), with `OrbitControls` `enablePan={false}`, `minDistance={15}` (`15 * tan(22.5°) ≈ 6.21 > MOON_ORBIT_RADIUS = 6`), and `maxDistance={75.6}` so Earth and the Moon's orbit stay in view.
  - Matched NEOs to `mapNeosToSceneValues` output strictly by `id` via a `Map<string, Neo>`, never by index.
  - Potentially hazardous NEOs render at their exact data-driven `size` as a faceted dodecahedron (`DodecahedronGeometry`) with a thin warm-gold halo ring (`#e5b869`) and warm ivory tint (no red, no pulsing, no warning symbol); other NEOs render at their exact `size` as a softer irregular icosahedron (`IcosahedronGeometry`) in cool slate-blue.
  - Wrapped `<SceneCanvas>` in `SceneErrorBoundary` in `SceneLoader.tsx` so an unavailable WebGL context shows the still poster with a plain sentence instead of crashing (ticket 09 owns the accessible list fallback). Removed unused `onSelectNeo` prop from `SceneCard` (ticket 11 lifts selection state to open the NEO panel).
  - Selected NEO overlay shows `TERMS.potentiallyHazardous` label, plain-language explanation, and NASA CNEOS link from `src/lib/terms.ts` whenever a Potentially hazardous NEO is picked.
  - Receded the background starfield (`STAR_COUNT = 380`, `STAR_POINT_SIZE = 0.28`, `STAR_OPACITY = 0.32`, cool muted `#5b7396`) so every NEO reads clearly as a data object at the default camera without altering `values.ts` sizes.
  - Decided without the user: kept `@react-three/drei` strictly for `OrbitControls` and `useTexture`; CDN-fetching helpers (`Environment`, `Text`, etc.) are not used and must not be added.
  - Removed `src/components/OrbitalPath/OrbitalVisualization.tsx`, `react-globe.gl`, `satellite.js`, and all `unpkg` fetches; updated `README.md` and `docs/agents/environments.md`, and closed the corresponding entry in `docs/plans/findings/INBOX.md`.
- **Runtime check (2026-12-06, headless Chromium + SwiftShader software WebGL on temporary port 3099, stopped afterwards):**
  - Real NASA feed for `2026-12-06 UTC` returned 4 NEOs (0 Potentially hazardous, closest ~40.2M km).
  - Verified Earth (local Blue Marble texture), Moon's orbit ring + Moon, all 4 NEOs, orbit drag + wheel zoom, and clicking `(2014 WZ200)` reporting `Selected NEO: (2014 WZ200)` with selection ring.
  - Network log confirmed 0 third-party requests at runtime (`earth-blue-marble.png` served from `127.0.0.1:3099`), 0 console errors, 0 exceptions.
  - Not seen at runtime: real GPU rendering, phone viewport/touch feel, `prefers-reduced-motion`, drag feel with a physical pointer/trackpad, and a live Potentially hazardous NEO (0 in NASA's 2026-12-06 feed; verified by code inspection).
