import { describe, expect, it } from "vitest";
import { fitCompressedOverview, tightenedCompressedDistance } from "@/lib/scene/compressedFit";
import {
  DAY_CROSSING_SECONDS,
  LIGHT_SPEED_RATES,
  RUN_END_PAST_FARTHEST,
  TOUR_LIGHT_ONE_X_LIMIT_SECONDS,
  arrivalState,
  arrivalWanted,
  compressedFarthestForStops,
  dayPaceMultiple,
  drawnRadiusEarthRadii,
  lightSecondsAtEarthRadii,
  lightSecondsTraveled,
  multipleAtTraveled,
  pickRingLabelSpot,
  pulseRadiusEarthRadii,
  ringRadiusEarthRadii,
  rulerRates,
  runEndLightSeconds,
  stepTraveled,
  tourLightRatePlan,
  travelDistanceEarthRadii,
  travelDistanceLunar,
} from "@/lib/scene/ruler";
import { CLOSE_PASS_DAY, FAR_DAY } from "@/lib/scene/space.fixtures";
import {
  EARTH_RADII_PER_LUNAR_DISTANCE,
  LIGHT_SECONDS_PER_LUNAR_DISTANCE,
  MOON_ORBIT_RADIUS,
} from "@/lib/scene/space";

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

describe("the pulse (guided-tour 04)", () => {
  it("its radius is the light distance traveled from Earth, not the camera's distance", () => {
    expect(pulseRadiusEarthRadii(0)).toBe(0);
    expect(pulseRadiusEarthRadii(LIGHT_SECONDS_PER_LUNAR_DISTANCE)).toBeCloseTo(
      EARTH_RADII_PER_LUNAR_DISTANCE,
      6,
    );
    expect(pulseRadiusEarthRadii(10 * LIGHT_SECONDS_PER_LUNAR_DISTANCE)).toBeCloseTo(
      10 * EARTH_RADII_PER_LUNAR_DISTANCE,
      6,
    );
    expect(pulseRadiusEarthRadii(Number.NaN)).toBe(0);
  });

  it("light seconds to a distance and back agree", () => {
    expect(lightSecondsAtEarthRadii(EARTH_RADII_PER_LUNAR_DISTANCE)).toBeCloseTo(
      LIGHT_SECONDS_PER_LUNAR_DISTANCE,
      9,
    );
    expect(pulseRadiusEarthRadii(lightSecondsAtEarthRadii(1234))).toBeCloseTo(1234, 6);
    expect(lightSecondsAtEarthRadii(-1)).toBe(0);
  });

  it("a run ends once the front has passed the farthest NEO, and never before the Moon's orbit", () => {
    const farthest = 123.78 * EARTH_RADII_PER_LUNAR_DISTANCE;
    const end = runEndLightSeconds([30, farthest, 500]);
    expect(end).toBeGreaterThan(lightSecondsAtEarthRadii(farthest));
    expect(end).toBeCloseTo(lightSecondsAtEarthRadii(farthest) * RUN_END_PAST_FARTHEST, 6);
    // A day with no NEOs: the light runs to the Moon's orbit only.
    expect(runEndLightSeconds([])).toBeCloseTo(
      LIGHT_SECONDS_PER_LUNAR_DISTANCE * RUN_END_PAST_FARTHEST,
      6,
    );
    expect(runEndLightSeconds([1.5])).toBeCloseTo(
      LIGHT_SECONDS_PER_LUNAR_DISTANCE * RUN_END_PAST_FARTHEST,
      6,
    );
  });
});

describe("the tour's light rate: 1x, then the day pace", () => {
  const farthestSeconds = (neos: readonly { missDistanceLunar: number }[]) =>
    Math.max(...neos.map((neo) => neo.missDistanceLunar)) * LIGHT_SECONDS_PER_LUNAR_DISTANCE;

  it("on the close-pass day 1x reaches the farthest NEO within 12 s, so it stays 1x", () => {
    const plan = tourLightRatePlan({
      farthestNeoLightSeconds: farthestSeconds(CLOSE_PASS_DAY),
      dayMultiple: 20,
    });
    expect(plan.initial).toBe(1);
    expect(plan.stepAtLightSeconds).toBeNull();
    for (const traveled of [0, 1, 1.3, 5, 10.5, 12]) {
      expect(multipleAtTraveled(plan, traveled)).toBe(1);
    }
  });

  it("on the far day it is 1x until the front passes the Moon's orbit, then the day pace", () => {
    const day = dayPaceMultiple(300 * EARTH_RADII_PER_LUNAR_DISTANCE);
    const plan = tourLightRatePlan({
      farthestNeoLightSeconds: farthestSeconds(FAR_DAY),
      dayMultiple: day,
    });
    expect(plan.initial).toBe(1);
    expect(plan.stepAtLightSeconds).toBeCloseTo(LIGHT_SECONDS_PER_LUNAR_DISTANCE, 9);
    expect(plan.stepTo).toBe(day);
    expect(multipleAtTraveled(plan, 0)).toBe(1);
    expect(multipleAtTraveled(plan, 1.28)).toBe(1);
    expect(multipleAtTraveled(plan, 1.29)).toBe(day);
    expect(multipleAtTraveled(plan, 150)).toBe(day);
  });

  it("the limit is about 12 s at 1x", () => {
    expect(TOUR_LIGHT_ONE_X_LIMIT_SECONDS).toBe(12);
    const at = (seconds: number) =>
      tourLightRatePlan({ farthestNeoLightSeconds: seconds, dayMultiple: 50 }).stepAtLightSeconds;
    expect(at(11.9)).toBeNull();
    expect(at(12.1)).not.toBeNull();
    // A day pace no faster than light keeps 1x.
    expect(
      tourLightRatePlan({ farthestNeoLightSeconds: 200, dayMultiple: 1 }).stepAtLightSeconds,
    ).toBeNull();
  });
});

describe("drawn radii (the compressed view)", () => {
  it("in the true layout a ring and the pulse sit at their true radius", () => {
    for (const lunar of [0.3, 1, 10, 100]) {
      expect(drawnRadiusEarthRadii(lunar, 0, 12)).toBeCloseTo(ringRadiusEarthRadii(lunar), 9);
    }
  });

  it("in the compressed layout they sit where the NEOs and the Moon's ring are drawn", () => {
    const farthest = 12;
    // The Moon's ring is drawn at 6 Earth radii compressed (DistanceModeLayer's scale).
    expect(drawnRadiusEarthRadii(1, 1, farthest)).toBeCloseTo(MOON_ORBIT_RADIUS, 9);
    for (const neo of [...FAR_DAY, ...CLOSE_PASS_DAY]) {
      expect(drawnRadiusEarthRadii(neo.missDistanceLunar, 1, farthest)).toBeCloseTo(
        tightenedCompressedDistance(neo.missDistanceLunar, farthest),
        9,
      );
    }
    // Halfway, the same straight blend the NEOs are placed by.
    expect(drawnRadiusEarthRadii(10, 0.5, farthest)).toBeCloseTo(
      (ringRadiusEarthRadii(10) + tightenedCompressedDistance(10, farthest)) / 2,
      9,
    );
  });

  it("the drawn front keeps the order of the light distances at every layout", () => {
    for (const layout of [0, 0.4, 1]) {
      let last = -Infinity;
      for (const lunar of [0, 0.3, 1, 1.8, 10, 104.59, 123.78, 1000]) {
        const r = drawnRadiusEarthRadii(lunar, layout, 15);
        expect(Number.isFinite(r)).toBe(true);
        expect(r).toBeGreaterThanOrEqual(last);
        last = r;
      }
    }
  });

  it("the compressed fit is the one the Scene draws by (same NEOs, same aspect)", () => {
    const stops = [
      { neoCenter: { x: 104.59 * EARTH_RADII_PER_LUNAR_DISTANCE, y: 0, z: 0 } },
      { neoCenter: { x: 0, y: 0, z: -123.78 * EARTH_RADII_PER_LUNAR_DISTANCE } },
    ];
    const farthest = compressedFarthestForStops(stops, 16 / 10);
    const fit = fitCompressedOverview({
      neos: [
        { missDistanceLunar: 104.59, direction: { x: 1, y: 0, z: 0 } },
        { missDistanceLunar: 123.78, direction: { x: 0, y: 0, z: -1 } },
      ],
      aspect: 16 / 10,
    });
    expect(farthest).toBeCloseTo(fit.farthest, 9);
    expect(farthest).toBeGreaterThanOrEqual(MOON_ORBIT_RADIUS);
  });
});

describe("arrival labels", () => {
  it("count down before the front and read reached after it", () => {
    expect(arrivalState(13.7, 0)).toEqual({ kind: "countdown", remainingSeconds: 13.7 });
    const mid = arrivalState(13.7, 10);
    expect(mid.kind).toBe("countdown");
    expect(mid.kind === "countdown" && mid.remainingSeconds).toBeCloseTo(3.7, 9);
    expect(arrivalState(13.7, 13.7)).toEqual({ kind: "reached" });
    expect(arrivalState(13.7, 200)).toEqual({ kind: "reached" });
  });

  it("with no light run to count against, give the light time still", () => {
    expect(arrivalState(13.7, null)).toEqual({ kind: "still", seconds: 13.7 });
  });

  it("are wanted on every NEO in the tour's light beat and while a run holds the line", () => {
    const base = { inTourLightBeat: false, runHolds: false, revealed: null };
    expect(arrivalWanted({ ...base, inTourLightBeat: true }, "a")).toBe(true);
    expect(arrivalWanted({ ...base, runHolds: true }, "a")).toBe(true);
    expect(arrivalWanted(base, "a")).toBe(false);
  });

  it("otherwise only on the revealed NEO (hover, focus or a tap)", () => {
    const rest = { inTourLightBeat: false, runHolds: false };
    expect(arrivalWanted({ ...rest, revealed: "a" }, "a")).toBe(true);
    expect(arrivalWanted({ ...rest, revealed: "a" }, "b")).toBe(false);
    expect(arrivalWanted({ ...rest, revealed: "earth" }, "a")).toBe(false);
  });
});

describe("ring label spots (guided-tour 04, fix 1)", () => {
  const viewport = { width: 390, height: 844 };
  const box = (x: number, y: number) => ({ x0: x - 40, y0: y - 8, x1: x + 40, y1: y + 8 });

  it("takes the far side when it is clear", () => {
    expect(pickRingLabelSpot([box(195, 300), box(250, 320)], [], viewport)).toBe(0);
  });

  it("moves round the ring past a NEO stack in the way (the phone's far day: all three hid)", () => {
    const stack = { x0: 120, y0: 280, x1: 300, y1: 330 };
    expect(pickRingLabelSpot([box(195, 300), box(250, 310), box(100, 400)], [stack], viewport)).toBe(2);
  });

  it("skips spots off screen or over the bottom controls, and gives way when none is clear", () => {
    expect(pickRingLabelSpot([box(10, 300), box(195, 800), box(195, 300)], [], viewport)).toBe(2);
    expect(pickRingLabelSpot([box(195, 300)], [box(195, 300)], viewport)).toBeNull();
    expect(pickRingLabelSpot([], [], viewport)).toBeNull();
  });
});
