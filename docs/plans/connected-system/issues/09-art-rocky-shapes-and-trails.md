# 09: Art: rocky NEO shapes and trails

Parent spec: [../spec.md](../spec.md) (Slice 7, including trails; Slice 1's invented values; Slice 10). Held addition 12 in [../../scene-rebuild/amped.md](../../scene-rebuild/amped.md) (the user said yes to rocky shapes and trails, spec question 5, 2026-12-06).

## What to build

Each NEO looks like a rock up close and carries a trail, on the true-proportion Scene from ticket 04. The shapes and trails are invented and say so; no number changes. The user wants trails, against the spec's first recommendation, "with a disclaimer about the trails" and confirmed as "Trails are drawn, length exaggerated": trails carry the `drawn` tag and the legend says in plain words that a trail's length is stretched so it can be seen.

- **Rocky shapes**: each NEO is a faceted rocky silhouette sculpted from a stable hash of its NASA id (deterministic: the same id gives the same rock on every visit and device of the same tier), used where the true mesh shows (the near view and any camera close enough that the marker gives way to the mesh, ticket 04). Relative size comes from the NEO's true radius. The Potentially hazardous variant keeps its distinct silhouette (as the current hazardous shape does) and the gold halo stays on the marker only: never menacing, no red, no pulsing. The throwaway prototype's `HeroAsteroid` (branch `prototype-scale`, never merged) is the reference for the look; write your own. Phones get a low-subdivision mesh.
- **Trails**: a short, thin, soft line behind the NEO along its invented direction of motion, tagged `drawn`. Its length is a screen-space length that is monotonic in the NEO's NASA relative speed between a floor and a cap (defaults 24 and 64 CSS pixels, named constants, tuned by eye), so a faster NEO has a longer trail; it is not the distance the NEO travels, and the legend says so. It is the NEO's own: it moves with the NEO and is fixed in length at any camera distance. On desktop it fades softly along its length; on phones and under reduced motion it is a static short line with no animated flow (held addition 12's own rule). The marker's pick target is unchanged (the trail is not pickable).
- **The disclaimer**: a trails line in the legend (`SceneLegend.tsx`, created by ticket 04), tagged `drawn`, in plain words, for example "Trails: drawn; a trail's length is stretched so it can be seen". The wording is one constant in a new `src/lib/scene/copy.trails.ts` with its test (non-empty, no alarm words, American spelling, mentions that the length is stretched). (The panel is not edited here; if its drawn-values line should list the trail, say so in a Comment for the chief of staff.)
- Mount the rock mesh and the trail from `NeoObject.tsx` (as new files, `RockyNeo.tsx` and `NeoTrail.tsx`).

**Blocked by:** 04.

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser and a person's eye; the look is judgment.

**Removes:** The plain icosahedron NEO mesh in `NeoObject.tsx` (replaced by the rocky one) and its world-space trail or arc, if any.

**Size:** M.

**Status:** done (2026-12-06, on branch connected-system-09, not merged)

Files you own: new `RockyNeo.tsx` and `NeoTrail.tsx` with their pure helpers and tests, `NeoObject.tsx` (mounting the mesh and the trail only), `SceneLegend.tsx` and its test (the trails line only), and `copy.trails.ts` and its test. Do not edit `Earth.tsx`, the canvas component, `space.ts`, `track.ts` or `copy.ts`.

- [x] Tests first: the rock generator is deterministic for an id, differs for different ids, keeps its vertices inside a stated bound of the true radius (so the silhouette stays a rock of that size) and has fewer faces at the phone tier; the trail length function is never below the floor, never above the cap, never shorter for a faster NEO, and finite for zero and very large speeds; `copy.trails.ts` and the legend's trails line (present, tagged `drawn`), seen failing first.
- [x] Runtime check, screenshots of both fixture days at the Today stop and at a near camera, desktop and phone width and reduced motion: rocks differ by NEO, the hazardous one reads distinct without menace, trails visible and short, the legend's trails line present, phone and reduced motion trails static. The builder says what was not seen.
- [x] A trail never reads as a prediction (a short line, no arc to Earth, no destination), checked by eye and stated; the legend says its length is stretched.
- [x] The marker pick target and the pixel floor from ticket 04 are unchanged (the existing tests pass without an assertion weakened).
- [x] `./wf check` passes.

## Comments

- Decided without the user (2026-12-06, at cutting): trails are a short fixed-screen-length line along the invented direction of motion, and on phones and at reduced motion a static line instead of none. The user chose "Trails are drawn, length exaggerated" and had not said what happens on phones; the static line is held addition 12's own phone rule. Dropping trails on phones is a one-line change. (confirmed by the user 2026-12-06)
- Built (builder, 2026-12-06): `rockGeometry.ts` (seeded rock from `shapeSeed`; vertices clamped to 0.6 to 1.3 of true radius; icosahedron detail 3 desktop / 1 phone, hazardous dodecahedron detail 1 / 0), `RockyNeo.tsx`, `trailGeometry.ts` (24 to 64 px from relative speed; direction from the seed, always perpendicular to the Earth line), `NeoTrail.tsx` (fixed screen length, `raycast` disabled, no animation in any tier; fade texture on desktop only), `copy.trails.ts`, the trails line in `SceneLegend.tsx`, mounting in `NeoObject.tsx`. Ticket 04's marker, pixel floor and pick target code is untouched; its tests pass unchanged.
- Removed: `buildNeoGeometry` (the plain icosahedron and dodecahedron) in `NeoObject.tsx`. There was no world-space trail or arc.
- Decided without the user: a trail's direction is always sideways to the Earth line, so it never points at or away from Earth. Its helper is in `trailGeometry.ts` because I do not own `space.ts`.
- Decided without the user: desktop trails fade by a static gradient; "no animated flow" holds in every tier because nothing animates.
- For the chief of staff: (1) `MOON_ORBIT_LABEL` in `src/lib/neo/overlay.ts` still reads "to scale of nothing else", wrong beside the true-proportion line; (2) `SCENE_LEGEND_DRAWN` there is unused; (3) the panel's drawn-values line could list the trail; (4) at the shipped near plane (0.05) no real NEO mesh outgrows its marker, so rocks show only when a later camera (ticket 06) lowers `near`; (5) the rock reads pale under today's lights, tune by eye once a near view exists.
- Runtime check: `docs/plans/connected-system/runtime-checks/2026-12-06-ticket-09/` (README says what was not seen).


Coordinator note, 2026-12-06 (pc-coord): ready to land at commit c29281e, waiting for the user's yes. Spec review (agy gemini-4-hydrogen-medium): see docs/agents/handoffs/briefs-2026-12-06/review-cs09-spec-findings.md, no blocking finding. Standards review (same model): no blocking, 3 non-blocking (createFade texture built per NEO and duplicates markerTextures.ts; pxToScale formula duplicated in NeoTrail and NeoObject; unnamed tuning constants in rockGeometry.ts, RockyNeo.tsx and NeoTrail.tsx): review-cs09-standards-findings.md. Not fixed, no fix round. The coordinator looked at desktop-far-today.png: four markers each with a short soft trail, one gold ring, Earth pip labeled, the legend shows the trails line tagged DRAWN and says the length is stretched; no trail reads as a prediction. For the user: at the shipped near plane (0.05) no real NEO mesh outgrows its marker, so users see marker plus trail only until a later camera lowers near (the builder's note 4). The rocks themselves were seen only in the builder's near shots with near lowered by hand. MOON_ORBIT_LABEL in overlay.ts is still wrong and visible in this legend. Models: builder claude sonnet (pane cs09); reviews agy gemini-4-hydrogen-medium; coordinator claude sonnet.
