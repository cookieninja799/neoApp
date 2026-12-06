import { describe, expect, it } from "vitest";
import fixture20261206 from "@/lib/neo/__fixtures__/neows-2026-12-06.json";
import { fetchNeoDay, LUNAR_DISTANCE_KM } from "@/lib/neo/day";

const TEST_KEY = "FAKE_NASA_TEST_KEY_9876543210";

function makeJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function cloneFixture(): typeof fixture20261206 {
  return structuredClone(fixture20261206);
}

describe("fetchNeoDay", () => {
  it("normalises a live NeoWs response for the clock's UTC date with parsed numbers", async () => {
    let requestedUrl = "";
    const fakeFetch: typeof fetch = async (input) => {
      requestedUrl = typeof input === "string" ? input : input.toString();
      return makeJsonResponse(fixture20261206);
    };

    const result = await fetchNeoDay({
      apiKey: TEST_KEY,
      fetchImpl: fakeFetch,
      now: () => new Date("2026-12-06T12:00:00.000Z"),
    });

    expect(requestedUrl).toBe(
      `https://api.nasa.gov/neo/rest/v1/feed?start_date=2026-12-06&end_date=2026-12-06&api_key=${TEST_KEY}`
    );
    expect(requestedUrl).not.toContain("/feed/today");
    expect(requestedUrl).not.toContain("detailed=true");

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.day.date).toBe("2026-12-06");
    expect(result.day.source).toBe("live");
    expect(result.day.droppedCount).toBe(0);
    expect(result.day.neos).toHaveLength(4);

    expect(result.day.neos[0]).toEqual({
      id: "3576960",
      name: "(2011 QE38)",
      nasaJplUrl:
        "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=3576960",
      isPotentiallyHazardous: false,
      estimatedDiameterMeters: {
        min: 96.5061469579,
        max: 215.7943048444,
      },
      relativeSpeedKmPerSec: 15.3607899611,
      missDistanceKm: 40363523.924858845,
      missDistanceLunar: 104.9574489715,
      closeApproachDate: "2026-12-06",
      closeApproachEpochMs: 1796588940000,
    });

    for (const neo of result.day.neos) {
      expect(typeof neo.estimatedDiameterMeters.min).toBe("number");
      expect(typeof neo.estimatedDiameterMeters.max).toBe("number");
      expect(typeof neo.relativeSpeedKmPerSec).toBe("number");
      expect(typeof neo.missDistanceKm).toBe("number");
      expect(typeof neo.missDistanceLunar).toBe("number");
      expect(typeof neo.closeApproachEpochMs).toBe("number");
    }
  });

  it("selects the close approach matching the requested date rather than index 0", async () => {
    const body = cloneFixture();
    const first = body.near_earth_objects["2026-12-06"][0];
    const targetApproach = first.close_approach_data[0];
    first.close_approach_data = [
      {
        ...targetApproach,
        close_approach_date: "2026-12-05",
        close_approach_date_full: "2026-Dec-05 01:00",
        epoch_date_close_approach: 1796432400000,
        miss_distance: {
          ...targetApproach.miss_distance,
          kilometers: "99999999",
          lunar: "260.1456",
        },
      },
      targetApproach,
    ];
    body.near_earth_objects["2026-12-06"] = [first];

    const result = await fetchNeoDay({
      apiKey: TEST_KEY,
      fetchImpl: async () => makeJsonResponse(body),
      now: () => new Date("2026-12-06T08:00:00.000Z"),
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.day.neos).toHaveLength(1);
    expect(result.day.neos[0].closeApproachDate).toBe("2026-12-06");
    expect(result.day.neos[0].missDistanceLunar).toBe(104.9574489715);
    expect(result.day.neos[0].closeApproachEpochMs).toBe(1796588940000);
  });

  it("prefers the Earth orbiting_body entry when multiple approaches share the requested date", async () => {
    const body = cloneFixture();
    const first = body.near_earth_objects["2026-12-06"][0];
    const earthApproach = first.close_approach_data[0];
    const nonEarthApproach = {
      ...earthApproach,
      orbiting_body: "Mars",
      miss_distance: {
        ...earthApproach.miss_distance,
        kilometers: "1234567",
        lunar: "3.2117",
      },
    };
    first.close_approach_data = [nonEarthApproach, earthApproach];
    body.near_earth_objects["2026-12-06"] = [first];

    const result = await fetchNeoDay({
      apiKey: TEST_KEY,
      fetchImpl: async () => makeJsonResponse(body),
      now: () => new Date("2026-12-06T08:00:00.000Z"),
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.day.neos).toHaveLength(1);
    expect(result.day.neos[0].missDistanceLunar).toBe(104.9574489715);
    expect(result.day.neos[0].missDistanceKm).toBe(40363523.924858845);
  });

  it("sets closeApproachEpochMs to null when epoch is on another UTC date or disagrees with close_approach_date_full", async () => {
    const body = cloneFixture();
    const wrongDateEpoch = structuredClone(
      body.near_earth_objects["2026-12-06"][0]
    ) as Record<string, unknown>;
    const wrongDateApproach = (
      wrongDateEpoch.close_approach_data as Record<string, unknown>[]
    )[0];
    // Epoch falls on 2026-12-07 UTC while close_approach_date is 2026-12-06
    wrongDateApproach.epoch_date_close_approach = Date.UTC(2026, 11, 7, 1, 0);
    delete wrongDateApproach.close_approach_date_full;

    const disagreeingPair = structuredClone(
      body.near_earth_objects["2026-12-06"][1]
    ) as Record<string, unknown>;
    const disagreeingApproach = (
      disagreeingPair.close_approach_data as Record<string, unknown>[]
    )[0];
    // Both on 2026-12-06, but epoch is 00:20 UTC while full string says 00:25
    disagreeingApproach.epoch_date_close_approach = Date.UTC(
      2026,
      11,
      6,
      0,
      20
    );
    disagreeingApproach.close_approach_date_full = "2026-Dec-06 00:25";

    const result = await fetchNeoDay({
      apiKey: TEST_KEY,
      fetchImpl: async () =>
        makeJsonResponse({
          element_count: 2,
          near_earth_objects: {
            "2026-12-06": [wrongDateEpoch, disagreeingPair],
          },
        }),
      now: () => new Date("2026-12-06T12:00:00.000Z"),
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.day.droppedCount).toBe(0);
    expect(result.day.neos).toHaveLength(2);
    expect(result.day.neos[0].closeApproachEpochMs).toBeNull();
    expect(result.day.neos[1].closeApproachEpochMs).toBeNull();
  });

  it("parses close_approach_date_full when epoch is absent and returns null when both are absent", async () => {
    const body = cloneFixture();
    const withFullOnly = structuredClone(
      body.near_earth_objects["2026-12-06"][0]
    ) as Record<string, unknown>;
    const fullOnlyApproach = (
      withFullOnly.close_approach_data as Record<string, unknown>[]
    )[0];
    delete fullOnlyApproach.epoch_date_close_approach;
    fullOnlyApproach.close_approach_date_full = "2026-Dec-06 14:45";

    const withNoTime = structuredClone(
      body.near_earth_objects["2026-12-06"][1]
    ) as Record<string, unknown>;
    const noTimeApproach = (
      withNoTime.close_approach_data as Record<string, unknown>[]
    )[0];
    delete noTimeApproach.epoch_date_close_approach;
    delete noTimeApproach.close_approach_date_full;

    const result = await fetchNeoDay({
      apiKey: TEST_KEY,
      fetchImpl: async () =>
        makeJsonResponse({
          element_count: 2,
          near_earth_objects: { "2026-12-06": [withFullOnly, withNoTime] },
        }),
      now: () => new Date("2026-12-06T00:00:00.000Z"),
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.day.neos).toHaveLength(2);
    expect(result.day.neos[0].closeApproachEpochMs).toBe(
      Date.UTC(2026, 11, 6, 14, 45, 0, 0)
    );
    expect(result.day.neos[1].closeApproachEpochMs).toBeNull();
  });

  it("derives lunar distance from km and km/s from km/h when optional units are absent", async () => {
    const body = cloneFixture();
    const neo = structuredClone(
      body.near_earth_objects["2026-12-06"][0]
    ) as Record<string, unknown>;
    const approach = (neo.close_approach_data as Record<string, unknown>[])[0];
    approach.miss_distance = { kilometers: "768800" };
    approach.relative_velocity = { kilometers_per_hour: "36000" };

    const result = await fetchNeoDay({
      apiKey: TEST_KEY,
      fetchImpl: async () =>
        makeJsonResponse({
          element_count: 1,
          near_earth_objects: { "2026-12-06": [neo] },
        }),
      now: () => new Date("2026-12-06T00:00:00.000Z"),
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.day.neos).toHaveLength(1);
    expect(result.day.neos[0].missDistanceLunar).toBeCloseTo(
      768_800 / LUNAR_DISTANCE_KM,
      10
    );
    expect(result.day.neos[0].relativeSpeedKmPerSec).toBeCloseTo(10, 10);
  });

  it("drops NEOs with no usable close approach for the requested day and counts them", async () => {
    const body = cloneFixture();
    const validNeo = body.near_earth_objects["2026-12-06"][0];

    const emptyApproaches = structuredClone(
      body.near_earth_objects["2026-12-06"][1]
    );
    emptyApproaches.close_approach_data = [];

    const wrongDateApproach = structuredClone(
      body.near_earth_objects["2026-12-06"][2]
    );
    wrongDateApproach.close_approach_data[0].close_approach_date = "2026-12-07";

    const invalidNumberApproach = structuredClone(
      body.near_earth_objects["2026-12-06"][3]
    );
    invalidNumberApproach.close_approach_data[0].miss_distance.kilometers =
      "not-a-number";

    const result = await fetchNeoDay({
      apiKey: TEST_KEY,
      fetchImpl: async () =>
        makeJsonResponse({
          element_count: 4,
          near_earth_objects: {
            "2026-12-06": [
              validNeo,
              emptyApproaches,
              wrongDateApproach,
              invalidNumberApproach,
            ],
          },
        }),
      now: () => new Date("2026-12-06T00:00:00.000Z"),
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.day.neos).toHaveLength(1);
    expect(result.day.neos[0].id).toBe(validNeo.id);
    expect(result.day.droppedCount).toBe(3);
  });

  it("treats a zero-NEO day as a valid live day", async () => {
    const emptyArrayResult = await fetchNeoDay({
      apiKey: TEST_KEY,
      fetchImpl: async () =>
        makeJsonResponse({
          element_count: 0,
          near_earth_objects: { "2026-12-06": [] },
        }),
      now: () => new Date("2026-12-06T12:00:00.000Z"),
    });

    expect(emptyArrayResult).toEqual({
      ok: true,
      day: {
        date: "2026-12-06",
        neos: [],
        droppedCount: 0,
        source: "live",
      },
    });

    const emptyMapResult = await fetchNeoDay({
      apiKey: TEST_KEY,
      fetchImpl: async () =>
        makeJsonResponse({
          element_count: 0,
          near_earth_objects: {},
        }),
      now: () => new Date("2026-12-06T12:00:00.000Z"),
    });

    expect(emptyMapResult).toEqual({
      ok: true,
      day: {
        date: "2026-12-06",
        neos: [],
        droppedCount: 0,
        source: "live",
      },
    });
  });

  it("requests the clock's UTC calendar date when local midnight differs from UTC midnight", async () => {
    let requestedUrl = "";
    // 2026-12-06 22:30 EST (-05:00) is 2026-12-07 03:30 UTC
    const localDec06UtcDec07 = new Date("2026-12-06T22:30:00-05:00");

    const result = await fetchNeoDay({
      apiKey: TEST_KEY,
      fetchImpl: async (input) => {
        requestedUrl = typeof input === "string" ? input : input.toString();
        return makeJsonResponse({
          element_count: 0,
          near_earth_objects: { "2026-12-07": [] },
        });
      },
      now: () => localDec06UtcDec07,
    });

    expect(requestedUrl).toContain("start_date=2026-12-07&end_date=2026-12-07");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.day.date).toBe("2026-12-07");
  });

  it("passes the API key to NASA and never returns it in success or error values", async () => {
    const withLinks = {
      ...cloneFixture(),
      links: {
        self: `https://api.nasa.gov/neo/rest/v1/feed?start_date=2026-12-06&end_date=2026-12-06&api_key=${TEST_KEY}`,
      },
    };

    const okResult = await fetchNeoDay({
      apiKey: TEST_KEY,
      fetchImpl: async () => makeJsonResponse(withLinks),
      now: () => new Date("2026-12-06T12:00:00.000Z"),
    });
    expect(okResult.ok).toBe(true);
    expect(JSON.stringify(okResult)).not.toContain(TEST_KEY);

    const networkErrorResult = await fetchNeoDay({
      apiKey: TEST_KEY,
      fetchImpl: async (input) => {
        throw new Error(`Connection refused for ${String(input)}`);
      },
      now: () => new Date("2026-12-06T12:00:00.000Z"),
    });
    expect(networkErrorResult.ok).toBe(false);
    expect(JSON.stringify(networkErrorResult)).not.toContain(TEST_KEY);

    const httpErrorResult = await fetchNeoDay({
      apiKey: TEST_KEY,
      fetchImpl: async () =>
        makeJsonResponse({ error: `bad key ${TEST_KEY}` }, 403),
      now: () => new Date("2026-12-06T12:00:00.000Z"),
    });
    expect(httpErrorResult.ok).toBe(false);
    if (!httpErrorResult.ok) {
      expect(httpErrorResult.error.code).toBe("http-error");
      expect(httpErrorResult.error.status).toBe(403);
    }
    expect(JSON.stringify(httpErrorResult)).not.toContain(TEST_KEY);
  });

  it("returns an error value instead of throwing on malformed bodies or missing key", async () => {
    const invalidJson = await fetchNeoDay({
      apiKey: TEST_KEY,
      fetchImpl: async () => new Response("not json at all", { status: 200 }),
      now: () => new Date("2026-12-06T12:00:00.000Z"),
    });
    expect(invalidJson.ok).toBe(false);
    if (!invalidJson.ok) {
      expect(invalidJson.error.code).toBe("malformed-response");
    }

    const missingRoot = await fetchNeoDay({
      apiKey: TEST_KEY,
      fetchImpl: async () => makeJsonResponse({ unexpected: true }),
      now: () => new Date("2026-12-06T12:00:00.000Z"),
    });
    expect(missingRoot.ok).toBe(false);
    if (!missingRoot.ok) {
      expect(missingRoot.error.code).toBe("malformed-response");
    }

    const nonArrayDateEntry = await fetchNeoDay({
      apiKey: TEST_KEY,
      fetchImpl: async () =>
        makeJsonResponse({
          element_count: 1,
          near_earth_objects: { "2026-12-06": "not-an-array" },
        }),
      now: () => new Date("2026-12-06T12:00:00.000Z"),
    });
    expect(nonArrayDateEntry.ok).toBe(false);
    if (!nonArrayDateEntry.ok) {
      expect(nonArrayDateEntry.error.code).toBe("malformed-response");
    }

    const missingKey = await fetchNeoDay({
      apiKey: "   ",
      fetchImpl: async () => makeJsonResponse(fixture20261206),
      now: () => new Date("2026-12-06T12:00:00.000Z"),
    });
    expect(missingKey.ok).toBe(false);
    if (!missingKey.ok) {
      expect(missingKey.error.code).toBe("missing-api-key");
    }
  });

  it("returns a timeout error without leaking the key when fetch exceeds timeoutMs", async () => {
    let signalAborted = false;
    const hangingFetch: typeof fetch = (_input, init) =>
      new Promise<Response>(() => {
        init?.signal?.addEventListener("abort", () => {
          signalAborted = true;
        });
      });

    const result = await fetchNeoDay({
      apiKey: TEST_KEY,
      fetchImpl: hangingFetch,
      now: () => new Date("2026-12-06T12:00:00.000Z"),
      timeoutMs: 25,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("timeout");
    }
    expect(signalAborted).toBe(true);
    expect(JSON.stringify(result)).not.toContain(TEST_KEY);
  });

  it("returns a timeout error with signal aborted when response.json() never resolves", async () => {
    let signalAborted = false;
    const hungJsonFetch: typeof fetch = async (_input, init) => {
      init?.signal?.addEventListener("abort", () => {
        signalAborted = true;
      });
      return {
        ok: true,
        status: 200,
        json: () => new Promise<unknown>(() => {}),
      } as Response;
    };

    const result = await fetchNeoDay({
      apiKey: TEST_KEY,
      fetchImpl: hungJsonFetch,
      now: () => new Date("2026-12-06T12:00:00.000Z"),
      timeoutMs: 25,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("timeout");
    }
    expect(signalAborted).toBe(true);
    expect(JSON.stringify(result)).not.toContain(TEST_KEY);
  });
});
