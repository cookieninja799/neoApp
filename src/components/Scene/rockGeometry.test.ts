import { describe, expect, it } from "vitest";
import { deriveInventedValues } from "@/lib/scene/space";
import {
  ROCK_RADIUS_MAX,
  ROCK_RADIUS_MIN,
  buildRockGeometry,
  craterProfile,
  generateCraters,
  rockFaceCount,
} from "./rockGeometry";

function buildRock(
  id: string,
  options: { hazardous?: boolean; phone?: boolean } = {},
) {
  const invented = deriveInventedValues(id);
  return {
    invented,
    geometry: buildRockGeometry({
      shapeSeed: invented.shapeSeed,
      shapeScale: invented.shapeScale,
      isPotentiallyHazardous: options.hazardous ?? false,
      phone: options.phone ?? false,
    }),
  };
}

function positionsOf(
  id: string,
  options: { hazardous?: boolean; phone?: boolean } = {},
): Float32Array {
  const { geometry } = buildRock(id, options);
  const array = new Float32Array(
    geometry.attributes.position.array as Float32Array,
  );
  geometry.dispose();
  return array;
}

describe("craterProfile", () => {
  it("carves the full depth at the center", () => {
    const sample = craterProfile(0, 0.3, 0.1);
    expect(sample.displacement).toBeCloseTo(-0.1, 6);
    expect(sample.floorFactor).toBeCloseTo(1, 6);
  });

  it("raises a rim just outside the crater radius", () => {
    const sample = craterProfile(0.3 * 1.125, 0.3, 0.1);
    expect(sample.displacement).toBeGreaterThan(0);
    expect(sample.floorFactor).toBe(0);
  });

  it("returns nothing at or beyond 1.25 crater radii", () => {
    for (const mult of [1.25, 1.3, 2.0]) {
      const sample = craterProfile(0.3 * mult, 0.3, 0.1);
      expect(sample.displacement).toBe(0);
      expect(sample.floorFactor).toBe(0);
    }
  });
});

describe("buildRockGeometry", () => {
  it("is deterministic for an id", () => {
    expect(Array.from(positionsOf("3542519"))).toEqual(
      Array.from(positionsOf("3542519")),
    );
  });

  it("differs for different ids", () => {
    expect(Array.from(positionsOf("3542519"))).not.toEqual(
      Array.from(positionsOf("2099942")),
    );
  });

  it("keeps every vertex inside the stated bound of the true radius", () => {
    for (const id of ["1", "3542519", "2099942", "54016849", "abc"]) {
      for (const hazardous of [false, true]) {
        for (const phone of [false, true]) {
          const array = positionsOf(id, { hazardous, phone });
          for (let i = 0; i < array.length; i += 3) {
            const length = Math.hypot(array[i], array[i + 1], array[i + 2]);
            expect(length).toBeGreaterThanOrEqual(ROCK_RADIUS_MIN - 1e-6);
            expect(length).toBeLessThanOrEqual(ROCK_RADIUS_MAX + 1e-6);
          }
        }
      }
    }
  });

  it("has fewer faces at the phone tier, for both silhouettes", () => {
    for (const hazardous of [false, true]) {
      const phone = rockFaceCount({ hazardous, phone: true });
      const desktop = rockFaceCount({ hazardous, phone: false });
      expect(phone).toBeLessThan(desktop);
      const { geometry } = buildRock("3542519", { hazardous, phone: true });
      const builtFaces = geometry.index
        ? geometry.index.count / 3
        : geometry.attributes.position.count / 3;
      geometry.dispose();
      expect(builtFaces).toBe(phone);
    }
  });

  it("carves crater bowls inward relative to their surrounding rims on a built rock", () => {
    const { invented, geometry } = buildRock("3542519");
    const pos = geometry.attributes.position;
    const craters = generateCraters(invented.shapeSeed, false);
    expect(craters.length).toBeGreaterThan(0);

    // Undo the triaxial stretch so we measure radial carving on the unit-sphere frame.
    const dirs: [number, number, number, number][] = [];
    for (let i = 0; i < pos.count; i++) {
      const ux = pos.getX(i) / invented.shapeScale.x;
      const uy = pos.getY(i) / invented.shapeScale.y;
      const uz = pos.getZ(i) / invented.shapeScale.z;
      const r = Math.hypot(ux, uy, uz);
      dirs.push([ux / r, uy / r, uz / r, r]);
    }

    let bowlCount = 0;
    let totalDip = 0;
    let measuredCraters = 0;
    for (const crater of craters) {
      let bowlSum = 0;
      let bowlN = 0;
      let rimSum = 0;
      let rimN = 0;
      for (const [nx, ny, nz, r] of dirs) {
        const dot = Math.max(
          -1,
          Math.min(1, nx * crater.dir.x + ny * crater.dir.y + nz * crater.dir.z),
        );
        const angle = Math.acos(dot);
        if (angle < crater.radius * 0.45) {
          bowlSum += r;
          bowlN++;
        } else if (angle >= crater.radius * 1.0 && angle <= crater.radius * 1.25) {
          rimSum += r;
          rimN++;
        }
      }
      bowlCount += bowlN;
      if (bowlN > 0 && rimN > 0) {
        totalDip += rimSum / rimN - bowlSum / bowlN;
        measuredCraters++;
      }
    }
    geometry.dispose();

    expect(bowlCount).toBeGreaterThan(20);
    expect(measuredCraters).toBeGreaterThan(0);
    // Across the rock's craters, bowls sit measurably below their raised rims
    // (fails if craterProfile returns 0 everywhere).
    expect(totalDip / measuredCraters).toBeGreaterThan(0.05);
  });

  it("has smooth normals: no two vertices at one position have different normals", () => {
    for (const phone of [false, true]) {
      const { geometry } = buildRock("3542519", { phone });
      const pos = geometry.attributes.position;
      const norm = geometry.attributes.normal;
      const byPos = new Map<string, [number, number, number]>();

      for (let i = 0; i < pos.count; i++) {
        const key = `${pos.getX(i).toFixed(4)},${pos.getY(i).toFixed(4)},${pos.getZ(i).toFixed(4)}`;
        const nx = norm.getX(i);
        const ny = norm.getY(i);
        const nz = norm.getZ(i);
        const existing = byPos.get(key);
        if (existing) {
          const dot = existing[0] * nx + existing[1] * ny + existing[2] * nz;
          expect(dot).toBeGreaterThan(0.999);
        } else {
          byPos.set(key, [nx, ny, nz]);
        }
      }
      geometry.dispose();
    }
  });

  it("gives the Potentially hazardous rock warmer colors and fewer, larger craters", () => {
    const std = buildRock("3542519", { hazardous: false });
    const haz = buildRock("3542519", { hazardous: true });

    const meanWarmth = (colors: Float32Array) => {
      let sum = 0;
      const count = colors.length / 3;
      for (let i = 0; i < colors.length; i += 3) {
        sum += colors[i] - colors[i + 2]; // R - B
      }
      return sum / count;
    };

    const stdWarmth = meanWarmth(
      std.geometry.attributes.color.array as Float32Array,
    );
    const hazWarmth = meanWarmth(
      haz.geometry.attributes.color.array as Float32Array,
    );
    std.geometry.dispose();
    haz.geometry.dispose();

    expect(hazWarmth).toBeGreaterThan(stdWarmth + 0.05);

    const stdCraters = generateCraters(std.invented.shapeSeed, false);
    const hazCraters = generateCraters(haz.invented.shapeSeed, true);
    expect(hazCraters.length).toBeLessThan(stdCraters.length);
    const meanRadius = (craters: readonly { radius: number }[]) =>
      craters.reduce((acc, c) => acc + c.radius, 0) / craters.length;
    expect(meanRadius(hazCraters)).toBeGreaterThan(meanRadius(stdCraters));
  });

  it("leaves no crack: coincident UV-seam and pole vertices land at the same displaced position", () => {
    // SphereGeometry duplicates vertices along the UV seam (ix = 0 and widthSegments)
    // and along the north/south poles (iy = 0 and heightSegments). Every coincident
    // pair must displace identically so no crack opens along the seam or poles.
    for (const { phone, width, height } of [
      { phone: false, width: 128, height: 96 },
      { phone: true, width: 96, height: 72 },
    ]) {
      const { geometry } = buildRock("3542519", { phone });
      const pos = geometry.attributes.position;
      const stride = width + 1;

      for (let iy = 1; iy < height; iy++) {
        const first = iy * stride;
        const last = first + width;
        expect(pos.getX(first)).toBeCloseTo(pos.getX(last), 5);
        expect(pos.getY(first)).toBeCloseTo(pos.getY(last), 5);
        expect(pos.getZ(first)).toBeCloseTo(pos.getZ(last), 5);
      }
      for (const row of [0, height]) {
        const start = row * stride;
        for (let ix = 1; ix <= width; ix++) {
          expect(pos.getX(start + ix)).toBeCloseTo(pos.getX(start), 5);
          expect(pos.getY(start + ix)).toBeCloseTo(pos.getY(start), 5);
          expect(pos.getZ(start + ix)).toBeCloseTo(pos.getZ(start), 5);
        }
      }
      geometry.dispose();
    }
  });
});
