import { describe, expect, it } from "vitest";
import {
  PULSE_FEATHER_SHARE,
  PULSE_FRAGMENT_SHADER,
  PULSE_MAX_ALPHA,
  PULSE_TRAIL_SHARE,
  pulseAlpha,
  pulseWhiteness,
} from "@/lib/scene/rulerPulse";

const RADII = [1.6, 6, 60.336, 600, 7468];

describe("the pulse's profile (prototype B's glowing wavefront)", () => {
  it("is brightest at the radius", () => {
    for (const radius of RADII) {
      const peak = pulseAlpha(radius, radius);
      expect(peak).toBeGreaterThan(0);
      for (let share = -0.02; share <= 1; share += 0.005) {
        expect(pulseAlpha(radius * (1 - share), radius)).toBeLessThanOrEqual(peak + 1e-12);
      }
    }
  });

  it("trails a soft glow inward that fades out by the trail's width", () => {
    const radius = 100;
    const behind = (share: number) => pulseAlpha(radius * (1 - share), radius);
    // Soft: still lit well behind the edge, and falling the whole way.
    expect(behind(0.1)).toBeGreaterThan(0);
    expect(behind(0.1)).toBeLessThan(behind(0.02));
    expect(behind(PULSE_TRAIL_SHARE * 0.9)).toBeGreaterThan(0);
    expect(behind(PULSE_TRAIL_SHARE * 0.9)).toBeLessThan(behind(0.1));
    // Nothing farther in.
    expect(behind(PULSE_TRAIL_SHARE + 0.01)).toBe(0);
    expect(pulseAlpha(0, radius)).toBe(0);
  });

  it("draws nothing outside the front (past a one-pixel-like feather)", () => {
    for (const radius of RADII) {
      expect(pulseAlpha(radius * (1 + PULSE_FEATHER_SHARE * 1.01), radius)).toBe(0);
      expect(pulseAlpha(radius * 2, radius)).toBe(0);
    }
  });

  it("is never above its cap", () => {
    for (const radius of RADII) {
      for (let share = -0.05; share <= 1; share += 0.001) {
        expect(pulseAlpha(radius * (1 - share), radius)).toBeLessThanOrEqual(PULSE_MAX_ALPHA);
      }
    }
    expect(PULSE_MAX_ALPHA).toBeLessThan(1);
  });

  it("is the same at every size, so its brightness never changes as it grows", () => {
    for (const share of [0, 0.01, 0.05, 0.2]) {
      const first = pulseAlpha(RADII[0] * (1 - share), RADII[0]);
      for (const radius of RADII) {
        expect(pulseAlpha(radius * (1 - share), radius)).toBeCloseTo(first, 12);
      }
    }
  });

  it("is white-blue at the edge and bluer behind it, never another hue", () => {
    expect(pulseWhiteness(1, 1)).toBeGreaterThan(pulseWhiteness(0.85, 1));
    expect(pulseWhiteness(0.5, 1)).toBeGreaterThanOrEqual(0);
    expect(pulseWhiteness(1, 1)).toBeLessThanOrEqual(1);
  });

  it("stays finite for a zero or bad radius", () => {
    for (const radius of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(pulseAlpha(1, radius)).toBe(0);
    }
  });

  it("the shader carries the same constants (no time uniform: nothing flashes)", () => {
    expect(PULSE_FRAGMENT_SHADER).toContain(PULSE_TRAIL_SHARE.toFixed(4));
    expect(PULSE_FRAGMENT_SHADER).toContain(PULSE_MAX_ALPHA.toFixed(4));
    expect(PULSE_FRAGMENT_SHADER).not.toMatch(/uTime|time/i);
  });
});
