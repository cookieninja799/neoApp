import { describe, expect, it } from "vitest";
import fixture20261206 from "@/lib/neo/__fixtures__/neows-2026-12-06.json";
import {
  createInMemoryNeoDayStore,
  createNeoDayLoader,
} from "@/lib/neo/server";
import { SNAPSHOT_DATE } from "@/lib/neo/snapshot";
import type { NeoDay } from "@/lib/neo/types";

const TEST_KEY = "FAKE_SERVER_NASA_KEY_1234567890";

function makeJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("createNeoDayLoader (server page loader & cache)", () => {
  it("returns plain page data containing no API key on success or error", async () => {
    const withLinks = {
      ...structuredClone(fixture20261206),
      links: {
        self: `https://api.nasa.gov/neo/rest/v1/feed?start_date=2026-12-06&end_date=2026-12-06&api_key=${TEST_KEY}`,
      },
    };

    const loadOk = createNeoDayLoader({
      apiKey: () => TEST_KEY,
      fetchImpl: async () => makeJsonResponse(withLinks),
      now: () => new Date("2026-12-06T12:00:00.000Z"),
    });

    const okResult = await loadOk();
    expect(okResult.ok).toBe(true);
    if (!okResult.ok) return;
    expect(okResult.day.neos).toHaveLength(4);
    expect(JSON.stringify(okResult)).not.toContain(TEST_KEY);

    const loadError = createNeoDayLoader({
      apiKey: () => TEST_KEY,
      fetchImpl: async () =>
        makeJsonResponse({ error: `invalid ${TEST_KEY}` }, 403),
      now: () => new Date("2026-12-06T12:00:00.000Z"),
      snapshot: null,
    });

    const errResult = await loadError();
    expect(errResult.ok).toBe(false);
    expect(JSON.stringify(errResult)).not.toContain(TEST_KEY);
  });

  it("caches a successful day across repeated loads within the TTL window", async () => {
    let fetchCount = 0;
    let currentTimeMs = Date.parse("2026-12-06T12:00:00.000Z");

    const loadDay = createNeoDayLoader({
      ttlMs: 15 * 60 * 1000,
      apiKey: () => TEST_KEY,
      fetchImpl: async () => {
        fetchCount += 1;
        return makeJsonResponse(fixture20261206);
      },
      now: () => new Date(currentTimeMs),
    });

    const first = await loadDay();
    currentTimeMs += 5 * 60 * 1000;
    const second = await loadDay();
    currentTimeMs += 9 * 60 * 1000;
    const third = await loadDay();

    expect(fetchCount).toBe(1);
    expect(first).toEqual(second);
    expect(second).toEqual(third);
  });

  it("refetches after the TTL expires", async () => {
    let fetchCount = 0;
    let currentTimeMs = Date.parse("2026-12-06T12:00:00.000Z");

    const loadDay = createNeoDayLoader({
      ttlMs: 10 * 60 * 1000,
      apiKey: () => TEST_KEY,
      fetchImpl: async () => {
        fetchCount += 1;
        return makeJsonResponse(fixture20261206);
      },
      now: () => new Date(currentTimeMs),
    });

    await loadDay();
    currentTimeMs += 10 * 60 * 1000;
    await loadDay();

    expect(fetchCount).toBe(2);
  });

  it("refetches when the UTC calendar date rolls over even before TTL expires", async () => {
    let fetchCount = 0;
    let currentTimeMs = Date.parse("2026-12-06T23:55:00.000Z");

    const loadDay = createNeoDayLoader({
      ttlMs: 15 * 60 * 1000,
      apiKey: () => TEST_KEY,
      fetchImpl: async () => {
        fetchCount += 1;
        const date = currentTimeMs < Date.parse("2026-12-07T00:00:00.000Z")
          ? "2026-12-06"
          : "2026-12-07";
        return makeJsonResponse({
          element_count: 0,
          near_earth_objects: { [date]: [] },
        });
      },
      now: () => new Date(currentTimeMs),
    });

    const beforeMidnight = await loadDay();
    currentTimeMs = Date.parse("2026-12-07T00:02:00.000Z");
    const afterMidnight = await loadDay();

    expect(fetchCount).toBe(2);
    expect(beforeMidnight.ok && beforeMidnight.day.date).toBe("2026-12-06");
    expect(afterMidnight.ok && afterMidnight.day.date).toBe("2026-12-07");
  });

  it("deduplicates concurrent in-flight requests for the same UTC date", async () => {
    let fetchCount = 0;
    let releaseFetch!: () => void;
    const gate = new Promise<void>((resolve) => {
      releaseFetch = resolve;
    });

    const loadDay = createNeoDayLoader({
      apiKey: () => TEST_KEY,
      fetchImpl: async () => {
        fetchCount += 1;
        await gate;
        return makeJsonResponse(fixture20261206);
      },
      now: () => new Date("2026-12-06T12:00:00.000Z"),
    });

    const p1 = loadDay();
    const p2 = loadDay();
    releaseFetch();
    const [r1, r2] = await Promise.all([p1, p2]);

    expect(fetchCount).toBe(1);
    expect(r1).toEqual(r2);
  });

  it("does not cache error results so the next load can recover", async () => {
    let fetchCount = 0;

    const loadDay = createNeoDayLoader({
      ttlMs: 15 * 60 * 1000,
      apiKey: () => TEST_KEY,
      fetchImpl: async () => {
        fetchCount += 1;
        if (fetchCount === 1) {
          return new Response("upstream failure", { status: 503 });
        }
        return makeJsonResponse(fixture20261206);
      },
      now: () => new Date("2026-12-06T12:00:00.000Z"),
      snapshot: null,
    });

    const failed = await loadDay();
    const recovered = await loadDay();

    expect(fetchCount).toBe(2);
    expect(failed.ok).toBe(false);
    expect(recovered.ok).toBe(true);
  });

  describe("last good day and snapshot fallback", () => {
    const STORED_DAY: NeoDay = {
      date: "2026-12-05",
      neos: [
        {
          id: "9990001",
          name: "(2026 AB1)",
          nasaJplUrl:
            "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=9990001",
          isPotentiallyHazardous: false,
          estimatedDiameterMeters: { min: 20, max: 45 },
          relativeSpeedKmPerSec: 12.5,
          missDistanceKm: 1_922_000,
          missDistanceLunar: 5,
          closeApproachDate: "2026-12-05",
          closeApproachEpochMs: Date.UTC(2026, 11, 5, 14, 0),
        },
      ],
      droppedCount: 0,
      source: "live",
    };

    const TODAY = new Date("2026-12-07T15:00:00.000Z");

    it("returns the stored day with source last-good and the stored date on HTTP error, thrown fetch, malformed body, and timeout", async () => {
      const failureCases: Array<{
        label: string;
        fetchImpl: typeof fetch;
      }> = [
        {
          label: "HTTP error",
          fetchImpl: async () => new Response("down", { status: 503 }),
        },
        {
          label: "thrown fetch",
          fetchImpl: async () => {
            throw new Error("ECONNREFUSED");
          },
        },
        {
          label: "malformed body",
          fetchImpl: async () => new Response("not-json", { status: 200 }),
        },
        {
          label: "timeout",
          fetchImpl: () => new Promise<Response>(() => {}),
        },
      ];

      for (const failureCase of failureCases) {
        const store = createInMemoryNeoDayStore(STORED_DAY);
        const loadDay = createNeoDayLoader({
          apiKey: () => TEST_KEY,
          fetchImpl: failureCase.fetchImpl,
          now: () => TODAY,
          timeoutMs: 20,
          store,
        });

        const result = await loadDay();
        expect(result.ok, failureCase.label).toBe(true);
        if (!result.ok) continue;
        expect(result.day.source, failureCase.label).toBe("last-good");
        expect(result.day.date, failureCase.label).toBe("2026-12-05");
        expect(result.day.date, failureCase.label).not.toBe("2026-12-07");
        expect(result.day.neos, failureCase.label).toEqual(STORED_DAY.neos);
        expect(JSON.stringify(result), failureCase.label).not.toContain(
          TEST_KEY
        );
      }
    });

    it("saves a successful live day in the store and serves it as last-good when a later day fails", async () => {
      let currentTimeMs = Date.parse("2026-12-06T12:00:00.000Z");
      let shouldFail = false;

      const loadDay = createNeoDayLoader({
        apiKey: () => TEST_KEY,
        fetchImpl: async () => {
          if (shouldFail) {
            return new Response("upstream failure", { status: 500 });
          }
          return makeJsonResponse(fixture20261206);
        },
        now: () => new Date(currentTimeMs),
      });

      const live = await loadDay();
      expect(live.ok).toBe(true);
      if (!live.ok) return;
      expect(live.day.source).toBe("live");
      expect(live.day.date).toBe("2026-12-06");

      // Advance to the next UTC day and fail NASA
      currentTimeMs = Date.parse("2026-12-07T08:00:00.000Z");
      shouldFail = true;

      const fallback = await loadDay();
      expect(fallback.ok).toBe(true);
      if (!fallback.ok) return;
      expect(fallback.day.source).toBe("last-good");
      expect(fallback.day.date).toBe("2026-12-06");
      expect(fallback.day.neos).toEqual(live.day.neos);
    });

    it("falls back to the committed snapshot with source snapshot and snapshot date when nothing is stored", async () => {
      const loadDay = createNeoDayLoader({
        apiKey: () => TEST_KEY,
        fetchImpl: async () => new Response("down", { status: 503 }),
        now: () => TODAY,
        store: createInMemoryNeoDayStore(),
      });

      const result = await loadDay();
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.day.source).toBe("snapshot");
      expect(result.day.date).toBe(SNAPSHOT_DATE);
      expect(result.day.date).not.toBe("2026-12-07");
      expect(result.day.neos).toHaveLength(4);
      expect(JSON.stringify(result)).not.toContain(TEST_KEY);
    });

    it("returns a clear failure value rather than throwing when nothing is stored and no snapshot is configured", async () => {
      const loadDay = createNeoDayLoader({
        apiKey: () => TEST_KEY,
        fetchImpl: async () => {
          throw new Error("network down");
        },
        now: () => TODAY,
        store: createInMemoryNeoDayStore(),
        snapshot: null,
      });

      const result = await loadDay();
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe("network-error");
        expect(result.error.message.length).toBeGreaterThan(0);
      }
    });

    it("does not replace a zero-NEO live day with the stored day or snapshot", async () => {
      const store = createInMemoryNeoDayStore(STORED_DAY);
      const loadDay = createNeoDayLoader({
        apiKey: () => TEST_KEY,
        fetchImpl: async () =>
          makeJsonResponse({
            element_count: 0,
            near_earth_objects: { "2026-12-07": [] },
          }),
        now: () => TODAY,
        store,
      });

      const result = await loadDay();
      expect(result).toEqual({
        ok: true,
        day: {
          date: "2026-12-07",
          neos: [],
          droppedCount: 0,
          source: "live",
        },
      });
    });

    it("does not cache fallback responses so a subsequent request recovers to live", async () => {
      let attempt = 0;
      const loadDay = createNeoDayLoader({
        ttlMs: 15 * 60 * 1000,
        apiKey: () => TEST_KEY,
        fetchImpl: async () => {
          attempt += 1;
          if (attempt === 1) {
            return new Response("down", { status: 503 });
          }
          return makeJsonResponse(fixture20261206);
        },
        now: () => new Date("2026-12-06T12:00:00.000Z"),
        store: createInMemoryNeoDayStore(),
      });

      const first = await loadDay();
      const second = await loadDay();

      expect(attempt).toBe(2);
      expect(first.ok && first.day.source).toBe("snapshot");
      expect(second.ok && second.day.source).toBe("live");
    });

    it("logs once naming NASA_API_KEY when missing, and does not log on HTTP failure or timeout", async () => {
      const missingKeyLogs: string[] = [];
      const loadMissingKey = createNeoDayLoader({
        apiKey: () => "   ",
        fetchImpl: async () => makeJsonResponse(fixture20261206),
        now: () => TODAY,
        store: createInMemoryNeoDayStore(),
        logError: (message) => missingKeyLogs.push(message),
      });

      const first = await loadMissingKey();
      const second = await loadMissingKey();

      expect(first.ok && first.day.source).toBe("snapshot");
      expect(second.ok && second.day.source).toBe("snapshot");
      expect(missingKeyLogs).toHaveLength(1);
      expect(missingKeyLogs[0]).toContain("NASA_API_KEY");

      const outageLogs: string[] = [];
      const loadHttpError = createNeoDayLoader({
        apiKey: () => TEST_KEY,
        fetchImpl: async () => new Response("down", { status: 503 }),
        now: () => TODAY,
        store: createInMemoryNeoDayStore(),
        logError: (message) => outageLogs.push(message),
      });
      await loadHttpError();

      const loadTimeout = createNeoDayLoader({
        apiKey: () => TEST_KEY,
        fetchImpl: () => new Promise<Response>(() => {}),
        now: () => TODAY,
        timeoutMs: 20,
        store: createInMemoryNeoDayStore(),
        logError: (message) => outageLogs.push(message),
      });
      await loadTimeout();

      expect(outageLogs).toEqual([]);
    });
  });
});
