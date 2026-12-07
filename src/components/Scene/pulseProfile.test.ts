import { describe, expect, it } from "vitest";
import {
  PULSE_ALPHA_CAP,
  PULSE_TRAIL_WIDTH,
  pulseIntensity,
} from "./pulseProfile";

describe("pulseIntensity", () => {
  it("is brightest at the pulse radius (normalized radius 1)", () => {
    const peak = pulseIntensity(1);
    expect(peak).toBeGreaterThan(0.5);
    expect(peak).toBeLessThanOrEqual(PULSE_ALPHA_CAP);
    for (const r of [0, 0.5, 0.8, 0.9, 0.95, 0.99]) {
      expect(pulseIntensity(r)).toBeLessThan(peak);
    }
  });

  it("has a soft trail trailing inward and falls off monotonically", () => {
    const nearEdge = pulseIntensity(0.98);
    const midTrail = pulseIntensity(0.9);
    const farTrail = pulseIntensity(1 - PULSE_TRAIL_WIDTH * 0.8);
    expect(nearEdge).toBeGreaterThan(midTrail);
    expect(midTrail).toBeGreaterThan(farTrail);
    expect(farTrail).toBeGreaterThan(0);
  });

  it("returns nothing outside the pulse radius", () => {
    for (const r of [1.0001, 1.01, 1.2, 2.0]) {
      expect(pulseIntensity(r)).toBe(0);
    }
  });

  it("returns nothing past the inner edge of the trail", () => {
    expect(pulseIntensity(1 - PULSE_TRAIL_WIDTH)).toBe(0);
    expect(pulseIntensity(0.5)).toBe(0);
    expect(pulseIntensity(0)).toBe(0);
    expect(pulseIntensity(-0.1)).toBe(0);
  });

  it("never exceeds the cap and stays finite for edge inputs", () => {
    for (let i = 0; i <= 200; i++) {
      const r = i / 100;
      const v = pulseIntensity(r);
      expect(Number.isFinite(v)).toBe(true);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(PULSE_ALPHA_CAP);
    }
    expect(pulseIntensity(Number.NaN)).toBe(0);
    expect(pulseIntensity(Number.POSITIVE_INFINITY)).toBe(0);
  });
});
