import { describe, expect, it } from "vitest";
import fixture20261206 from "@/lib/neo/__fixtures__/neows-2026-12-06.json";
import { createNeoDayLoader } from "@/lib/neo/server";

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
    });

    const failed = await loadDay();
    const recovered = await loadDay();

    expect(fetchCount).toBe(2);
    expect(failed.ok).toBe(false);
    expect(recovered.ok).toBe(true);
  });
});
