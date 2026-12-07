import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import type { Neo } from "@/lib/neo/types";
import {
  EARTH_RADIUS,
  MAX_DIRECTION_Y,
  MAX_GLOW,
  MAX_NEO_DISTANCE,
  MAX_NEO_SIZE,
  MAX_NEO_SPEED,
  MIN_GLOW,
  MIN_NEO_DISTANCE,
  MIN_NEO_SIZE,
  MIN_NEO_SPEED,
  MOON_ORBIT_RADIUS,
  createSeededPrng,
  mapNeosToSceneValues,
} from "@/lib/scene/values";

function makeNeo(overrides: Partial<Neo> = {}): Neo {
  return {
    id: "3576960",
    name: "(2011 QE38)",
    nasaJplUrl:
      "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=3576960",
    isPotentiallyHazardous: false,
    estimatedDiameterMeters: {
      min: 80,
      max: 160,
    },
    relativeSpeedKmPerSec: 15,
    missDistanceKm: 384_400,
    missDistanceLunar: 1,
    closeApproachDate: "2026-12-06",
    closeApproachEpochMs: 1796588940000,
    ...overrides,
  };
}

describe("mapNeosToSceneValues", () => {
  it("returns an empty list for an empty input", () => {
    expect(mapNeosToSceneValues([])).toEqual([]);
  });

  it("returns one output per input NEO without mutating the input array", () => {
    const input = [
      makeNeo({ id: "b", missDistanceLunar: 12 }),
      makeNeo({ id: "a", missDistanceLunar: 2 }),
      makeNeo({ id: "c", missDistanceLunar: 40 }),
    ];
    const snapshot = structuredClone(input);

    const result = mapNeosToSceneValues(input);

    expect(result).toHaveLength(3);
    expect(input).toEqual(snapshot);
    expect(result.map((v) => v.id).sort()).toEqual(["a", "b", "c"]);
  });

  it("orders distances monotonically with Miss distance (including inside the ring) and breaks ties by id", () => {
    const neos = [
      makeNeo({ id: "far", missDistanceLunar: 120 }),
      makeNeo({ id: "tie-b", missDistanceLunar: 5 }),
      makeNeo({ id: "inside-far", missDistanceLunar: 0.7 }),
      makeNeo({ id: "inside-near", missDistanceLunar: 0.2 }),
      makeNeo({ id: "tie-a", missDistanceLunar: 5 }),
      makeNeo({ id: "moon", missDistanceLunar: 1 }),
    ];

    const result = mapNeosToSceneValues(neos);

    expect(result.map((v) => v.id)).toEqual([
      "inside-near",
      "inside-far",
      "moon",
      "tie-a",
      "tie-b",
      "far",
    ]);

    expect(result[0].distance).toBeLessThan(result[1].distance);
    expect(result[1].distance).toBeLessThan(result[2].distance);
    expect(result[2].distance).toBeLessThan(result[3].distance);
    expect(result[3].distance).toBe(result[4].distance);
    expect(result[4].distance).toBeLessThan(result[5].distance);
  });

  it("places 1 lunar distance on the Moon's orbit ring, inside inside, and outside outside", () => {
    expect(MOON_ORBIT_RADIUS).toBeGreaterThan(EARTH_RADIUS);
    expect(MIN_NEO_DISTANCE).toBeGreaterThan(EARTH_RADIUS);
    expect(MOON_ORBIT_RADIUS).toBeGreaterThan(MIN_NEO_DISTANCE);
    expect(MAX_NEO_DISTANCE).toBeGreaterThan(MOON_ORBIT_RADIUS);

    const result = mapNeosToSceneValues([
      makeNeo({ id: "inside", missDistanceLunar: 0.5 }),
      makeNeo({ id: "on-ring", missDistanceLunar: 1 }),
      makeNeo({ id: "outside", missDistanceLunar: 1.5 }),
      makeNeo({ id: "very-close-inside", missDistanceLunar: 0.999 }),
      makeNeo({ id: "very-close-outside", missDistanceLunar: 1.001 }),
    ]);

    const byId = new Map(result.map((v) => [v.id, v]));

    expect(byId.get("on-ring")?.distance).toBe(MOON_ORBIT_RADIUS);
    expect(byId.get("inside")?.distance).toBeLessThan(MOON_ORBIT_RADIUS);
    expect(byId.get("very-close-inside")?.distance).toBeLessThan(
      MOON_ORBIT_RADIUS
    );
    expect(byId.get("very-close-outside")?.distance).toBeGreaterThan(
      MOON_ORBIT_RADIUS
    );
    expect(byId.get("outside")?.distance).toBeGreaterThan(MOON_ORBIT_RADIUS);
  });

  it("maps larger estimated diameter midpoints to never-smaller rendered sizes", () => {
    const neos = [
      makeNeo({ id: "d1", estimatedDiameterMeters: { min: 1, max: 3 } }),
      makeNeo({ id: "d2", estimatedDiameterMeters: { min: 10, max: 30 } }),
      makeNeo({ id: "d3", estimatedDiameterMeters: { min: 100, max: 200 } }),
      makeNeo({ id: "d4", estimatedDiameterMeters: { min: 500, max: 1500 } }),
      makeNeo({ id: "d5", estimatedDiameterMeters: { min: 5000, max: 10000 } }),
    ];

    const byId = new Map(mapNeosToSceneValues(neos).map((v) => [v.id, v]));
    const sizes = neos.map((n) => byId.get(n.id)!.size);

    for (let i = 1; i < sizes.length; i++) {
      expect(sizes[i]).toBeGreaterThanOrEqual(sizes[i - 1]);
    }
    expect(sizes[sizes.length - 1]).toBeGreaterThan(sizes[0]);

    // Size depends on the midpoint of min and max, not min or max alone.
    const midpointTie = mapNeosToSceneValues([
      makeNeo({ id: "wide", estimatedDiameterMeters: { min: 50, max: 150 } }),
      makeNeo({ id: "narrow", estimatedDiameterMeters: { min: 90, max: 110 } }),
    ]);
    expect(midpointTie[0].size).toBe(midpointTie[1].size);
  });

  it("maps faster NEOs to never-slower speeds", () => {
    const neos = [
      makeNeo({ id: "s1", relativeSpeedKmPerSec: 0.5 }),
      makeNeo({ id: "s2", relativeSpeedKmPerSec: 5 }),
      makeNeo({ id: "s3", relativeSpeedKmPerSec: 15 }),
      makeNeo({ id: "s4", relativeSpeedKmPerSec: 35 }),
      makeNeo({ id: "s5", relativeSpeedKmPerSec: 80 }),
    ];

    const byId = new Map(mapNeosToSceneValues(neos).map((v) => [v.id, v]));
    const speeds = neos.map((n) => byId.get(n.id)!.speed);

    for (let i = 1; i < speeds.length; i++) {
      expect(speeds[i]).toBeGreaterThanOrEqual(speeds[i - 1]);
    }
    expect(speeds[speeds.length - 1]).toBeGreaterThan(speeds[0]);
  });

  it("is monotonic across thousands of sampled points for distance, size, and speed", () => {
    // Distance sweep: 1000 points inside [0, 1), 500 closely around 1 LD, 1500 log-spaced outside (1, 1e6].
    const distanceSamples: number[] = [];
    for (let i = 0; i < 1000; i++) {
      distanceSamples.push((i / 1000) * 0.999);
    }
    for (let i = 0; i <= 500; i++) {
      distanceSamples.push(0.999 + (i / 500) * 0.002);
    }
    for (let i = 1; i <= 1500; i++) {
      distanceSamples.push(Math.pow(10, (i / 1500) * 6));
    }
    distanceSamples.sort((a, b) => a - b);

    const distanceNeos = distanceSamples.map((ld, idx) =>
      makeNeo({ id: `d-${String(idx).padStart(4, "0")}`, missDistanceLunar: ld })
    );
    const distanceResults = mapNeosToSceneValues(distanceNeos);
    for (let i = 1; i < distanceResults.length; i++) {
      expect(distanceResults[i].distance).toBeGreaterThanOrEqual(
        distanceResults[i - 1].distance
      );
    }
    expect(distanceResults[distanceResults.length - 1].distance).toBeGreaterThan(
      distanceResults[0].distance
    );

    // Size sweep: 2500 diameter midpoints from 0 to 1e6 meters.
    const sizeNeos: Neo[] = [];
    for (let i = 0; i <= 2500; i++) {
      const diameter = i === 0 ? 0 : Math.pow(10, ((i - 1) / 2499) * 8 - 2);
      sizeNeos.push(
        makeNeo({
          id: `sz-${String(i).padStart(4, "0")}`,
          missDistanceLunar: i + 1,
          estimatedDiameterMeters: { min: diameter * 0.7, max: diameter * 1.3 },
        })
      );
    }
    const sizeResults = mapNeosToSceneValues(sizeNeos);
    for (let i = 1; i < sizeResults.length; i++) {
      expect(sizeResults[i].size).toBeGreaterThanOrEqual(
        sizeResults[i - 1].size
      );
    }
    expect(sizeResults[sizeResults.length - 1].size).toBeGreaterThan(
      sizeResults[0].size
    );

    // Speed sweep: 2500 speeds from 0 to 1e4 km/s.
    const speedNeos: Neo[] = [];
    for (let i = 0; i <= 2500; i++) {
      const speed = i === 0 ? 0 : Math.pow(10, ((i - 1) / 2499) * 6 - 2);
      speedNeos.push(
        makeNeo({
          id: `sp-${String(i).padStart(4, "0")}`,
          missDistanceLunar: i + 1,
          relativeSpeedKmPerSec: speed,
        })
      );
    }
    const speedResults = mapNeosToSceneValues(speedNeos);
    for (let i = 1; i < speedResults.length; i++) {
      expect(speedResults[i].speed).toBeGreaterThanOrEqual(
        speedResults[i - 1].speed
      );
    }
    expect(speedResults[speedResults.length - 1].speed).toBeGreaterThan(
      speedResults[0].speed
    );
  });

  it("copies the Potentially hazardous flag straight through", () => {
    const result = mapNeosToSceneValues([
      makeNeo({ id: "pha", isPotentiallyHazardous: true }),
      makeNeo({ id: "non-pha", isPotentiallyHazardous: false }),
    ]);

    const byId = new Map(result.map((v) => [v.id, v]));
    expect(byId.get("pha")?.isPotentiallyHazardous).toBe(true);
    expect(byId.get("non-pha")?.isPotentiallyHazardous).toBe(false);
  });

  it("is deterministic: equal inputs give equal outputs and an id gives stable invented values", () => {
    const neoA = makeNeo({ id: "3576960", missDistanceLunar: 10 });
    const neoB = makeNeo({ id: "54016476", missDistanceLunar: 25 });
    const neoC = makeNeo({ id: "2000433", missDistanceLunar: 3 });

    const first = mapNeosToSceneValues([neoA, neoB, neoC]);
    const second = mapNeosToSceneValues([neoC, neoB, neoA]);

    expect(first).toEqual(second);

    // Putting the same id at different indexes in two distinct lists still gives identical invented values.
    const atIndex0 = mapNeosToSceneValues([
      makeNeo({ id: "3576960", missDistanceLunar: 0.5 }),
      makeNeo({ id: "other-1", missDistanceLunar: 2 }),
      makeNeo({ id: "other-2", missDistanceLunar: 8 }),
    ]);
    const atIndex2 = mapNeosToSceneValues([
      makeNeo({ id: "other-3", missDistanceLunar: 0.2 }),
      makeNeo({ id: "other-4", missDistanceLunar: 0.8 }),
      makeNeo({ id: "3576960", missDistanceLunar: 50 }),
    ]);
    const target0 = atIndex0.find((v) => v.id === "3576960");
    const target2 = atIndex2.find((v) => v.id === "3576960");
    expect(target0?.invented).toEqual(target2?.invented);
    expect(atIndex0.indexOf(target0!)).toBe(0);
    expect(atIndex2.indexOf(target2!)).toBe(2);

    // Same id with different physical data still gets the exact same invented values.
    const neoAAltered = makeNeo({
      id: "3576960",
      missDistanceLunar: 0.2,
      relativeSpeedKmPerSec: 40,
      estimatedDiameterMeters: { min: 500, max: 1000 },
      isPotentiallyHazardous: true,
    });
    const [altered] = mapNeosToSceneValues([neoAAltered]);
    expect(altered.invented).toEqual(target0?.invented);

    // Direction is a unit vector within MAX_DIRECTION_Y and glow/shapeSeed are within module bounds.
    // Ticket 15: a flatter spread (was 0.65), so the Today view from about 55 degrees up reads as NEOs around Earth.
    expect(MAX_DIRECTION_Y).toBeCloseTo(0.25, 10);
    const sampleIds = Array.from({ length: 100 }, (_, i) =>
      makeNeo({ id: `neo-${i}`, missDistanceLunar: i + 1 })
    );
    for (const item of mapNeosToSceneValues(sampleIds)) {
      const {
        shapeSeed,
        glow,
        direction,
        orbitPlaneRoll,
        spinAxis,
        haloTilt,
        shapeScale,
      } = item.invented;
      expect(Number.isInteger(shapeSeed)).toBe(true);
      expect(shapeSeed).toBeGreaterThanOrEqual(0);
      expect(glow).toBeGreaterThanOrEqual(MIN_GLOW);
      expect(glow).toBeLessThanOrEqual(MAX_GLOW);
      expect(Math.abs(direction.y)).toBeLessThanOrEqual(MAX_DIRECTION_Y);
      const length = Math.hypot(direction.x, direction.y, direction.z);
      expect(length).toBeCloseTo(1, 6);

      expect(Number.isFinite(orbitPlaneRoll)).toBe(true);
      expect(Math.abs(orbitPlaneRoll)).toBeLessThanOrEqual(Math.PI * 0.35 + 1e-9);

      const spinLength = Math.hypot(spinAxis.x, spinAxis.y, spinAxis.z);
      expect(spinLength).toBeCloseTo(1, 6);

      expect(Number.isFinite(haloTilt.x)).toBe(true);
      expect(Number.isFinite(haloTilt.y)).toBe(true);
      expect(Number.isFinite(haloTilt.z)).toBe(true);

      for (const axis of [shapeScale.x, shapeScale.y, shapeScale.z]) {
        expect(axis).toBeGreaterThanOrEqual(0.85);
        expect(axis).toBeLessThanOrEqual(1.16);
      }
    }

    // Distinct ids should produce distinct invented values.
    expect(first[0].invented).not.toEqual(first[1].invented);
  });

  it("exports a deterministic seeded PRNG in [0, 1)", () => {
    const a = createSeededPrng(0x51a7f1ed);
    const b = createSeededPrng(0x51a7f1ed);
    const c = createSeededPrng(0x12345678);

    const seqA = Array.from({ length: 10 }, () => a());
    const seqB = Array.from({ length: 10 }, () => b());
    const seqC = Array.from({ length: 10 }, () => c());

    expect(seqA).toEqual(seqB);
    expect(seqA).not.toEqual(seqC);
    for (const value of seqA) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it("keeps extreme values (tiny, huge, zero or very large Miss distance) finite and in range", () => {
    const extremes = [
      makeNeo({
        id: "tiny-zero",
        estimatedDiameterMeters: { min: 0, max: 0.001 },
        relativeSpeedKmPerSec: 0,
        missDistanceLunar: 0,
      }),
      makeNeo({
        id: "huge-far",
        estimatedDiameterMeters: { min: 1e9, max: 1e12 },
        relativeSpeedKmPerSec: 1e9,
        missDistanceLunar: 1e9,
      }),
      makeNeo({
        id: "negative-clamped",
        estimatedDiameterMeters: { min: -5, max: -1 },
        relativeSpeedKmPerSec: -10,
        missDistanceLunar: -2,
      }),
      makeNeo({
        id: "non-finite",
        estimatedDiameterMeters: { min: Number.NaN, max: Number.POSITIVE_INFINITY },
        relativeSpeedKmPerSec: Number.POSITIVE_INFINITY,
        missDistanceLunar: Number.POSITIVE_INFINITY,
      }),
    ];

    const result = mapNeosToSceneValues(extremes);

    expect(result).toHaveLength(extremes.length);
    for (const item of result) {
      expect(Number.isFinite(item.size)).toBe(true);
      expect(item.size).toBeGreaterThanOrEqual(MIN_NEO_SIZE);
      expect(item.size).toBeLessThanOrEqual(MAX_NEO_SIZE);

      expect(Number.isFinite(item.speed)).toBe(true);
      expect(item.speed).toBeGreaterThanOrEqual(MIN_NEO_SPEED);
      expect(item.speed).toBeLessThanOrEqual(MAX_NEO_SPEED);

      expect(Number.isFinite(item.distance)).toBe(true);
      expect(item.distance).toBeGreaterThanOrEqual(MIN_NEO_DISTANCE);
      expect(item.distance).toBeLessThanOrEqual(MAX_NEO_DISTANCE);
    }
  });

  it("does not import three or reference DOM globals in the module source", () => {
    const modulePath = fileURLToPath(new URL("./values.ts", import.meta.url));
    const source = readFileSync(modulePath, "utf8");

    expect(source).not.toMatch(/from\s+["']three["']/);
    expect(source).not.toMatch(/from\s+["']@react-three\//);
    expect(source).not.toMatch(/\b(window|document|HTMLElement|navigator)\b/);
  });
});
