import { describe, expect, it } from "vitest";
import {
  TRAIL_CAP_PX,
  TRAIL_FLOOR_PX,
  trailDirection,
  trailLengthPx,
} from "./trailGeometry";

describe("trailLengthPx", () => {
  it("never goes below the floor or above the cap", () => {
    for (const speed of [0, 0.1, 1, 5, 14, 30, 70, 1e3, 1e9]) {
      const length = trailLengthPx(speed);
      expect(length).toBeGreaterThanOrEqual(TRAIL_FLOOR_PX);
      expect(length).toBeLessThanOrEqual(TRAIL_CAP_PX);
    }
  });

  it("uses the stated defaults, 24 and 64 CSS pixels", () => {
    expect(TRAIL_FLOOR_PX).toBe(24);
    expect(TRAIL_CAP_PX).toBe(64);
  });

  it("is never shorter for a faster NEO", () => {
    let previous = trailLengthPx(0);
    for (let speed = 0; speed <= 120; speed += 0.5) {
      const length = trailLengthPx(speed);
      expect(length).toBeGreaterThanOrEqual(previous);
      previous = length;
    }
  });

  it("is longer for a clearly faster NEO", () => {
    expect(trailLengthPx(20)).toBeGreaterThan(trailLengthPx(5));
  });

  it("stays finite for zero, negative, NaN and very large speeds", () => {
    expect(trailLengthPx(0)).toBe(TRAIL_FLOOR_PX);
    expect(trailLengthPx(-4)).toBe(TRAIL_FLOOR_PX);
    expect(trailLengthPx(Number.NaN)).toBe(TRAIL_FLOOR_PX);
    expect(trailLengthPx(Number.POSITIVE_INFINITY)).toBe(TRAIL_CAP_PX);
    expect(Number.isFinite(trailLengthPx(1e300))).toBe(true);
  });
});

describe("trailDirection", () => {
  const radial = { x: 0.6, y: 0.2, z: 0.77 };

  it("is deterministic for a seed", () => {
    expect(trailDirection(123456, radial)).toEqual(
      trailDirection(123456, radial),
    );
  });

  it("differs for different seeds", () => {
    expect(trailDirection(1, radial)).not.toEqual(trailDirection(2, radial));
  });

  it("is a unit vector", () => {
    for (const seed of [0, 1, 99, 0xdeadbeef]) {
      const d = trailDirection(seed, radial);
      expect(Math.hypot(d.x, d.y, d.z)).toBeCloseTo(1, 6);
    }
  });

  it("never points toward or away from Earth, so it cannot read as a path to it", () => {
    const length = Math.hypot(radial.x, radial.y, radial.z);
    for (const seed of [0, 1, 99, 5000, 0xdeadbeef]) {
      const d = trailDirection(seed, radial);
      const dot = (d.x * radial.x + d.y * radial.y + d.z * radial.z) / length;
      expect(Math.abs(dot)).toBeLessThan(1e-6);
    }
  });

  it("stays a unit vector for a zero or odd radial", () => {
    for (const odd of [
      { x: 0, y: 0, z: 0 },
      { x: Number.NaN, y: 0, z: 0 },
    ]) {
      const d = trailDirection(7, odd);
      expect(Math.hypot(d.x, d.y, d.z)).toBeCloseTo(1, 6);
    }
  });
});
