# 04: Move the NASA key to the server; the page reads the day

Parent spec: [../spec.md](../spec.md).

## What to build

The page fetches the day on the server through ticket 03's module and passes plain data down. No client component calls NASA. `NEXT_PUBLIC_NASA_API_KEY` becomes the server-only `NASA_API_KEY` (the user decided the rename, 2026-12-06; the key committed at `e5fbd1b` is already rotated). The old `Summary` and `NeoList` keep working, now fed the shared type, so the key leaves the browser while the old UI is still in place. Update the names everywhere the old one appears: `.agents/workflow/config.json` (`preflight.env.required`), the README's setup lines, `docs/agents/environments.md`, and the paragraph in `docs/agents/merge-danger.md` that names `NEXT_PUBLIC_NASA_API_KEY` and `Dash.tsx`. The user's `.env.local` needs the new name: the builder tells the user (it does not edit `.env.local`).

Spec sections: Slice 2 (key, rename, wiring, rate-limit caching), Further Notes ("Workflow files touched by tickets"), `docs/agents/merge-danger.md` ("One-way doors here").

**Blocked by:** 03.

**Stops at:** 05 (a NASA failure still shows an error, until the last good day exists).

**Where:** local. The user changes `.env.local`, and a runtime check needs the real key.

**Removes:** the client fetch and `NEXT_PUBLIC_NASA_API_KEY` read in `Dash.tsx`, and the three separate NEO interfaces (`Dash.tsx`, `NeoList.tsx`, `Summary.tsx`).

**One-way door:** yes. It moves a key between client and server (merge-danger.md). Wait for the user's yes before landing, and say in the report that no host is linked, so `NASA_API_KEY` is set on a host before the first deploy that includes this ticket.

**Builder fit:** broad and risky (a one-way door, several docs). Standard row or above, with a Sonnet-class review as the Assignment says for a door.

**Size:** M.

**Status:** done (2026-12-06, on branch scene-rebuild-04, not merged)

- [x] Tests first: a test that the server module's output, as the page receives it, contains no key; and a check (test or build-output grep) that no `NEXT_PUBLIC_`-prefixed variable named for NASA is referenced anywhere in `src/`, seen failing before the change.
- [x] After `npm run build`, the client bundle under `.next/static` does not contain the key's value (the builder runs the grep and says so).
- [x] Caching: repeated page loads within a stretch of time do not each call NASA (a test with a counting fake fetch).
- [x] The old page renders the same NEOs as before from the shared type; the builder says what they saw.
- [x] The renamed variable is in the config, README, environments.md and merge-danger.md, and `./wf preflight` names `NASA_API_KEY`.
- [x] `./wf check` passes.

## Comments

- **Implementation notes (2026-12-06):**
  - Added `src/lib/neo/server.ts` (`createNeoDayLoader`, `getTodayNeoDay`, `DEFAULT_CACHE_TTL_MS = 15 * 60 * 1000`) reading `process.env.NASA_API_KEY` on the server, caching successful responses per UTC date within the TTL window, deduplicating concurrent in-flight requests, and not caching error responses.
  - Updated `src/app/page.tsx` to an `async` Server Component (`export const dynamic = "force-dynamic"`) that calls `getTodayNeoDay()` and passes plain `NeoDayResult` data to `Dashboard`.
  - Removed `"use client"`, the browser NASA fetch, `NEXT_PUBLIC_NASA_API_KEY`, and the three duplicate `NEO` interfaces from `src/components/Dashboard/Dash.tsx`, `src/components/Dashboard/Summary.tsx`, and `src/components/Dashboard/NeoList.tsx`; all three now use `Neo` / `NeoDayResult` from `@/lib/neo/types`.
  - Updated `.agents/workflow/config.json` (`preflight.env.required`), `README.md`, `docs/agents/environments.md`, and `docs/agents/merge-danger.md` from `NEXT_PUBLIC_NASA_API_KEY` to `NASA_API_KEY`.
  - Added `src/lib/neo/server.test.ts` (6 tests) and the `NEXT_PUBLIC_` NASA source-scan test in `src/lib/neo/secret-check.test.ts`; both failed before the change and pass after (4 test files, 22 tests).
  - Bundle check after `npm run build`: `.next/static` (23 files) and `.next/server/app` (44 files) both returned 0 matches for the configured key value and 0 matches for `NEXT_PUBLIC_NASA`.
  - Runtime check (`next start -p 3044`, `GET /`): HTTP 200, live data from NASA NeoWs for `2026-12-06` via `NASA_API_KEY`, 4 NEOs rendered (`(2011 QE38)`, `(2013 XF4)`, `(2014 WZ200)`, `(2017 VZ13)`), 0 Potentially Hazardous, Closest Approach `40,223,011.642 km`, 0 key hits in HTML.
  - Decided without the user: used `export const dynamic = "force-dynamic"` on `src/app/page.tsx` paired with a 15-minute in-memory TTL cache in `src/lib/neo/server.ts` (keyed by UTC date, with in-flight deduplication) so builds succeed offline without `.env.local`, repeated page loads share one NASA call, and UTC midnight rollover never serves yesterday's data as today's.
- **Fix round (2026-12-06):**
  - Added `server-only` (`0.0.1`) to `package.json` / `package-lock.json` and `import "server-only";` at the top of `src/lib/neo/server.ts`. Per Next.js documentation (https://nextjs.org/docs/app/getting-started/server-and-client-components, "Preventing environment poisoning"), importing `server-only` causes Next.js to fail the build if any Client Component imports that module (directly or transitively).
  - Aliased `"server-only"` to `node_modules/server-only/empty.js` in `vitest.config.mts` so `src/lib/neo/server.test.ts` continues running unchanged without weakening assertions.
  - Guard proof: temporarily imported `@/lib/neo/server` from a throwaway `"use client"` component (`src/components/Dashboard/_ThrowawayClientGuardCheck.tsx`) and ran `next build`. Turbopack failed with:
    - `./src/lib/neo/server.ts:1:1` — `Error: You're importing a module that depends on "server-only" into a React Client Component module. This API is only available in Server Components but one of its parents is marked with "use client", so this module is also a Client Component.`
    - `./src/lib/neo/server.ts:1:1` — `Error: 'server-only' cannot be imported from a Client Component module`
  - Removed the throwaway file and temporary import before running `./wf check` and the final bundle check.
