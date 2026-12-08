# 17: Rocks, sunlight and the light pulse at the prototype's quality

Parent spec: [../spec.md](../spec.md) (Slice 5, Slice 6's pulse, Slice 7; `docs/VISION.md` principles 2, 4 and 5). Source: [`docs/agents/wiki/prototype-gap-list-2026-12-06.md`](../../../agents/wiki/prototype-gap-list-2026-12-06.md), "Specified, built weaker than the prototype" items 3, 4 and 5. Follows ticket 09 (the rock) and ticket 06 (the pulse).

## What to build

The user's words, 2026-12-06, about 20:30 EST, looking at the dev build of `master`: "not all tickets have landed of course but i consider this a small regression when compared for our prototypes". Asked at 20:36 EST about the four tickets proposed from the gap list, about 20:39 EST: "yes write all four on opus builders". This is the fourth of the four.

The audience is a kid or a layman standing beside a NEO (ticket 07's view): the rock should look like a real, cratered rock in hard sunlight, with a dark side, so the moment feels like being in space. The shape, craters, colors and light are invented and stay tagged `drawn`; no number changes.

**What is true now** (`master` at `85e30c7`).

- `rockGeometry.ts` (ticket 09): a three.js icosahedron (detail 3 on desktop, 1 on phones; the Potentially hazardous rock a dodecahedron, detail 1 or 0), displaced by three sine layers (amplitudes 0.2, 0.075 and 0.03; 0.2, 0.03 and 0.01 for the hazardous one), no craters, grey vertex shades 0.42 to 0.95, every vertex within 0.6 to 1.3 of the true radius. `RockyNeo.tsx` draws it with `flatShading` and an emissive floor (`(0.22 + 0.43 * emphasis) * glow + 0.12`), so its shadow side never goes dark. Ticket 09's builder: "the rock reads pale under today's lights".
- The lights, in `SceneCanvas.tsx`: ambient 1.05, hemisphere 0.75, key 2.6 from `[16, 12, 26]` (the same vector as Earth's shader sun, `SUN_DIRECTION` in `earthShaders.ts`), fill 0.65 (`constants.ts`). Flat light with no dark side, everywhere, the NEO view included. Earth's shader ignores these lights.
- Ticket 06's pulse, as its ticket text specifies it: "a thin, faint expanding ring at the camera's travel distance" (spec Slice 6: "a faint line not a flash"). So the pulse is faint by design; 06 is being built now and how it looks as built was not seen when this was cut. The gap list: prototype B's broad glowing wavefront was its most striking frame.

**What the prototype did** (read with `git show prototype-scale:<path>`, never check the branch out in the shared checkout; to see it run, use a separate worktree of `prototype-scale`):

- **Rock** (`src/components/Scene/prototype-scale/VariantC.tsx`, `HeroAsteroid`): an indexed `SphereGeometry(1.38, 96, 72)` with smooth normals; a seeded triaxial stretch (x 0.88 to 1.26, y 0.68 to 1.00, z 0.80 to 1.18); four layers at frequencies about 2.5, 6, 13.5 and 25 with amplitudes 0.15, 0.042, 0.018 and 0.008; ten seeded craters, each 0.14 to 0.40 rad across and 0.045 to 0.13 deep, a bowl `(1 - t²) * depth` and a raised rim `sin(...) * 0.26 * depth` out to 1.25 crater radii; vertex colors from height between dark `#3f434a`, mid `#787c84` and light `#aaafb7` (Potentially hazardous warmer: `#52483b`, `#948168`, `#c7b08e`), crater floors darkened by half; `meshStandardMaterial` roughness 0.94, metalness 0.07, no emissive; spin 0.095 rad/s about y and 0.032 about x, none under reduced motion.
- **Light** (`VariantC.tsx`, the `Canvas`): ambient 0.07 `#6b84a6`; the sun, directional 3.6 `#fffaf0` from `(0.82, 0.34, 0.46)`; a faint fill 0.22 `#466899` from `(-12, -6, -10)`.
- **Pulse** (`src/components/Scene/prototype-scale/VariantB.tsx`, `PULSE_FRAG`): a plane in the orbital plane, additive blending, depth write off; a bright leading edge `exp(-(d * 2.2)²) * 0.92` and a soft glow trailing inward `smoothstep(3.8, 0, d) * 0.34` (in its chart units, 4.6 per lunar distance), color from `(0.38, 0.76, 1.0)` to `(0.90, 0.97, 1.0)` at the edge, fading past the chart's edge. Calm: no flash, no change in brightness over time.

**What to build.**

- **The rock**: rebuild `buildRockGeometry` to prototype C's recipe (a smooth indexed sphere, the four layers, seeded craters with rims, height-based colors with darker crater floors), seeded from `shapeSeed` as now, keeping 09's bound (every vertex within 0.6 to 1.3 of the true radius) and its phone tier (fewer segments, craters kept). The Potentially hazardous rock stays distinct and calm: the warmer palette, plus a shape trait of your choice (for example fewer, larger craters or blockier facets), stated. `RockyNeo.tsx`: smooth shading, roughness about 0.94, and no emissive floor at a NEO view so the shadow side is dark (a small one elsewhere, if the marker-sized mesh needs it, is your choice). Every NEO mounts a rock: measure the build time for a 20-NEO day on desktop and phone width and build lazily if it is slow.
- **The light at a NEO view**: move the lights into a new `SceneLights.tsx`. Away from a NEO view, they stay as now. While the Scene state's `neoViewTarget` is set, they blend (over the move in; a cut under reduced motion) to a NEO-view rig: dim ambient (about 0.07), no hemisphere, the sun strong (about 3.6) from `SUN_DIRECTION` so the rock and Earth are lit from the same side, a faint cool fill (about 0.22) from behind. If ticket 07 added lights of its own in `NeoViewLayer.tsx`, move them here (that part only) and say so.
- ~~**The pulse**: if 06 as landed draws a thin, faint line (as its ticket asks), give it prototype B's look in true proportion: a bright leading edge with a soft glow trailing inward, calm blue-white, additive, never flashing and never changing brightness over time; widths in screen pixels or as a share of the pulse's radius (your choice, stated, so it reads at every distance). Reduced motion keeps 06's rule: no pulse. If 06 already built a glowing wavefront, leave it and say so.~~

- ~~Decided by the user's yes (2026-12-06, about 20:39 EST, "yes write all four on opus builders", to a brief that said "a broader, glowing light pulse if 06 as built is faint"): the pulse changes from the spec's "faint line not a flash" to a soft glow. It must still never flash or pulse in brightness (principle 4).~~
- Moved (2026-12-07, the chief of staff): the pulse, that is the two struck items above, the struck pulse parts of the first and second checkboxes and of "Removes" below, is no longer part of this ticket. It went to the guided tour's light moment (spec being drafted at `docs/plans/guided-tour/spec.md`). Why: the user said "yes to all three reversals", one being that the camera stays still during the light run ([wiki](../../../agents/wiki/guided-tour-2026-12-07.md)), and the spec review (B1) found the pulse cannot be seen travelling with the camera as it is.

**Blocked by:** 06, 07. (07 builds the NEO view this ticket lights; 06 builds the pulse.)

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser and a person's eye; the look is judgment.

**Removes:** The flat-shaded icosahedron and dodecahedron rock and its emissive floor at a NEO view; the flat light at a NEO view; ~~a thin faint pulse line, if that is what 06 built~~ (moved, see above).

**Size:** M.

**Status:** ready-for-agent

Builder: the Assignment's `claude` `opus` builder row, at the user's word (wiki/opus-builders-for-larger-tickets.md).

Files you own: `src/components/Scene/rockGeometry.ts` and its test, `RockyNeo.tsx`, a new `SceneLights.tsx` with a pure helper for the rig and its test, `SceneCanvas.tsx` (replacing the four light elements with `SceneLights` only), `constants.ts` (the light constants only), the pulse's look wherever 06 put it (in `RulerLayer.tsx` or a file of its own: the pulse only), and `NeoViewLayer.tsx` (moving any lights 07 added there, only). Do not edit `NeoObject.tsx`, `Earth.tsx`, `earthShaders.ts`, `track.ts`, `space.ts`, `MoonOrbitRing.tsx`, `TrackLayer.tsx` (ticket 15's), `EarthPip.tsx` or the labels layer (ticket 14's, which may own the placement of 06's light-time labels in `RulerLayer.tsx`), or any HUD file (ticket 16's).

- [ ] Tests first, seen failing: `rockGeometry.test.ts` keeps 09's (same id same rock, different ids differ, the 0.6 to 1.3 bound, fewer faces on phones) and adds: the rock has craters (a pure crater profile: the full depth at the center, a raised rim just outside the crater radius, nothing beyond 1.25 radii; and some vertices of a built rock inside a crater bowl); normals are smooth (no two vertices at one position with different normals); the Potentially hazardous rock's colors are warmer than the other's and its stated shape trait holds. The light rig helper returns the overview rig without a NEO view, the NEO-view rig with one, and blends between. ~~If the pulse changes: a pure profile (brightest at the radius, a soft trail inward, nothing outside, never above a cap).~~ (moved, see above)
- [ ] Runtime check, screenshots at a NEO view of the far day's nearest NEO, the close day's nearest and a Potentially hazardous one (`fx-far-2` or `fx-close-3`), at 1280 by 800 and 390 by 844: craters and ridges visible, a lit side and a dark side, the lit side facing the same way as Earth's day side, not pale, the hazardous rock distinct and calm. ~~The ruler running at 20x on both days: the pulse visible as a soft glow at the Today stop and mid-travel, no flash.~~ (moved, see above) Before-and-after pairs from `master`. The builder says what was not seen.
- [ ] Reduced motion: the rock does not spin, the lights cut, ~~no pulse~~ (moved, see above) (how you checked).
- [ ] The rock build time for a 20-NEO day, desktop and phone width, reported.
- [ ] `./wf check` passes.

## Comments

- 2026-12-06 (20:47 EST): cut by a subagent of the chief of staff from the gap list and the user's words above, after reading `VariantC.tsx` and `VariantB.tsx` on `prototype-scale`, `rockGeometry.ts`, `RockyNeo.tsx`, `NeoObject.tsx`, `SceneCanvas.tsx`, `constants.ts` and tickets 06, 07 and 09. What was found on 06: its ticket text asks for a "thin, faint" pulse, so the gap list's "faint" is what 06 is specified to build, not a defect in its build; 06 has not landed, so its look was not seen. Prototype C's two-disc picture and its named nearest-to-farthest list (gap list item 6) are not in this ticket.
- 2026-12-07 (about 19:24 EST, the user, after a preview of 15, 16 and 17 merged): "I think the light speed thing doesn't show the light actually traveling around to the points of the rings that we have, like the moon's orbit and stuff." See [the wiki page](../../../agents/wiki/hud-at-the-right-moment-2026-12-07.md) and ticket 06.
- 2026-12-07 (about 21:00 EST, the chief of staff, seventeenth session): decided for fix round 6 (`docs/agents/handoffs/briefs-2026-12-07/fix-cs17-6.md`): the sun comes from `SUN_DIRECTION`, as the requirement above is written (spec review B4). The camera-relative substitute light and its opposing fill are removed, the builder's "Decided without the user" line on it is withdrawn, and a shot of Earth's day side from a NEO view is added. Not a question for the user.
