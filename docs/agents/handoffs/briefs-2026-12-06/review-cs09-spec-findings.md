# Spec Review: connected-system-09 (c29281e vs 0c95dac)

Ticket: `docs/plans/connected-system/issues/09-art-rocky-shapes-and-trails.md`
Spec: `docs/plans/connected-system/spec.md` (Slice 1, Slice 7, Slice 10)
Vision: `docs/VISION.md` (Principle 2: data drives the scene; art never changes a value)
Checks: `./wf check` passed on `c29281e` (224 tests, quoted from brief; not rerun).
Screenshots: `docs/plans/connected-system/runtime-checks/2026-12-06-ticket-09/shots/*.png` were not viewed (`git show connected-system-09:<path>` is binary).

## Verdict

**No blocking findings.** All requirements of ticket 09, Slice 7, Slice 1, Slice 10, and Vision Principle 2 are satisfied.

## Item-by-item check

### 1. Rocky shapes
- **Deterministic from a stable hash of the NASA id:** `NeoObject.tsx` passes `invented.shapeSeed` and `invented.shapeScale` (derived from `hashId(id)` in `src/lib/scene/space.ts`) to `RockyNeo.tsx`, which calls `buildRockGeometry` (`src/components/Scene/rockGeometry.ts`) using `createSeededPrng(input.shapeSeed)`.
- **Differs across ids:** Different ids yield different `shapeSeed` and `shapeScale`, producing different displacement phases and vertex positions. Verified by `rockGeometry.test.ts` ("differs for different ids").
- **Vertices inside stated bound of true radius:** `buildRockGeometry` builds at radius 1 and clamps every vertex length to `[ROCK_RADIUS_MIN, ROCK_RADIUS_MAX]` (`[0.6, 1.3]`); `RockyNeo.tsx` sets `scale={radius}` (the NEO's true radius in Earth radii). Verified by `rockGeometry.test.ts` across 5 ids, both silhouettes, and both tiers.
- **Fewer faces at phone tier:** `ROUNDED_DETAIL` uses `{ desktop: 3, phone: 1 }` (320 vs 80 triangles) and `HAZARDOUS_DETAIL` uses `{ desktop: 1, phone: 0 }` (144 vs 36 triangles). Verified by `rockGeometry.test.ts`.
- **Relative size from true radius:** `RockyNeo.tsx` scales the mesh by `radius` (`space.radius`).
- **Hazardous variant silhouette, gold halo, no red, no pulsing:** `isPotentiallyHazardous` selects `DodecahedronGeometry` with smaller medium/fine displacement (`0.03` / `0.01` vs `0.075` / `0.03`) to preserve flat pentagonal facets. It uses `SCENE_COLORS.neoHazardous` (`#ebd8b5`) and `SCENE_COLORS.neoHazardousEmissive` (`#c99b52`) with no red and no pulsing. The gold halo (`neo-halo-${neo.id}`) remains a screen-space `<sprite>` on the marker only in `NeoObject.tsx`.

### 2. Trails
- **Short, thin, soft line behind NEO along invented direction:** `NeoTrail.tsx` renders a camera-facing ribbon (`TRAIL_WIDTH_PX = 1.5`, `TRAIL_OPACITY = 0.55`, `TRAIL_GAP_PX = 6` behind center) along `-direction` where `direction = trailDirection(invented.shapeSeed, invented.direction)`.
- **Tagged `drawn`:** Tagged `drawn` in `SceneLegend.tsx`.
- **Screen-space length monotonic in NASA relative speed between floor and cap:** `trailLengthPx` (`src/components/Scene/trailGeometry.ts`) maps `relativeSpeedKmPerSec` monotonically between named constants `TRAIL_FLOOR_PX = 24` and `TRAIL_CAP_PX = 64` CSS px, never below the floor or above the cap, and stays finite for `0`, negative, `NaN`, `Infinity`, and `1e300`.
- **Fixed in length at any camera distance:** `NeoTrail.tsx` computes `worldPerPx = (2 * Math.tan(fovRad / 2) / Math.max(state.size.height, 1)) * distance` in `useFrame` and scales the ribbon by `lengthPx * worldPerPx` and `TRAIL_WIDTH_PX * worldPerPx`.
- **Moves with the NEO:** `<NeoTrail>` is mounted inside `<group ref={groupRef}>` in `NeoObject.tsx`.
- **Desktop fades; phone and reduced motion static with no animated flow:** `NeoObject.tsx` passes `fade={!tier.phone && !tier.reducedMotion}`. Desktop uses a static linear-gradient `CanvasTexture`; phone and reduced motion use an even `meshBasicMaterial` with no texture. Nothing animates in `useFrame`.
- **Not pickable:** `<mesh raycast={() => null} ...>` in `NeoTrail.tsx`.
- **Never reads as a prediction:** `trailDirection` projects a seeded random vector perpendicular to `radial` (the Earth-NEO line), so trails never point toward or away from Earth, have no arc, and have no destination.

### 3. Legend trails line
- `SceneLegend.tsx` renders `TRAILS_LEGEND` with `<TagBadge tag="drawn" />`.
- `src/lib/scene/copy.trails.ts` exports one constant: `"Trails are drawn behind each rock; a trail's length is stretched so it can be seen"`.
- `src/lib/scene/copy.trails.test.ts` checks non-empty, presence of `drawn` and `stretched`, absence of path/orbit/prediction words, absence of alarm words, and American spelling.
- `SceneLegend.test.tsx` checks that `TRAILS_LEGEND` is rendered and tagged `>drawn<`.

### 4. `NeoObject.tsx`, ticket 04 invariants, and file ownership
- `NeoObject.tsx` removes `buildNeoGeometry` (the plain icosahedron/dodecahedron mesh) and only mounts `<RockyNeo>` and `<NeoTrail>` (plus `useSceneTier` and `trailDirection`).
- Ticket 04's marker (`neo-marker-${neo.id}`), pixel floor (`markerSizePx`), pick target (`neo-hit-${neo.id}` with `NEO_MIN_PICK_PX = 24`), halo, and selection ring are unchanged.
- No existing test assertion was weakened (`SceneLegend.test.tsx` only had a new test appended).
- `Earth.tsx`, the canvas component, `space.ts`, `track.ts`, and `copy.ts` are untouched. (The branch also updates `docs/plans/connected-system/spec.md` row 09 status to `done` and adds the ticket 09 runtime check files.)

### 5. Tests
- `rockGeometry.test.ts`, `trailGeometry.test.ts`, `copy.trails.test.ts`, and `SceneLegend.test.tsx` all exist, assert the requirements listed in the ticket, and would fail before the change (`rockGeometry.ts`, `trailGeometry.ts`, `copy.trails.ts` were new, and `SceneLegend.tsx` lacked the trails line).

### 6. Judgment calls
- **Rocks invisible at shipped `CAMERA_NEAR = 0.05`:** Yes, this satisfies ticket 09's `"used where the true mesh shows"`. `RockyNeo` is mounted on `bodyRef` and shown whenever `sizePx > baseMarkerPx`. `CAMERA_NEAR` (`0.05` in `constants.ts`) and the camera pose belong to ticket 04 / 07, not ticket 09, and ticket 07 ("The view from a NEO") is where the camera approaches a NEO and adjusts `near` / viewing scale. This does **not** need to go to the user; it is an expected intermediate state until ticket 07 lands (and is already noted for the chief of staff).
- **`Decided without the user:` lines in ticket comments:**
  1. Static line on phones/reduced motion — already confirmed by the user on 2026-12-06.
  2. Trail direction always perpendicular to the Earth line (helper in `trailGeometry.ts` to respect file ownership) — directly implements the spec's "never reads as a prediction" guardrail; does not need to go to the user.
  3. Desktop trails fade via static gradient; no animated flow in any tier — directly matches the ticket; does not need to go to the user.
