import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import type { Neo } from "@/lib/neo/types";
import {
  COMPRESSED_LAYOUT,
  EARTH_RADII_PER_LUNAR_DISTANCE,
  EARTH_RADIUS_KM,
  LIGHT_SECONDS_PER_LUNAR_DISTANCE,
  LUNAR_DISTANCE_KM,
  MARKER_CAP_PX,
  MARKER_FLOOR_PX,
  MOON_APPARENT_DIAMETER_DEG,
  MOON_RADIUS_KM,
  SPEED_OF_LIGHT_KM_PER_SEC,
  TRUE_LAYOUT,
  apparentAngularDiameter,
  apparentRatioToFullMoon,
  blendedDistance,
  compressedDistance,
  lightTravelSeconds,
  mapNeosToSpace,
  markerSizePx,
  radiansToDegrees,
  trueDistance,
  trueRadius,
} from "@/lib/scene/space";
import {
  CLOSE_PASS_DAY,
  FAR_DAY,
} from "@/lib/scene/space.fixtures";

function makeNeo(overrides: Partial<Neo> = {}): Neo {
  return {
    id: "3576960",
    name: "(2011 QE38)",
    nasaJplUrl:
      "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=3576960",
    isPotentiallyHazardous: false,
    estimatedDiameterMeters: { min: 80, max: 160 },
    relativeSpeedKmPerSec: 15,
    missDistanceKm: 384_400,
    missDistanceLunar: 1,
    closeApproachDate: "2026-12-06",
    closeApproachEpochMs: 1796588940000,
    ...overrides,
  };
}

const FOV_RAD = (45 * Math.PI) / 180;
const VIEWPORT_PX = 800;

function marker(
  radius: number,
  cameraDistance: number,
  overrides: Partial<Parameters<typeof markerSizePx>[0]> = {},
): number {
  return markerSizePx({
    trueRadius: radius,
    cameraDistance,
    fovRad: FOV_RAD,
    viewportHeightPx: VIEWPORT_PX,
    ...overrides,
  });
}

describe("constants", () => {
  it("puts the Moon's ring at 60.336 Earth radii and one lunar distance at 1.2822 light seconds", () => {
    expect(EARTH_RADIUS_KM).toBe(6371);
    expect(LUNAR_DISTANCE_KM).toBe(384_400);
    expect(MOON_RADIUS_KM).toBe(1737.4);
    expect(SPEED_OF_LIGHT_KM_PER_SEC).toBe(299_792.458);
    expect(MOON_APPARENT_DIAMETER_DEG).toBe(0.518);
    expect(
      Math.abs(
        radiansToDegrees(apparentAngularDiameter(MOON_RADIUS_KM, LUNAR_DISTANCE_KM)) -
          MOON_APPARENT_DIAMETER_DEG,
      ),
    ).toBeLessThan(0.001);
    expect(EARTH_RADII_PER_LUNAR_DISTANCE).toBeCloseTo(60.336, 3);
    expect(LIGHT_SECONDS_PER_LUNAR_DISTANCE).toBeCloseTo(1.2822, 3);
  });
});

describe("true layout", () => {
  it("sits a NEO at x lunar distances at x times the Moon's ring", () => {
    for (const x of [0.3, 1, 2.5, 100, 1234]) {
      expect(trueDistance(x)).toBeCloseTo(
        x * EARTH_RADII_PER_LUNAR_DISTANCE,
        9,
      );
    }
    expect(trueDistance(1)).toBeCloseTo(60.336, 3);
  });

  it("is linear and has no curve: doubling the Miss distance doubles the position", () => {
    expect(trueDistance(80) / trueDistance(40)).toBeCloseTo(2, 12);
  });

  it("gives a NEO's true radius as half the midpoint diameter over 6,371,000 m", () => {
    const neo = makeNeo({ estimatedDiameterMeters: { min: 100, max: 300 } });
    // midpoint 200 m, radius 100 m
    expect(trueRadius(neo)).toBeCloseTo(100 / 6_371_000, 15);
    expect(
      trueRadius(
        makeNeo({ estimatedDiameterMeters: { min: 20, max: 20 } }),
      ),
    ).toBeCloseTo(10 / 6_371_000, 15);
  });
});

describe("helpers", () => {
  it("gives Earth 1.90 degrees across at 1 lunar distance and falls monotonically", () => {
    const deg = radiansToDegrees(
      apparentAngularDiameter(1, EARTH_RADII_PER_LUNAR_DISTANCE),
    );
    expect(Math.abs(deg - 1.9)).toBeLessThan(0.01);

    let previous = Number.POSITIVE_INFINITY;
    for (let ld = 0.1; ld <= 1000; ld *= 1.1) {
      const angle = apparentAngularDiameter(
        1,
        ld * EARTH_RADII_PER_LUNAR_DISTANCE,
      );
      expect(angle).toBeLessThan(previous);
      previous = angle;
    }
  });

  it("expresses an apparent size as a ratio to the full Moon", () => {
    const at100 = apparentAngularDiameter(
      1,
      100 * EARTH_RADII_PER_LUNAR_DISTANCE,
    );
    // 0.019 degrees: about 1/27 of the full Moon (spec, "What the experience is").
    expect(apparentRatioToFullMoon(at100)).toBeCloseTo(1 / 27.3, 2);
    const fullMoon = (MOON_APPARENT_DIAMETER_DEG * Math.PI) / 180;
    expect(apparentRatioToFullMoon(fullMoon)).toBeCloseTo(1, 12);
  });

  it("takes 1.2822 seconds for light to cross 1 lunar distance and is monotonic", () => {
    expect(Math.abs(lightTravelSeconds(LUNAR_DISTANCE_KM) - 1.2822)).toBeLessThan(
      0.001,
    );
    expect(lightTravelSeconds(0)).toBe(0);
    let previous = -1;
    for (let km = 1; km <= 1e12; km *= 3) {
      const t = lightTravelSeconds(km);
      expect(t).toBeGreaterThan(previous);
      previous = t;
    }
  });

  it("keeps zero, NaN, negative and very large inputs finite", () => {
    for (const bad of [
      0,
      -5,
      Number.NaN,
      1e30,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
    ]) {
      expect(Number.isFinite(trueDistance(bad))).toBe(true);
      expect(Number.isFinite(compressedDistance(bad))).toBe(true);
      expect(Number.isFinite(lightTravelSeconds(bad))).toBe(true);
      expect(Number.isFinite(apparentAngularDiameter(1, bad))).toBe(true);
      expect(Number.isFinite(apparentAngularDiameter(bad, 5))).toBe(true);
      expect(Number.isFinite(apparentRatioToFullMoon(bad))).toBe(true);
      expect(Number.isFinite(blendedDistance(bad, 0.5))).toBe(true);
      expect(Number.isFinite(marker(bad, 100))).toBe(true);
      expect(Number.isFinite(marker(1e-6, bad))).toBe(true);
    }
    expect(apparentAngularDiameter(0, 0)).toBe(0);
    expect(apparentAngularDiameter(1, 0)).toBeCloseTo(Math.PI, 12);
  });
});

describe("pixel floor", () => {
  it("exposes the floor and cap as named defaults (4 px and 10 px)", () => {
    expect(MARKER_FLOOR_PX).toBe(4);
    expect(MARKER_CAP_PX).toBe(10);
  });

  it("is never below the floor, even for a speck seen from far away", () => {
    expect(marker(0, 10)).toBe(MARKER_FLOOR_PX);
    expect(marker(1e-9, 1e6)).toBeGreaterThanOrEqual(MARKER_FLOOR_PX);
    expect(marker(1e-9, 1e6)).toBeCloseTo(MARKER_FLOOR_PX, 1);
    expect(marker(2e-6, 6000)).toBeGreaterThanOrEqual(MARKER_FLOOR_PX);
  });

  it("is never above the cap while the true size is smaller than the cap", () => {
    for (const radius of [1e-9, 1e-7, 1e-6, 2.4e-5, 1e-3]) {
      for (const distance of [1e4, 1e3, 60, 5]) {
        const size = marker(radius, distance);
        const truePx = marker(radius, distance, {
          floorPx: 0,
          capPx: 0,
        });
        expect(size).toBeLessThanOrEqual(Math.max(MARKER_CAP_PX, truePx));
      }
    }
    expect(marker(1e-3, 1e6)).toBeLessThanOrEqual(MARKER_CAP_PX);
  });

  it("is never smaller for a larger NEO at the same camera distance", () => {
    const radii = [1e-9, 1e-8, 1e-7, 5e-7, 1e-6, 5e-6, 2.4e-5, 1e-3, 0.1, 1];
    for (const distance of [1e5, 6000, 60, 3, 0.5]) {
      let previous = 0;
      for (const radius of radii) {
        const size = marker(radius, distance);
        expect(size).toBeGreaterThanOrEqual(previous);
        previous = size;
      }
    }
  });

  it("equals the true projected size once that exceeds the marker, continuously", () => {
    const radius = 1e-4;
    // True projected diameter in px for the same inputs, with no floor or cap.
    const truePx = (d: number) =>
      marker(radius, d, { floorPx: 0, capPx: 0 });

    // Near: true size is far above the cap, so the marker is exactly the true size.
    const near = 0.01;
    expect(truePx(near)).toBeGreaterThan(MARKER_CAP_PX);
    expect(marker(radius, near)).toBeCloseTo(truePx(near), 9);

    // Far: true size is below the floor, so the marker is the floor-to-cap marker.
    const far = 1e6;
    expect(truePx(far)).toBeLessThan(MARKER_FLOOR_PX);
    expect(marker(radius, far)).toBeGreaterThanOrEqual(MARKER_FLOOR_PX);
    expect(marker(radius, far)).toBeLessThanOrEqual(MARKER_CAP_PX);

    // Sweep the camera in: no jump anywhere, and never shrinking as it nears.
    let previous = marker(radius, 1e6);
    let largestStep = 0;
    for (let d = 1e6; d > 1e-3; d *= 0.995) {
      const size = marker(radius, d);
      expect(size).toBeGreaterThanOrEqual(previous - 1e-9);
      largestStep = Math.max(largestStep, size - previous);
      previous = size;
    }
    // Each 0.5% step in distance changes the true size by about 0.5%; allow
    // that, at the largest size reached, and nothing like a jump.
    expect(largestStep).toBeLessThan(previous * 0.01);
  });

  it("takes floor and cap as parameters so the defaults are easy to change", () => {
    expect(marker(0, 1e6, { floorPx: 6, capPx: 14 })).toBe(6);
    expect(marker(1e-3, 1e6, { floorPx: 6, capPx: 14 })).toBeLessThanOrEqual(14);
    expect(marker(1.5e-5, 1e6, { floorPx: 6, capPx: 14 })).toBeGreaterThan(6);
  });
});

describe("compressed layout", () => {
  it("keeps today's behavior: 1 on the ring, inside inside, outside outside, monotonic", () => {
    const ring = compressedDistance(1);
    expect(compressedDistance(0.5)).toBeLessThan(ring);
    expect(compressedDistance(0.999)).toBeLessThan(ring);
    expect(compressedDistance(1.001)).toBeGreaterThan(ring);
    expect(compressedDistance(1.5)).toBeGreaterThan(ring);

    let previous = -1;
    for (let ld = 0; ld <= 1e6; ld = ld === 0 ? 0.001 : ld * 1.05) {
      const d = compressedDistance(ld);
      expect(d).toBeGreaterThanOrEqual(previous);
      previous = d;
    }
  });
});

describe("blend", () => {
  const samples = [0, 0.02, 0.3, 0.9, 1, 1.5, 7, 40, 100, 5000];

  it("equals the true layout at 0 and the compressed layout at 1", () => {
    expect(TRUE_LAYOUT).toBe(0);
    expect(COMPRESSED_LAYOUT).toBe(1);
    for (const ld of samples) {
      expect(blendedDistance(ld, TRUE_LAYOUT)).toBe(trueDistance(ld));
      expect(blendedDistance(ld, COMPRESSED_LAYOUT)).toBe(
        compressedDistance(ld),
      );
    }
  });

  it("moves monotonically from one layout to the other as the parameter rises", () => {
    for (const ld of samples) {
      const start = trueDistance(ld);
      const end = compressedDistance(ld);
      const sign = Math.sign(end - start);
      let previous = start;
      for (let i = 1; i <= 100; i++) {
        const value = blendedDistance(ld, i / 100);
        expect((value - previous) * sign).toBeGreaterThanOrEqual(-1e-9);
        previous = value;
      }
    }
  });

  it("keeps the order of NEOs by Miss distance at every parameter", () => {
    for (let i = 0; i <= 20; i++) {
      let previous = -1;
      for (const ld of samples) {
        const value = blendedDistance(ld, i / 20);
        expect(value).toBeGreaterThanOrEqual(previous);
        previous = value;
      }
    }
  });

  it("clamps the parameter to [0, 1] and treats NaN as true", () => {
    expect(blendedDistance(10, -3)).toBe(trueDistance(10));
    expect(blendedDistance(10, 7)).toBe(compressedDistance(10));
    expect(blendedDistance(10, Number.NaN)).toBe(trueDistance(10));
  });
});

describe("mapNeosToSpace", () => {
  it("returns an empty list for an empty input", () => {
    expect(mapNeosToSpace([])).toEqual([]);
    expect(mapNeosToSpace([], COMPRESSED_LAYOUT)).toEqual([]);
  });

  it("orders by Miss distance then id, without mutating the input", () => {
    const input = [
      makeNeo({ id: "far", missDistanceLunar: 120 }),
      makeNeo({ id: "tie-b", missDistanceLunar: 5 }),
      makeNeo({ id: "near", missDistanceLunar: 0.2 }),
      makeNeo({ id: "tie-a", missDistanceLunar: 5 }),
    ];
    const snapshot = structuredClone(input);
    const result = mapNeosToSpace(input);
    expect(result.map((v) => v.id)).toEqual(["near", "tie-a", "tie-b", "far"]);
    expect(input).toEqual(snapshot);
  });

  it("gives each NEO its position, radius, Earth's apparent size and light time", () => {
    const [value] = mapNeosToSpace([
      makeNeo({
        id: "x",
        missDistanceLunar: 10,
        estimatedDiameterMeters: { min: 100, max: 300 },
      }),
    ]);
    expect(value.distance).toBeCloseTo(10 * EARTH_RADII_PER_LUNAR_DISTANCE, 9);
    expect(value.trueDistance).toBeCloseTo(value.distance, 12);
    expect(value.radius).toBeCloseTo(100 / 6_371_000, 15);
    expect(value.earthAngularDiameterRad).toBeCloseTo(
      apparentAngularDiameter(1, value.distance),
      12,
    );
    expect(radiansToDegrees(value.earthAngularDiameterRad)).toBeCloseTo(
      0.19,
      2,
    );
    expect(value.lightTravelSeconds).toBeCloseTo(
      10 * LIGHT_SECONDS_PER_LUNAR_DISTANCE,
      9,
    );
  });

  it("uses the true layout at 0 and the compressed layout at 1 for position", () => {
    const neos = [
      makeNeo({ id: "a", missDistanceLunar: 0.4 }),
      makeNeo({ id: "b", missDistanceLunar: 30 }),
    ];
    const trueLayout = mapNeosToSpace(neos, TRUE_LAYOUT);
    const compressed = mapNeosToSpace(neos, COMPRESSED_LAYOUT);
    expect(trueLayout[1].distance).toBeCloseTo(
      30 * EARTH_RADII_PER_LUNAR_DISTANCE,
      9,
    );
    expect(compressed[1].distance).toBe(compressedDistance(30));
    // Layout never changes what is true about the NEO.
    expect(compressed[1].trueDistance).toBe(trueLayout[1].trueDistance);
    expect(compressed[1].lightTravelSeconds).toBe(
      trueLayout[1].lightTravelSeconds,
    );
  });

  it("carries the invented values, Potentially hazardous flag and compressed size and speed", () => {
    const [value] = mapNeosToSpace([
      makeNeo({ id: "pha", isPotentiallyHazardous: true }),
    ]);
    expect(value.isPotentiallyHazardous).toBe(true);
    expect(value.invented.shapeSeed).toBeGreaterThanOrEqual(0);
    expect(Math.hypot(
      value.invented.direction.x,
      value.invented.direction.y,
      value.invented.direction.z,
    )).toBeCloseTo(1, 6);
    expect(value.size).toBeGreaterThan(0);
    expect(value.speed).toBeGreaterThan(0);

    const again = mapNeosToSpace([
      makeNeo({ id: "pha", missDistanceLunar: 77 }),
    ]);
    expect(again[0].invented).toEqual(value.invented);
  });

  it("keeps extreme and non-finite NEOs finite", () => {
    const result = mapNeosToSpace([
      makeNeo({
        id: "zero",
        missDistanceLunar: 0,
        estimatedDiameterMeters: { min: 0, max: 0 },
      }),
      makeNeo({
        id: "huge",
        missDistanceLunar: 1e12,
        estimatedDiameterMeters: { min: 1e12, max: 1e13 },
      }),
      makeNeo({
        id: "nan",
        missDistanceLunar: Number.NaN,
        estimatedDiameterMeters: { min: Number.NaN, max: Number.NaN },
      }),
      makeNeo({
        id: "inf",
        missDistanceLunar: Number.POSITIVE_INFINITY,
        estimatedDiameterMeters: {
          min: 1,
          max: Number.POSITIVE_INFINITY,
        },
      }),
    ]);
    expect(result).toHaveLength(4);
    for (const v of result) {
      for (const n of [
        v.distance,
        v.trueDistance,
        v.radius,
        v.earthAngularDiameterRad,
        v.lightTravelSeconds,
        v.size,
        v.speed,
      ]) {
        expect(Number.isFinite(n)).toBe(true);
      }
    }
  });
});

describe("fixtures", () => {
  it("labels both days as fixtures", () => {
    const source = readFileSync(
      fileURLToPath(new URL("./space.fixtures.ts", import.meta.url)),
      "utf8",
    );
    expect(source).toMatch(/fixture/i);
  });

  it("has a far day where every NEO is beyond 100 lunar distances", () => {
    expect(FAR_DAY.length).toBeGreaterThan(1);
    for (const neo of FAR_DAY) {
      expect(neo.missDistanceLunar).toBeGreaterThan(100);
    }
  });

  it("has a close-pass day with the nearest under 0.5 and the farthest under 10", () => {
    expect(CLOSE_PASS_DAY.length).toBeGreaterThan(1);
    const distances = CLOSE_PASS_DAY.map((n) => n.missDistanceLunar);
    expect(Math.min(...distances)).toBeLessThan(0.5);
    expect(Math.max(...distances)).toBeLessThan(10);
  });

  it("has consistent kilometers and lunar distances, and unique ids, on both days", () => {
    for (const day of [FAR_DAY, CLOSE_PASS_DAY]) {
      expect(new Set(day.map((n) => n.id)).size).toBe(day.length);
      for (const neo of day) {
        expect(neo.missDistanceKm / LUNAR_DISTANCE_KM).toBeCloseTo(
          neo.missDistanceLunar,
          1,
        );
      }
    }
  });

  it("runs through the module with finite values on both days", () => {
    for (const day of [FAR_DAY, CLOSE_PASS_DAY]) {
      for (const layout of [TRUE_LAYOUT, 0.5, COMPRESSED_LAYOUT]) {
        const values = mapNeosToSpace(day, layout);
        expect(values).toHaveLength(day.length);
        for (const v of values) {
          expect(Number.isFinite(v.distance)).toBe(true);
          expect(v.radius).toBeGreaterThan(0);
        }
      }
    }
  });
});

describe("module purity", () => {
  it("does not import three or reference DOM globals in the module, fixtures or test", () => {
    for (const file of ["./space.ts", "./space.fixtures.ts", "./space.test.ts"]) {
      const source = readFileSync(
        fileURLToPath(new URL(file, import.meta.url)),
        "utf8",
      );
      // Strip this test's own regex literals before matching.
      const code =
        file === "./space.test.ts"
          ? source.split("describe(\"module purity\"")[0]
          : source;
      expect(code).not.toMatch(/from\s+["']three["']/);
      expect(code).not.toMatch(/from\s+["']@react-three\//);
      expect(code).not.toMatch(/\b(window|document|HTMLElement|navigator)\b/);
    }
  });

  it("does not import the server-only NEO module", () => {
    const source = readFileSync(
      fileURLToPath(new URL("./space.ts", import.meta.url)),
      "utf8",
    );
    expect(source).not.toMatch(/neo\/server/);
  });
});
