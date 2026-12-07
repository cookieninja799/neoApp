import { describe, expect, it } from "vitest";
import {
  DAY_CROSSING_SECONDS,
  LIGHT_SPEED_RATES,
  dayPaceMultiple,
  lightSecondsTraveled,
  reachedNeoIds,
  ringRadiusEarthRadii,
  rulerRates,
  stepTraveled,
  trackPositionAtDistance,
  travelDistanceEarthRadii,
  travelDistanceLunar,
} from "@/lib/scene/ruler";
import { distanceAtTrackPosition } from "@/lib/scene/readout";
import {
  EARTH_RADII_PER_LUNAR_DISTANCE,
  LIGHT_SECONDS_PER_LUNAR_DISTANCE,
} from "@/lib/scene/space";
import { createCameraTrack } from "@/lib/scene/track";

describe("travel distance", () => {
  it("at 1x passes one lunar distance in 1.2822 s, within 0.001", () => {
    const seconds = LIGHT_SECONDS_PER_LUNAR_DISTANCE;
    expect(Math.abs(seconds - 1.2822)).toBeLessThan(0.001);
    expect(travelDistanceLunar(seconds, 1)).toBeCloseTo(1, 6);
    expect(travelDistanceLunar(1.2822, 1)).toBeCloseTo(1, 3);
  });

  it("at 20x passes one lunar distance 20 times faster", () => {
    const oneX = travelDistanceLunar(3, 1);
    expect(travelDistanceLunar(3, 20)).toBeCloseTo(oneX * 20, 9);
    expect(travelDistanceLunar(LIGHT_SECONDS_PER_LUNAR_DISTANCE / 20, 20)).toBeCloseTo(1, 6);
  });

  it("100 lunar distances at 1x take about 2 min 8 s", () => {
    expect(travelDistanceLunar(128.22, 1)).toBeCloseTo(100, 1);
  });

  it("in Earth radii is the lunar distance times 60.336", () => {
    expect(travelDistanceEarthRadii(LIGHT_SECONDS_PER_LUNAR_DISTANCE, 1)).toBeCloseTo(
      EARTH_RADII_PER_LUNAR_DISTANCE,
      6,
    );
  });

  it("stays finite and zero for zero, negative, NaN and huge inputs", () => {
    expect(travelDistanceLunar(0, 20)).toBe(0);
    expect(travelDistanceLunar(-5, 20)).toBe(0);
    expect(travelDistanceLunar(Number.NaN, 20)).toBe(0);
    expect(travelDistanceLunar(5, Number.NaN)).toBe(0);
    expect(travelDistanceLunar(5, -1)).toBe(0);
    expect(Number.isFinite(travelDistanceLunar(Number.POSITIVE_INFINITY, 1e300))).toBe(true);
    expect(Number.isFinite(travelDistanceEarthRadii(1e300, 1e300))).toBe(true);
    expect(Number.isFinite(lightSecondsTraveled(1e300, 1e300))).toBe(true);
  });
});

describe("light time traveled", () => {
  it("is elapsed seconds times the multiple", () => {
    expect(lightSecondsTraveled(6, 20)).toBe(120);
    expect(lightSecondsTraveled(0, 20)).toBe(0);
    expect(lightSecondsTraveled(-1, 20)).toBe(0);
  });

  it("stepTraveled adds a frame at the rate and ignores bad frames", () => {
    expect(stepTraveled(10, 0.5, 20)).toBe(20);
    expect(stepTraveled(10, -1, 20)).toBe(10);
    expect(stepTraveled(10, Number.NaN, 20)).toBe(10);
    expect(stepTraveled(Number.NaN, 1, 20)).toBe(20);
  });
});

describe("reached NEOs", () => {
  const neos = [
    { id: "a", distance: 10 },
    { id: "b", distance: 100 },
    { id: "c", distance: 1000 },
  ];

  it("lists the NEOs the camera distance has passed", () => {
    expect(reachedNeoIds(neos, 5)).toEqual([]);
    expect(reachedNeoIds(neos, 10)).toEqual(["a"]);
    expect(reachedNeoIds(neos, 500)).toEqual(["a", "b"]);
    expect(reachedNeoIds(neos, 1e9)).toEqual(["a", "b", "c"]);
  });

  it("handles zero, NaN and an empty day", () => {
    expect(reachedNeoIds(neos, 0)).toEqual([]);
    expect(reachedNeoIds(neos, Number.NaN)).toEqual([]);
    expect(reachedNeoIds([], 100)).toEqual([]);
  });
});

describe("rates", () => {
  it("has 1x and 20x among the presets, labeled by multiple", () => {
    expect(LIGHT_SPEED_RATES[0]).toBe(1);
    expect(LIGHT_SPEED_RATES).toContain(20);
  });

  it("the day pace crosses the distance in about 6 seconds", () => {
    const todayRadii = 300 * EARTH_RADII_PER_LUNAR_DISTANCE;
    const multiple = dayPaceMultiple(todayRadii);
    const seconds =
      (todayRadii / EARTH_RADII_PER_LUNAR_DISTANCE) *
      LIGHT_SECONDS_PER_LUNAR_DISTANCE /
      multiple;
    expect(Math.abs(seconds - DAY_CROSSING_SECONDS)).toBeLessThan(0.3);
  });

  it("the day pace is finite and at least 1 for any input", () => {
    for (const value of [0, -4, Number.NaN, Number.POSITIVE_INFINITY, 1e300]) {
      const multiple = dayPaceMultiple(value);
      expect(Number.isFinite(multiple)).toBe(true);
      expect(multiple).toBeGreaterThanOrEqual(1);
    }
  });

  it("rulerRates adds the day pace once, sorted, without duplicates", () => {
    const rates = rulerRates(dayPaceMultiple(300 * EARTH_RADII_PER_LUNAR_DISTANCE));
    expect(new Set(rates).size).toBe(rates.length);
    expect([...rates].sort((a, b) => a - b)).toEqual([...rates]);
    expect(rates[0]).toBe(1);
    const duplicate = rulerRates(20);
    expect(duplicate.filter((rate) => rate === 20)).toHaveLength(1);
  });
});

describe("rings", () => {
  it("sits at lunar distances times 60.336 Earth radii", () => {
    expect(ringRadiusEarthRadii(1)).toBeCloseTo(60.336, 2);
    expect(ringRadiusEarthRadii(100)).toBeCloseTo(6033.6, 0);
  });
});

describe("track position at a distance", () => {
  const track = createCameraTrack({
    aspect: 16 / 9,
    neos: [
      { id: "n1", distance: 30, radius: 1e-5 },
      { id: "n2", distance: 9000, radius: 1e-5 },
    ],
  });

  it("inverts distanceAtTrackPosition", () => {
    for (const u of [0, 0.25, 0.5, 0.9, 1]) {
      const distance = distanceAtTrackPosition(track, u);
      expect(trackPositionAtDistance(track, distance)).toBeCloseTo(u, 9);
    }
  });

  it("clamps to the track and stays finite", () => {
    expect(trackPositionAtDistance(track, 0)).toBe(0);
    expect(trackPositionAtDistance(track, -3)).toBe(0);
    expect(trackPositionAtDistance(track, Number.NaN)).toBe(0);
    expect(trackPositionAtDistance(track, 1e300)).toBe(1);
    expect(trackPositionAtDistance(track, Number.POSITIVE_INFINITY)).toBe(1);
  });
});
