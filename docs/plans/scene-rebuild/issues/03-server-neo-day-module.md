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

**Status:** ready-for-agent

- [ ] Tests first: the seam-1 tests against a fake fetch, fixed clock and the committed fixture, seen failing before the module exists. Cases: good response gives the normalised NEOs for the clock's UTC date; numbers are numbers; the Close approach timestamp parses when present and is `null` when absent; a NEO with no usable approach for the day is dropped and counted; a zero-NEO day is a valid `live` day; the date asked for is the clock's UTC date when local midnight differs; the key is passed to NASA and appears in no returned value; a malformed body is a returned error value, not a thrown exception.
- [ ] The fixture is a trimmed real NeoWs response with no API key in it; a test or pre-commit check fails if a committed file contains the key's value (builder's choice).
- [ ] The Comments record the confirmed field names for Close approach time, lunar distance and speed.
- [ ] `./wf check` passes.

## Comments
