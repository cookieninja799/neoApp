# 05: Last good day, labelled

Parent spec: [../spec.md](../spec.md).

## What to build

When NASA's feed fails, returns a malformed body or times out (a few seconds), the module returns the best stored day instead of an error: first the last day the server fetched successfully, then one real day committed in the repo as the floor. The day's `source` says which (`live`, `last-good`, `snapshot`) and its date is the stored day's, never today's. A day with zero NEOs is a valid `live` day and is not replaced. With no stored day and no snapshot it returns a clear failure value the page renders as a plain sentence. The old page shows a calm label ("Showing <date>: NASA's feed is not available right now"; wording is the builder's), also present for assistive technology. Ticket 10 moves the label into the Scene overlay.

Spec sections: Slice 3 (all), Testing Decisions (seam 1, the fallback cases), Assumptions 8 (Next's data cache as the store: unverified; the snapshot floor is why).

**Blocked by:** 03, 04.

**Stops at:** 10 (the label sits on the old page until the overlay exists).

**Where:** local.

**Removes:** The "Error: ..." text the old dashboard shows on a failed fetch.

**One-way door:** no. The committed snapshot must carry no key (same check as ticket 03).

**Builder fit:** broad enough for a Standard row (storage behaviour on Next 16 is unverified and the builder confirms it).

**Size:** M.

**Status:** done (2026-12-06, on branch scene-rebuild-05, not merged)

- [x] Tests first, seen failing: an HTTP error, a thrown fetch, a malformed body and a timeout each return the stored day with `source` and date set to that day's; with nothing stored the snapshot is returned; with no snapshot a failure value, not an exception; a zero-NEO `live` day is not replaced.
- [x] The committed snapshot is a real, trimmed day with no API key in it.
- [x] The builder runs the page with the key made invalid and says what showed (screenshot or captured output), and says what was not shown (a fresh instance with an empty cache).
- [x] `./wf check` passes.

## Comments

- **Assumption 8 verification (Next 16.5.0 data cache as the last-good-day store):** Verified against Next 16.5.0's own bundled docs (`node_modules/next/dist/docs/app/guides/caching-without-cache-components.md`, `node_modules/next/dist/docs/app/guides/incremental-static-regeneration.md`, and `node_modules/next/dist/docs/app/api-reference/functions/fetch.md`; online equivalents: https://nextjs.org/docs/app/guides/caching-without-cache-components, https://nextjs.org/docs/app/guides/incremental-static-regeneration, https://nextjs.org/docs/app/api-reference/functions/fetch):
  - `next.config.mjs` does not enable `cacheComponents`, so Next 16 uses the previous caching model (`caching-without-cache-components.md`).
  - `src/app/page.tsx` exports `export const dynamic = 'force-dynamic'` (set in ticket 04). Per `caching-without-cache-components.md` (`#dynamic`), `force-dynamic` is equivalent to setting every `fetch()` in the route to `{ cache: 'no-store', next: { revalidate: 0 } }` and `fetchCache = 'force-no-store'`, so Next's `fetch` Data Cache does not store responses on this route.
  - Even without `force-dynamic`, `fetch.md` (`options.cache: 'force-cache'`) keys entries by full URL — which changes every UTC midnight because `start_date`/`end_date` are in the query string — so Next's `fetch` cache cannot serve yesterday's URL when today's fetch fails; and `incremental-static-regeneration.md` ("Caveats") confirms the default file-system cache is per-instance and starts empty on a fresh deployment or instance.
  - Therefore, an explicit server-side `NeoDayStore` (defaulting to an in-memory store in `src/lib/neo/server.ts`) paired with the committed repo snapshot floor (`src/lib/neo/snapshot-2026-12-06.json` via `src/lib/neo/snapshot.ts`) is used so last-good fallback works across TTL expiry and UTC midnight rollovers, and fresh instances fall back to the committed snapshot floor until their first successful fetch.
- **Implementation notes (2026-12-06):**
  - Expanded `NeoDaySource` to `"live" | "last-good" | "snapshot"` and added `"timeout"` to `NeoDayErrorCode` in `src/lib/neo/types.ts`.
  - Added `timeoutMs` (default `DEFAULT_FETCH_TIMEOUT_MS = 5_000`) with `AbortController` + timer race and extracted `parseNeoDayBody` in `src/lib/neo/day.ts`.
  - Committed the real, trimmed NeoWs day `src/lib/neo/snapshot-2026-12-06.json` (reusing the sanitized 2026-12-06 response behind ticket 03's fixture, no `links` and no API key) and `src/lib/neo/snapshot.ts` (`getSnapshotNeoDay`, `SNAPSHOT_DATE`), and extended `src/lib/neo/secret-check.test.ts` to assert no `api_key=` or `"links"` in the snapshot.
  - Added `NeoDayStore`, `createInMemoryNeoDayStore`, `store`, `snapshot`, and `timeoutMs` options to `createNeoDayLoader` in `src/lib/neo/server.ts`. Live responses (including zero-NEO days) update the store and TTL cache; failures (HTTP error, thrown fetch, malformed body, timeout, missing key) are not cached and fall back to `store.get()` (`source: "last-good"`, stored date) -> `snapshot` (`source: "snapshot"`, snapshot date) -> `{ ok: false, error }`.
  - Updated `src/components/Dashboard/Dash.tsx` to remove the `"Error: ..."` text, render a calm `role="status"` plain sentence on `{ ok: false }`, and render `<p role="status">Showing {result.day.date}: NASA's feed is not available right now.</p>` whenever `result.day.source !== "live"`.
  - Updated two existing error-path tests in `src/lib/neo/server.test.ts` to pass `snapshot: null` so they keep testing the no-fallback error path now that `createNeoDayLoader` defaults to the committed snapshot floor.
  - Runtime check (`NASA_API_KEY=INVALID_TEST_KEY_FOR_RUNTIME_CHECK ./node_modules/.bin/next start -p 3055`, `curl -sS -i http://localhost:3055/`): HTTP 200, rendered `<p role="status" ...>Showing 2026-12-06: NASA's feed is not available right now.</p>` and the 4 snapshot NEOs (`(2011 QE38)`, `(2013 XF4)`, `(2014 WZ200)`, `(2017 VZ13)`), no `"Error: ..."` text, and no key in HTML. Not shown at runtime: a live fetch followed by a later-day outage serving `source: "last-good"` from the in-memory store (covered by unit tests in `server.test.ts`), and a visual browser screenshot / screen-reader check.
  - Decided without the user: set `DEFAULT_FETCH_TIMEOUT_MS = 5_000` (5 seconds, matching "a few seconds" in the spec) and reused the sanitized 2026-12-06 real NeoWs response as `src/lib/neo/snapshot-2026-12-06.json` parsed through `parseNeoDayBody`.
- **Fix round (2026-12-06):**
  - A missing `NASA_API_KEY` is logged on the server (`console.error`, once per process via `createNeoDayLoader`'s `logError` option, naming `NASA_API_KEY` and never any value), not shown to visitors — the page still serves the fallback day under the same calm label. Added a unit test in `src/lib/neo/server.test.ts` verifying one log line for a missing key and none for an HTTP error or timeout.
  - Added a timeout test in `src/lib/neo/day.test.ts` where the HTTP response arrives and `response.json()` never resolves, verifying `code: "timeout"` within `timeoutMs` with the `AbortController` signal aborted.
