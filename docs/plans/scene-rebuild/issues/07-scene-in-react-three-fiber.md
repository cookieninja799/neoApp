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

**Status:** ready-for-agent

- [ ] Tests first: no automated test of the 3D rendering (user, 2026-12-06). The proof that removal is complete is typecheck, lint and build failing if anything still imports the removed packages, and a grep showing no `unpkg` in `src/`. The pure behaviour was tested in ticket 06.
- [ ] `package.json` has `@react-three/fiber` 9.x, `three` and `@types/three` at a pairing that installs without peer errors, and no `react-globe.gl` or `satellite.js`.
- [ ] Runtime check with screenshots: Earth, the Moon's orbit ring, one object per NEO of the real day, hazardous ones distinct without colour alone, drag and zoom work, a pick is reported. The builder says what was not seen (phone, reduced motion).
- [ ] The Scene makes no request to a third party at run time (network panel or grep, stated in the report).
- [ ] `./wf check` passes.

## Comments
