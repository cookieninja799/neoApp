import { describe, expect, it } from "vitest";
import {
  advanceTrackPosition,
  computeApparentAngularDiameterRad,
  createCameraTrack,
  easeTrackMove,
  getFirstVisitLandingStop,
  getPoseAtTrackPosition,
  getPullbackDurationSec,
  getReducedMotionPath,
  interpolateTrackPosition,
  stepNeoView,
  stepStop,
  DEFAULT_CAMERA_FOV_DEG,
  DEFAULT_EARTH_RADIUS,
  DEFAULT_EARTH_SHARE,
  DEFAULT_FIRST_VISIT_STOP,
  DEFAULT_MAX_DEPTH_RATIO,
  DEFAULT_MOON_ORBIT_RADIUS,
  DEFAULT_NEO_STANDOFF_RADII,
  DEFAULT_PULLBACK_DURATION_SEC,
  DEFAULT_STOP_MERGE_FACTOR,
  DEFAULT_TODAY_STOP_MODE,
  type TrackInput,
} from "@/lib/scene/track";

// Fixtures defined inline as plain numbers (no import from space.ts).
// Close-pass day: nearest ~18 ER (~0.3 LD), farthest ~480 ER (~8 LD).
const CLOSE_PASS_NEOS = [
  { id: "close-1", distance: 18, radius: 0.000012 },
  { id: "close-2", distance: 95, radius: 0.000025 },
  { id: "close-3", distance: 480, radius: 0.00004 },
] as const;

// Far day: every NEO beyond 6,000 Earth radii (~100 LD).
const FAR_DAY_NEOS = [
  { id: "far-1", distance: 6200, radius: 0.000015 },
  { id: "far-2", distance: 9800, radius: 0.00003 },
  { id: "far-3", distance: 14500, radius: 0.00005 },
] as const;

const DESKTOP_ASPECT = 1280 / 800;
const PHONE_ASPECT = 390 / 844;

function vectorLength(v: { x: number; y: number; z: number }): number {
  return Math.hypot(v.x, v.y, v.z);
}

describe("track module constants", () => {
  it("exports named defaults matching the spec", () => {
    expect(DEFAULT_EARTH_RADIUS).toBe(1);
    expect(DEFAULT_MOON_ORBIT_RADIUS).toBeCloseTo(60.336, 3);
    expect(DEFAULT_CAMERA_FOV_DEG).toBe(45);
    expect(DEFAULT_EARTH_SHARE).toBeCloseTo(0.4, 6);
    expect(DEFAULT_NEO_STANDOFF_RADII).toBe(4);
    expect(DEFAULT_PULLBACK_DURATION_SEC).toBe(6);
    expect(DEFAULT_STOP_MERGE_FACTOR).toBe(1.5);
    expect(DEFAULT_MAX_DEPTH_RATIO).toBeLessThanOrEqual(1e5);
    expect(DEFAULT_MAX_DEPTH_RATIO).toBeGreaterThan(0);
  });
});

describe("track position and pose properties", () => {
  it("produces finite poses with monotonically rising camera distance and bounded depth ratio across [0, 1]", () => {
    const input: TrackInput = {
      neos: CLOSE_PASS_NEOS,
      aspect: DESKTOP_ASPECT,
    };
    const track = createCameraTrack(input);

    let prevDistance = 0;
    const steps = 100;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const pose = getPoseAtTrackPosition(track, u);

      expect(Number.isFinite(pose.position.x)).toBe(true);
      expect(Number.isFinite(pose.position.y)).toBe(true);
      expect(Number.isFinite(pose.position.z)).toBe(true);
      expect(Number.isFinite(pose.lookAt.x)).toBe(true);
      expect(Number.isFinite(pose.lookAt.y)).toBe(true);
      expect(Number.isFinite(pose.lookAt.z)).toBe(true);
      expect(Number.isFinite(pose.near)).toBe(true);
      expect(Number.isFinite(pose.far)).toBe(true);

      expect(pose.near).toBeGreaterThan(0);
      expect(pose.far).toBeGreaterThan(pose.near);
      expect(pose.far / pose.near).toBeLessThanOrEqual(
        DEFAULT_MAX_DEPTH_RATIO + 1e-6
      );

      const distance = vectorLength(pose.position);
      expect(distance).toBeGreaterThan(prevDistance);
      prevDistance = distance;
    }

    // Far end is at least 2.5x farthest NEO and at least 3.8x Moon's orbit.
    const farPose = getPoseAtTrackPosition(track, 1);
    const farDistance = vectorLength(farPose.position);
    expect(farDistance).toBeGreaterThanOrEqual(480 * 2.5);
    expect(farDistance).toBeGreaterThanOrEqual(DEFAULT_MOON_ORBIT_RADIUS * 3.8);
  });

  it("matches each on-track stop pose at that stop's trackPosition with no jump across boundaries", () => {
    const track = createCameraTrack({
      neos: FAR_DAY_NEOS,
      aspect: DESKTOP_ASPECT,
    });

    for (const stop of track.trackStops) {
      const atStop = getPoseAtTrackPosition(track, stop.trackPosition);
      expect(atStop.position.x).toBeCloseTo(stop.pose.position.x, 8);
      expect(atStop.position.y).toBeCloseTo(stop.pose.position.y, 8);
      expect(atStop.position.z).toBeCloseTo(stop.pose.position.z, 8);
      expect(atStop.near).toBeCloseTo(stop.pose.near, 8);
      expect(atStop.far).toBeCloseTo(stop.pose.far, 8);

      // Continuity across the stop boundary at a fine step.
      const eps = 1e-4;
      const before = getPoseAtTrackPosition(
        track,
        Math.max(0, stop.trackPosition - eps)
      );
      const after = getPoseAtTrackPosition(
        track,
        Math.min(1, stop.trackPosition + eps)
      );
      const dAt = vectorLength(atStop.position);
      const dBefore = vectorLength(before.position);
      const dAfter = vectorLength(after.position);

      expect(Math.abs(dAt - dBefore) / dAt).toBeLessThan(0.01);
      expect(Math.abs(dAfter - dAt) / dAt).toBeLessThan(0.01);
    }
  });
});

describe("framing at Earth and Today stops", () => {
  it("frames Earth at >= 40% of the shorter viewport side at the Earth stop on desktop and phone", () => {
    for (const aspect of [DESKTOP_ASPECT, PHONE_ASPECT]) {
      const track = createCameraTrack({
        neos: CLOSE_PASS_NEOS,
        aspect,
      });
      const earthStop = track.trackStops.find((s) => s.kind === "earth");
      expect(earthStop).toBeDefined();

      const d = vectorLength(earthStop!.pose.position);
      const halfV = (DEFAULT_CAMERA_FOV_DEG * Math.PI) / 360;
      const tanHalfShort = Math.min(Math.tan(halfV), Math.tan(halfV) * aspect);
      // Projected diameter share of the shorter viewport side (flat-disc lower bound).
      const diameterShare = DEFAULT_EARTH_RADIUS / (d * tanHalfShort);

      expect(diameterShare).toBeGreaterThanOrEqual(DEFAULT_EARTH_SHARE - 0.005);
      expect(diameterShare).toBeLessThanOrEqual(DEFAULT_EARTH_SHARE + 0.02);
    }
  });

  it("fits every NEO and the Moon's orbit inside the Today stop frame for close-pass and far days on desktop and phone", () => {
    const cases = [
      { label: "close-pass desktop", neos: CLOSE_PASS_NEOS, aspect: DESKTOP_ASPECT },
      { label: "close-pass phone", neos: CLOSE_PASS_NEOS, aspect: PHONE_ASPECT },
      { label: "far-day desktop", neos: FAR_DAY_NEOS, aspect: DESKTOP_ASPECT },
      { label: "far-day phone", neos: FAR_DAY_NEOS, aspect: PHONE_ASPECT },
    ];

    for (const c of cases) {
      const track = createCameraTrack({
        neos: c.neos,
        aspect: c.aspect,
      });
      const todayStop = track.trackStops.find((s) => s.kind === "today");
      expect(todayStop, c.label).toBeDefined();

      const d = vectorLength(todayStop!.pose.position);
      const halfV = (DEFAULT_CAMERA_FOV_DEG * Math.PI) / 360;
      const halfH = Math.atan(Math.tan(halfV) * c.aspect);
      const maxFitRadius = Math.max(
        DEFAULT_MOON_ORBIT_RADIUS,
        ...c.neos.map((n) => n.distance + n.radius)
      );

      // Sphere of maxFitRadius centered at Earth projects strictly inside both axes.
      expect(d * Math.sin(halfV), `${c.label} vertical`).toBeGreaterThan(
        maxFitRadius
      );
      expect(d * Math.sin(halfH), `${c.label} horizontal`).toBeGreaterThan(
        maxFitRadius
      );
    }
  });
});

describe("stop merging and edge-case days", () => {
  it("merges on-track stops closer than a factor of 1.5 in camera distance", () => {
    // Nearest NEO right near Moon's orbit (65 ER vs 60.336 ER -> ratio ~1.08 < 1.5).
    const nearMoonTrack = createCameraTrack({
      neos: [
        { id: "a", distance: 65, radius: 0.00002 },
        { id: "b", distance: 400, radius: 0.00003 },
      ],
      aspect: DESKTOP_ASPECT,
    });
    expect(nearMoonTrack.trackStops.map((s) => s.kind)).toEqual([
      "earth",
      "moon",
      "today",
    ]);

    // Nearest NEO within 1.5x of farthest NEO (7000 vs 8000 -> ratio 1.14 < 1.5).
    const nearTodayTrack = createCameraTrack({
      neos: [
        { id: "a", distance: 7000, radius: 0.00002 },
        { id: "b", distance: 8000, radius: 0.00003 },
      ],
      aspect: DESKTOP_ASPECT,
    });
    expect(nearTodayTrack.trackStops.map((s) => s.kind)).toEqual([
      "earth",
      "moon",
      "today",
    ]);

    // Every pair of adjacent on-track stops respects the 1.5x minimum separation.
    for (const track of [nearMoonTrack, nearTodayTrack]) {
      for (let i = 1; i < track.trackStops.length; i++) {
        const ratio =
          track.trackStops[i].distance / track.trackStops[i - 1].distance;
        expect(ratio).toBeGreaterThanOrEqual(DEFAULT_STOP_MERGE_FACTOR);
      }
    }
  });

  it("reduces a zero-NEO day to Earth and Moon without throwing", () => {
    const track = createCameraTrack({
      neos: [],
      aspect: DESKTOP_ASPECT,
    });

    expect(track.trackStops.map((s) => s.kind)).toEqual(["earth", "moon"]);
    expect(track.neoStops).toEqual([]);
    expect(track.stops).toHaveLength(2);
    expect(track.maxDistance).toBeGreaterThanOrEqual(
      DEFAULT_MOON_ORBIT_RADIUS * 3.8
    );

    const pose = getPoseAtTrackPosition(track, 0.5);
    expect(Number.isFinite(pose.position.z)).toBe(true);
    expect(pose.far / pose.near).toBeLessThanOrEqual(
      DEFAULT_MAX_DEPTH_RATIO + 1e-6
    );
  });

  it("handles a one-NEO day cleanly with Earth, Moon, and the one NEO view", () => {
    const track = createCameraTrack({
      neos: [{ id: "solo", distance: 55, radius: 0.00002 }],
      aspect: DESKTOP_ASPECT,
    });

    expect(track.trackStops.map((s) => s.kind)).toEqual(["earth", "moon"]);
    expect(track.neoStops).toHaveLength(1);
    expect(track.neoStops[0].neoId).toBe("solo");
  });
});

describe("NEO views and apparent angular size", () => {
  it("computes Earth apparent angular diameter using 2 * atan(radius / distance)", () => {
    // At 1 lunar distance (60.336 Earth radii), Earth is ~1.90 degrees across (spec Testing Decisions).
    const radAt1Ld = computeApparentAngularDiameterRad(
      DEFAULT_EARTH_RADIUS,
      DEFAULT_MOON_ORBIT_RADIUS
    );
    const degAt1Ld = (radAt1Ld * 180) / Math.PI;
    expect(degAt1Ld).toBeCloseTo(1.9, 2);

    // At 100 lunar distances, Earth is ~0.019 degrees across.
    const radAt100Ld = computeApparentAngularDiameterRad(
      DEFAULT_EARTH_RADIUS,
      DEFAULT_MOON_ORBIT_RADIUS * 100
    );
    const degAt100Ld = (radAt100Ld * 180) / Math.PI;
    expect(degAt100Ld).toBeCloseTo(0.019, 3);
    expect(radAt100Ld).toBeLessThan(radAt1Ld);
  });

  it("creates one NEO view per NEO ordered nearest to farthest, standing off by 4 NEO radii and looking at Earth", () => {
    const track = createCameraTrack({
      neos: [
        {
          id: "outer",
          distance: 480,
          radius: 0.00004,
          direction: { x: 0, y: 0.6, z: 0.8 },
        },
        {
          id: "inner",
          distance: 18,
          radius: 0.000012,
          direction: { x: 1, y: 0, z: 0 },
        },
      ],
      aspect: DESKTOP_ASPECT,
    });

    expect(track.neoStops.map((s) => s.neoId)).toEqual(["inner", "outer"]);

    for (const stop of track.neoStops) {
      expect(stop.standOffDistance).toBeCloseTo(
        DEFAULT_NEO_STANDOFF_RADII * stop.neoRadius,
        12
      );
      // Look-at points directly at Earth (origin).
      expect(stop.pose.lookAt).toEqual({ x: 0, y: 0, z: 0 });

      // Camera stands at the NEO's side, so look direction points back toward Earth.
      const toEarthX = stop.pose.lookAt.x - stop.pose.position.x;
      const toEarthY = stop.pose.lookAt.y - stop.pose.position.y;
      const toEarthZ = stop.pose.lookAt.z - stop.pose.position.z;
      const distToEarth = Math.hypot(toEarthX, toEarthY, toEarthZ);
      expect(distToEarth).toBeGreaterThan(0);
      expect(Number.isFinite(distToEarth)).toBe(true);

      // Apparent angular diameter equals 2 * atan(R / d).
      expect(stop.earthAngularDiameterRad).toBeCloseTo(
        computeApparentAngularDiameterRad(
          DEFAULT_EARTH_RADIUS,
          stop.neoDistance
        ),
        12
      );

      // Bounded depth ratio.
      expect(stop.pose.near).toBeGreaterThan(0);
      expect(stop.pose.far).toBeGreaterThan(stop.pose.near);
      expect(stop.pose.far / stop.pose.near).toBeLessThanOrEqual(
        DEFAULT_MAX_DEPTH_RATIO + 1e-6
      );
    }
  });
});

describe("navigation, playback, easing, and reduced motion", () => {
  it("steps forward and backward between stops and does nothing past the ends", () => {
    const track = createCameraTrack({
      neos: CLOSE_PASS_NEOS,
      aspect: DESKTOP_ASPECT,
    });

    const first = track.stops[0];
    const second = track.stops[1];
    const last = track.stops[track.stops.length - 1];

    expect(stepStop(track, first.id, "prev").id).toBe(first.id);
    expect(stepStop(track, first.id, "next").id).toBe(second.id);
    expect(stepStop(track, second.id, "prev").id).toBe(first.id);
    expect(stepStop(track, last.id, "next").id).toBe(last.id);
  });

  it("steps between NEO views nearest to farthest and stops at the ends without wrapping", () => {
    const track = createCameraTrack({
      neos: CLOSE_PASS_NEOS,
      aspect: DESKTOP_ASPECT,
    });

    expect(stepNeoView(track, null, "next")?.neoId).toBe("close-1");
    expect(stepNeoView(track, "close-1", "next")?.neoId).toBe("close-2");
    expect(stepNeoView(track, "close-2", "next")?.neoId).toBe("close-3");
    // At the last NEO: stops (clamps), does not wrap.
    expect(stepNeoView(track, "close-3", "next")?.neoId).toBe("close-3");
    // At the first NEO: stops (clamps), does not wrap.
    expect(stepNeoView(track, "close-1", "prev")?.neoId).toBe("close-1");
    expect(stepNeoView(track, "close-3", "prev")?.neoId).toBe("close-2");

    // Zero-NEO day returns null without throwing.
    const emptyTrack = createCameraTrack({ neos: [], aspect: DESKTOP_ASPECT });
    expect(stepNeoView(emptyTrack, null, "next")).toBeNull();
    expect(stepNeoView(emptyTrack, "missing", "prev")).toBeNull();
  });

  it("advances track position by playback rate multiple and keeps pull-back duration <= 6 seconds at 1x", () => {
    const u0 = 0.1;
    const u1x = advanceTrackPosition(u0, 0.5, 1);
    const u20x = advanceTrackPosition(u0, 0.5, 20);
    expect(u1x).toBeGreaterThan(u0);
    expect(u20x).toBeGreaterThan(u1x);
    expect(u20x - u0).toBeCloseTo(
      Math.min(1 - u0, (u1x - u0) * 20),
      10
    );

    // Clamps to [0, 1].
    expect(advanceTrackPosition(0.95, 10, 1)).toBe(1);
    expect(advanceTrackPosition(0.05, 10, -1)).toBe(0);

    for (const neos of [CLOSE_PASS_NEOS, FAR_DAY_NEOS]) {
      const track = createCameraTrack({ neos, aspect: DESKTOP_ASPECT });
      const duration1x = getPullbackDurationSec(track, 1);
      expect(duration1x).toBeGreaterThan(0);
      expect(duration1x).toBeLessThanOrEqual(DEFAULT_PULLBACK_DURATION_SEC);

      const duration20x = getPullbackDurationSec(track, 20);
      expect(duration20x).toBeCloseTo(duration1x / 20, 10);
    }
  });

  it("eases smoothly between stops from 0 to 1", () => {
    expect(easeTrackMove(0)).toBe(0);
    expect(easeTrackMove(0.5)).toBeCloseTo(0.5, 10);
    expect(easeTrackMove(1)).toBe(1);
    expect(easeTrackMove(0.25)).toBeLessThan(0.25);
    expect(easeTrackMove(0.75)).toBeGreaterThan(0.75);

    expect(interpolateTrackPosition(0.2, 0.8, 0)).toBeCloseTo(0.2, 10);
    expect(interpolateTrackPosition(0.2, 0.8, 0.5)).toBeCloseTo(0.5, 10);
    expect(interpolateTrackPosition(0.2, 0.8, 1)).toBeCloseTo(0.8, 10);
  });

  it("returns only stop poses with no in-between poses for reduced motion and lands on Today", () => {
    const track = createCameraTrack({
      neos: FAR_DAY_NEOS,
      aspect: DESKTOP_ASPECT,
    });

    const reduced = getReducedMotionPath(track);
    expect(reduced.landingStop.kind).toBe("today");
    expect(reduced.stops).toHaveLength(track.stops.length);
    for (let i = 0; i < track.stops.length; i++) {
      expect(reduced.stops[i].id).toBe(track.stops[i].id);
      expect(reduced.stops[i].pose).toEqual(track.stops[i].pose);
    }

    expect(getFirstVisitLandingStop(track, true).kind).toBe("today");
    expect(getFirstVisitLandingStop(track, false).kind).toBe(
      DEFAULT_FIRST_VISIT_STOP
    );
    expect(DEFAULT_TODAY_STOP_MODE).toBe("all-neos");

    // Zero-NEO day reduced-motion landing falls back to Moon cleanly.
    const emptyTrack = createCameraTrack({ neos: [], aspect: DESKTOP_ASPECT });
    expect(getReducedMotionPath(emptyTrack).landingStop.kind).toBe("moon");
  });
});
