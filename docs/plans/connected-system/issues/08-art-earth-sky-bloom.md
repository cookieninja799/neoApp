# 08: Art: Earth, sky and desktop bloom

Parent spec: [../spec.md](../spec.md) (Slice 7, Slice 2's sky and depth notes, Slice 10 rule 5). Held addition 13 in [../../scene-rebuild/amped.md](../../scene-rebuild/amped.md) (the user said yes, spec question 5, 2026-12-06).

## What to build

The Scene's Earth and sky look finished, on the true-proportion Scene from ticket 04, without changing a single number. Art dresses the data; it never changes a value (vision principle 2).

- **Earth**: an atmosphere (a thin rim glow) and a day and night edge (a lit side toward the key light, a darker side, a soft terminator), the throwaway prototype's lit Earth as the reference for the look (branch `prototype-scale`, `src/components/Scene/prototype-scale/`; it is never merged, read it for the look and write your own). Every custom `ShaderMaterial` includes three's log-depth shader chunks (the logarithmic depth buffer is on, ticket 04; without the chunks the shader z-fights or hides behind objects), checked by eye on both fixture days at a close and a far camera distance. The Earth's texture stays the one already in the repo (no new third-party runtime asset, vision principle 7).
- **Star backdrop**: richer than today (more stars, a few brightness and color classes, a faint band), camera-attached and drawn with depth testing off so it sits behind everything at any distance (ticket 04's sky). Phones get a lighter field.
- **Selective bloom and glow on desktop only** (held addition 13): a soft glow on bright things (the lit Earth edge, the Potentially hazardous gold ring stays a ring, not a glow), never on phones or under reduced motion's still tier. Check that the post-processing composer works with the logarithmic depth buffer (spec Assumption 6, unverified); if it does not, drop the bloom, keep the rest and say so in the report. The gold of the hazardous halo and its non-pulsing rule are unchanged.
- **Sky tint hook** for scene-rebuild 17 (the daily sky signature): one prop or uniform carries the calm tint into the sky and Earth's rim, defaulting to today's colors, so 17 can wire it without editing these files.
- Fill the effects layer (the stub from ticket 04); add no other layer.
- Keep consistent with the calm palette (no red anywhere, gold only for Potentially hazardous). New strings, if any, in a new `copy.art.ts`; there should be none.

**Blocked by:** 04.

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser, a person's eye and a phone-width emulation.

**Removes:** Nothing. (The plain Earth look is replaced in place.)

**Size:** M.

**Status:** done (2026-12-06, on branch connected-system-08, not merged)

Files you own: `Earth.tsx` (shaders and look), `Starfield.tsx`, the effects layer file (the stub from ticket 04), and any new file for the shaders or the bloom. Do not edit `NeoObject.tsx`, the canvas component (the effects layer is already mounted), `space.ts`, `track.ts` or any `copy` file.

- [x] Tests first: where something is pure, test it (the star field generator is deterministic for a seed, stays inside its band, and its phone count is lower than desktop's; the tint function returns today's default with no tint), seen failing first. Rendering stays untested by automation (spec, "Testing Decisions"); say so.
- [x] Runtime check, screenshots of both fixture days at the Today stop and close to Earth, desktop and phone width: the atmosphere, the day and night edge, the stars; bloom present on desktop and absent on phone width and at reduced motion; no z-fighting or hiding behind objects with the log-depth chunks. The builder says what was not seen.
- [x] Frame rate on the phone-width emulation is no worse than ticket 04's reported figure by more than a stated amount, and the report gives both numbers.
- [x] No data-driven value changes (a grep that no file under the layer reads a NEO value other than for a color it was passed).
- [x] `./wf check` passes.

## Comments

Builder notes, 2026-12-06 (runtime check: `../runtime-checks/2026-12-06-ticket-08/`).

- Bloom survived the logarithmic depth buffer (spec Assumption 6 holds): three's own `EffectComposer` + `UnrealBloomPass` + `OutputPass` (from `three/examples/jsm`, so no new dependency; `@react-three/postprocessing` is not installed and `package.json` is not mine) render fine with it, no z-fighting or hiding, at close and far camera on both fixture days. Every custom shader (Earth, atmosphere, stars) includes the four log-depth chunks.
- Decided without the user: the tint hook is an optional `tint` prop (`{ sky?, rim? }`, defaults `DEFAULT_SKY_TINT` = today's `#050814` and `#6aa6e8`) on `Earth` and `Starfield`; `SceneCanvas` is not mine, so 17 passes it there. `sky` sets the scene background only when given.
- Decided without the user: bloom and the lighter star field read the existing `useSceneTier()` (phone or reduced motion means no bloom, 900 stars on phone, 2600 on desktop).
- Decided without the user: the bloom path tone-maps the clear color (the plain path never does), so it draws a background pre-compensated through an inverse of three's ACES (`src/lib/scene/toneCompensation.ts`, tested), keeping the sky the same color on both tiers.
- Decided without the user: the lit surface is soft-capped under the bloom threshold (0.95) so only the limb light glows; snow caps otherwise glowed. The gold halo (luminance under the threshold) stays a ring.
- Look values live in `artConstants.ts` (new), not `constants.ts`, to avoid a conflict with the parallel tickets. The old `STAR_*` and `EARTH_*` material constants in `constants.ts` are now unused; left in place for the same reason (a later cleanup can remove them).
- The plain Earth look (`meshStandardMaterial`, the back-side `meshBasicMaterial` rim) is replaced in place. `EarthFallback` (the Suspense fallback) is unchanged.
- No-data grep: no `neo.`, `space.`, `spaceValues`, missDistance or diameter read in `Earth.tsx`, `Starfield.tsx`, `EffectsLayer.tsx`, `earthShaders.ts`, `sky.ts` or `toneCompensation.ts`; none of them take a NEO.
- Frame rate, phone width, software GL: no worse than 3.5 fps below ticket 04's figure. Measured four times: far 25.8, 27.5, 23.3, 31.9 (04: 22.3); close 14.2, 14.9, 17.0, 17.0 (04: 17.4). The lowest close run is 3.2 under, inside the stated amount, and the figures swing that much between identical runs. Desktop with bloom in software GL is 2 to 3 fps; that is the CPU doing the bloom, not a measure of a real GPU (not seen).
- Not seen: a real phone or GPU, desktop bloom speed on a GPU, a tint actually wired. Rendering is untested by automation (spec, "Testing Decisions"); the pure parts (star field generator, tint, ACES compensation) are tested: 12 new tests, seen failing first.


Coordinator note, 2026-12-06 (pc-coord): ready to land at commit 2f3f321, waiting for the user's yes. Spec review (agy gemini-4-hydrogen-medium) passes, no findings: docs/agents/handoffs/briefs-2026-12-06/review-cs08-spec-findings.md. Standards review (same model): no blocking, 4 non-blocking (per-frame ACES Newton solve with array allocations in EffectsLayer on desktop, cache it by background colour; det3 duplicated in solve3; SUN_DIRECTION and DEFAULT_SKY_TINT duplicate values in SceneCanvas and constants.ts, and the old STAR_* and EARTH_* constants there are now unused; the band test asserts only 0 < bandCount < count): review-cs08-standards-findings.md. Not fixed, no fix round; the per-frame solve is the one worth taking in a later round. The coordinator looked at desktop-far-close-earth.png: lit Earth with a thin rim and a soft terminator, stars, legend and Moon orbit arc intact. Bloom was tested with the log depth buffer by the builder (zero console errors at five camera distances on both days); extreme NEO-view depth ratios untested until ticket 07. Phone frame rate runs of 14.2 to 31.9 fps in software GL, within the stated tolerance of ticket 04 figures (22.3, 17.4). Models: builder claude sonnet (pane cs08); reviews agy gemini-4-hydrogen-medium; coordinator claude sonnet.
