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

**Status:** ready-for-agent

Files you own: `Earth.tsx` (shaders and look), `Starfield.tsx`, the effects layer file (the stub from ticket 04), and any new file for the shaders or the bloom. Do not edit `NeoObject.tsx`, the canvas component (the effects layer is already mounted), `space.ts`, `track.ts` or any `copy` file.

- [ ] Tests first: where something is pure, test it (the star field generator is deterministic for a seed, stays inside its band, and its phone count is lower than desktop's; the tint function returns today's default with no tint), seen failing first. Rendering stays untested by automation (spec, "Testing Decisions"); say so.
- [ ] Runtime check, screenshots of both fixture days at the Today stop and close to Earth, desktop and phone width: the atmosphere, the day and night edge, the stars; bloom present on desktop and absent on phone width and at reduced motion; no z-fighting or hiding behind objects with the log-depth chunks. The builder says what was not seen.
- [ ] Frame rate on the phone-width emulation is no worse than ticket 04's reported figure by more than a stated amount, and the report gives both numbers.
- [ ] No data-driven value changes (a grep that no file under the layer reads a NEO value other than for a color it was passed).
- [ ] `./wf check` passes.

## Comments
