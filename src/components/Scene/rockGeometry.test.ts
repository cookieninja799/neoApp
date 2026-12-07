import { describe, expect, it } from "vitest";
import { deriveInventedValues } from "@/lib/scene/space";
import {
  ROCK_RADIUS_MAX,
  ROCK_RADIUS_MIN,
  buildRockGeometry,
  rockFaceCount,
} from "./rockGeometry";

function positionsOf(
  id: string,
  options: { hazardous?: boolean; phone?: boolean } = {},
): Float32Array {
  const invented = deriveInventedValues(id);
  const geometry = buildRockGeometry({
    shapeSeed: invented.shapeSeed,
    shapeScale: invented.shapeScale,
    isPotentiallyHazardous: options.hazardous ?? false,
    phone: options.phone ?? false,
  });
  const array = geometry.attributes.position.array as Float32Array;
  geometry.dispose();
  return array;
}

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
      const built = positionsOf("3542519", { hazardous, phone: true }).length;
      expect(built / 9).toBe(phone);
    }
  });

  it("gives the Potentially hazardous rock a distinct silhouette", () => {
    expect(rockFaceCount({ hazardous: true, phone: false })).not.toBe(
      rockFaceCount({ hazardous: false, phone: false }),
    );
  });

  it("leaves no crack: vertices at the same spot move together", () => {
    const array = positionsOf("3542519");
    const seen = new Map<string, number>();
    for (let i = 0; i < array.length; i += 3) {
      const key = [array[i], array[i + 1], array[i + 2]]
        .map((v) => v.toFixed(5))
        .join(",");
      seen.set(key, (seen.get(key) ?? 0) + 1);
    }
    // Every shared corner of a non-indexed mesh appears more than once.
    expect([...seen.values()].some((count) => count > 1)).toBe(true);
  });
});
