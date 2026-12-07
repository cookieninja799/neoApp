import { describe, expect, it } from "vitest";
import {
  MOON_RING_FADE_FULL_EARTH_RADII,
  MOON_RING_FADE_START_EARTH_RADII,
  MOON_RING_OPACITY,
  moonRingOpacity,
} from "@/lib/scene/ringFade";

describe("the Moon ring fades in as the camera pulls back (ticket 15)", () => {
  it("names the prototype's numbers: hidden within 12 Earth radii, 0.55 from 36", () => {
    expect(MOON_RING_FADE_START_EARTH_RADII).toBe(12);
    expect(MOON_RING_FADE_FULL_EARTH_RADII).toBe(36);
    expect(MOON_RING_OPACITY).toBe(0.55);
  });

  it("is 0 at 12 Earth radii and nearer", () => {
    for (const d of [0, 1, 2.75, 3.02, 6.5, 10, 12]) {
      expect(moonRingOpacity(d)).toBe(0);
    }
  });

  it("is the full 0.55 at 36 Earth radii and beyond, however far", () => {
    for (const d of [36, 60, 240, 2500, 1e5]) {
      expect(moonRingOpacity(d)).toBe(0.55);
    }
  });

  it("rises between, smoothly and never falling", () => {
    let last = 0;
    for (let i = 0; i <= 2400; i++) {
      const d = 12 + i / 100;
      const value = moonRingOpacity(d);
      expect(value).toBeGreaterThanOrEqual(last);
      expect(value - last).toBeLessThan(0.001);
      last = value;
    }
    expect(moonRingOpacity(24)).toBeCloseTo(0.275, 10);
    expect(moonRingOpacity(13)).toBeGreaterThan(0);
    expect(moonRingOpacity(35)).toBeLessThan(0.55);
  });

  it("measures against the ring's drawn scale: a ring drawn at a tenth of its size fades a tenth as far out", () => {
    expect(moonRingOpacity(2.4, 0.1)).toBeCloseTo(moonRingOpacity(24), 12);
    expect(moonRingOpacity(3.6, 0.1)).toBe(0.55);
  });

  it("shows the ring at full when a number is not usable, rather than hide it", () => {
    expect(moonRingOpacity(Number.NaN)).toBe(0.55);
    expect(moonRingOpacity(24, 0)).toBe(0.55);
    expect(moonRingOpacity(24, Number.NaN)).toBe(0.55);
  });
});
