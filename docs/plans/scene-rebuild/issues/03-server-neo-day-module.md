# 03: Server NEO-day module with one shared NEO type

Parent spec: [../spec.md](../spec.md).

## What to build

A server-side module that asks NASA's NeoWs feed for the current UTC calendar date (explicit start and end date, not `/feed/today`), validates the response at the edge, and returns a **day**: the date it is for, the normalised NEOs, how many NEOs it dropped, and where it came from (`live` for now; ticket 05 adds the fallbacks). Its HTTP fetch, clock and key are arguments, so tests supply them. It is not wired to the page yet (ticket 04 does that).

The normalised NEO is the one shared type: id, name, NASA JPL URL, Potentially hazardous flag, estimated diameter min and max in metres, relative speed in km/s, Miss distance in km and in lunar distances, and the Close approach date plus its exact UTC time (nullable). Everything is a number, parsed once. The Close approach entry is chosen by the requested date, never `[0]`. A NEO with no usable Close approach for the day is dropped and counted. Drop `detailed=true`.

**This ticket confirms the NeoWs fields against a real response** (Assumptions 2, 3, 4, 12): `miss_distance.lunar`, `relative_velocity` units, and above all `epoch_date_close_approach` and `close_approach_date_full`, which ticket 14 (the 24-hour scrubber) depends on. It commits a trimmed real response as a fixture with `links` removed or checked for the API key, and records the exact field shape in the ticket's Comments. If `lunar` is absent, derive it from kilometres with the Moon's mean distance (about 384,400 km), written down once.

Spec sections: Slice 2 (all but the key rename and wiring), Testing Decisions (seam 1, fixtures), Assumptions 2, 3, 4, 12.

**Blocked by:** 01.

**Stops at:** 04 (the key is still in the browser until the page reads this module).

**Where:** local. A real NeoWs response needs the key in `.env.local`.

**Removes:** Nothing (the three NEO interfaces go in 04, when the old UI switches to the shared type).

**One-way door:** no, as long as no key is committed: the fixture must not contain it (`docs/agents/merge-danger.md`, "A secret in a commit").

**Builder fit:** broad enough to want a Standard row: judgment about NASA's data shape, not just exact steps.

**Size:** M.

**Status:** done (2026-12-06, on branch scene-rebuild-03, not merged)

- [x] Tests first: the seam-1 tests against a fake fetch, fixed clock and the committed fixture, seen failing before the module exists. Cases: good response gives the normalised NEOs for the clock's UTC date; numbers are numbers; the Close approach timestamp parses when present and is `null` when absent; a NEO with no usable approach for the day is dropped and counted; a zero-NEO day is a valid `live` day; the date asked for is the clock's UTC date when local midnight differs; the key is passed to NASA and appears in no returned value; a malformed body is a returned error value, not a thrown exception.
- [x] The fixture is a trimmed real NeoWs response with no API key in it; a test or pre-commit check fails if a committed file contains the key's value (builder's choice).
- [x] The Comments record the confirmed field names for Close approach time, lunar distance and speed.
- [x] `./wf check` passes.

## Comments

- **Confirmed NeoWs response fields (real response for UTC date `2026-12-06`, `GET /neo/rest/v1/feed?start_date=2026-12-06&end_date=2026-12-06`, without `detailed=true`, 4 NEOs):**
  - Top-level keys: `element_count` (number), `links` (object containing `api_key` in URLs — stripped from fixture), `near_earth_objects` (object keyed by `"YYYY-MM-DD"`).
  - Per-NEO `links` also contains `api_key` in its `self` URL — stripped from fixture.
  - `close_approach_data[]` (1 entry per NEO on this day, `orbiting_body: "Earth"`):
    - `close_approach_date`: string `"YYYY-MM-DD"`, e.g. `"2026-12-06"`.
    - `close_approach_date_full`: string `"YYYY-Mon-DD HH:MM"` (UTC, minute precision), e.g. `"2026-Dec-06 20:29"`.
    - `epoch_date_close_approach`: number (Unix epoch milliseconds UTC), e.g. `1796588940000` (`2026-12-06T20:29:00.000Z`, matching `close_approach_date_full` to the exact minute across all 4 NEOs).
    - `miss_distance`: `{ astronomical, kilometers, lunar, miles }` — all numeric strings; `miss_distance.lunar` is present (e.g. `"104.9574489715"`). Fallback `LUNAR_DISTANCE_KM = 384_400` is still kept in `src/lib/neo/day.ts` if `lunar` is ever omitted.
    - `relative_velocity`: `{ kilometers_per_second, kilometers_per_hour, miles_per_hour }` — all numeric strings; `kilometers_per_second` is present (e.g. `"15.3607899611"`), with `kilometers_per_hour / 3600` fallback if omitted.
  - `estimated_diameter.meters`: `{ estimated_diameter_min: number, estimated_diameter_max: number }`.
- **Fixture provenance:** Fetched `GET https://api.nasa.gov/neo/rest/v1/feed?start_date=2026-12-06&end_date=2026-12-06&api_key=<key>` at `2026-12-06T12:01:40Z` (HTTP 200, 4 NEOs); trimmed top-level `links`, per-NEO `links` (both contained the API key), and the unused `estimated_diameter` units (`kilometers`, `miles`, `feet`), keeping all 4 NEOs with `estimated_diameter.meters` and `close_approach_data` intact.
- **Implementation notes:**
  - Shared types live in `src/lib/neo/types.ts` (`Neo`, `NeoDay`, `NeoDaySource`, `NeoDayError`, `NeoDayResult`).
  - Server NEO-day module lives in `src/lib/neo/day.ts` (`fetchNeoDay`, `formatUtcDate`, `LUNAR_DISTANCE_KM`).
  - Trimmed, sanitized real fixture lives in `src/lib/neo/__fixtures__/neows-2026-12-06.json` (`links` removed at both top-level and per-NEO levels).
  - Seam-1 tests live in `src/lib/neo/day.test.ts` and secret-hygiene checks live in `src/lib/neo/secret-check.test.ts`. Note: the key-value scan in `secret-check.test.ts` only protects a checkout that has a key configured in `.env.local` or the environment (its `api_key=` and `"links"` fixture assertions always run).
  - Kept the `orbiting_body === "Earth"` preference when selecting among multiple Close approach entries on the requested date (covered by test in `day.test.ts`), because NASA's `close_approach_data` identifies the target body via `orbiting_body` and this Earth-centred Scene displays Earth close approaches.
  - `closeApproachEpochMs` is set to `null` (while keeping the NEO) unless `epoch_date_close_approach` falls on the requested UTC date and, when `close_approach_date_full` is also present, agrees with it to the UTC minute.
  - Decided without the user: represented Close approach UTC time as `closeApproachEpochMs: number | null` (Unix epoch milliseconds UTC, matching NASA's `epoch_date_close_approach` and falling back to parsing `close_approach_date_full` when epoch is absent) so every numeric measurement is a parsed `number`, JSON-serializable across the RSC boundary, and directly usable in ticket 14's timeline math.
  - Decided without the user: used hand-written TypeScript type guards for edge validation instead of adding a schema library dependency (keeping `package.json` and `package-lock.json` untouched while ticket 02 runs in parallel).
