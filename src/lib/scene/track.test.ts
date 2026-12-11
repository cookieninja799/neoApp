import { describe, expect, it } from "vitest";
import {
  advanceTrackPosition,
  composeCameraElevation,
  computeApparentAngularDiameterRad,
  createCameraTrack,
  elevationAtTrackPosition,
  CAMERA_DRAG_OFFSET_MAX_RAD,
  CAMERA_ELEVATION_MAX_RAD,
  CAMERA_ELEVATION_MIN_RAD,
  DEFAULT_CAMERA_ELEVATION_RAD,
  TRACK_ELEVATION_AT_EARTH_RAD,
  TRACK_ELEVATION_AT_TODAY_RAD,
  easeTrackMove,
  getFirstVisitLandingStop,
  getPoseAtTrackPosition,
  getPullbackDurationSec,
  getReducedMotionPath,
  getTodayStop,
  interpolateTrackPosition,
  stepNeoView,
  stepStop,
  DEFAULT_CAMERA_FOV_DEG,
  DEFAULT_EARTH_RADIUS,
  DEFAULT_EARTH_SHARE,
  DEFAULT_FIRST_VISIT_STOP,
  DEFAULT_MAX_DEPTH_RATIO,
  DEFAULT_MOON_ORBIT_RADIUS,
  DEFAULT_NEO_NEAR_FRONT_FRACTION,
  DEFAULT_NEO_STANDOFF_RADII,
  DEFAULT_PULLBACK_DURATION_SEC,
  DEFAULT_STOP_MERGE_FACTOR,
  DEFAULT_TODAY_STOP_MODE,
  NEO_VIEW_CAPTION_LAYOUT,
  NEO_VIEW_DEPTH_STRATEGY,
  NEO_VIEW_ROCK_REACH,
  NEO_VIEW_SHARE,
  NEO_VIEW_SUN_DIRECTION,
  neoViewCaptionBox,
  neoViewCaptionCss,
  neoViewLayouts,
  placeNeoViewCamera,
  type CameraPose,
  type NeoViewStop,
  type TrackInput,
  type TrackVec3,
} from "@/lib/scene/track";
import { buildRockGeometry } from "@/components/Scene/rockGeometry";
import { SUN_DIRECTION } from "@/components/Scene/earthShaders";
import {
  apparentAngularDiameter,
  EARTH_RADIUS_KM,
  mapNeosToSpace,
} from "@/lib/scene/space";
import { CLOSE_PASS_DAY, FAR_DAY } from "@/lib/scene/space.fixtures";
import { toTrackInput } from "@/lib/scene/trackAdapter";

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

function vectorLength(v: TrackVec3): number {
  return Math.hypot(v.x, v.y, v.z);
}

function sub(a: TrackVec3, b: TrackVec3): TrackVec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function dot(a: TrackVec3, b: TrackVec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function cross(a: TrackVec3, b: TrackVec3): TrackVec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function normalize(v: TrackVec3): TrackVec3 {
  const len = vectorLength(v);
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

/**
 * Plain pinhole camera projection of an origin-centered disc of `radius`
 * onto the shorter viewport axis, computed directly from `pose.position` and `pose.lookAt`.
 */
function projectEarthShareOfShorterSide(
  pose: CameraPose,
  earthRadius: number,
  fovDeg: number,
  aspect: number
): number {
  const forward = normalize(sub(pose.lookAt, pose.position));
  const worldUp: TrackVec3 = { x: 0, y: 1, z: 0 };
  const right = normalize(cross(forward, worldUp));
  const up = cross(right, forward);

  const tanHalfV = Math.tan((fovDeg * Math.PI) / 360);
  const tanHalfH = tanHalfV * aspect;

  // Measure across height for landscape (aspect >= 1) and width for portrait (aspect < 1).
  const axis = aspect >= 1 ? up : right;
  const tanHalfAxis = aspect >= 1 ? tanHalfV : tanHalfH;

  const plusLimb: TrackVec3 = {
    x: axis.x * earthRadius,
    y: axis.y * earthRadius,
    z: axis.z * earthRadius,
  };
  const minusLimb: TrackVec3 = {
    x: -axis.x * earthRadius,
    y: -axis.y * earthRadius,
    z: -axis.z * earthRadius,
  };

  const toPlus = sub(plusLimb, pose.position);
  const toMinus = sub(minusLimb, pose.position);

  const ndcPlus = dot(toPlus, axis) / (dot(toPlus, forward) * tanHalfAxis);
  const ndcMinus = dot(toMinus, axis) / (dot(toMinus, forward) * tanHalfAxis);

  // NDC spans [-1, 1] (total width 2), so diameter share is |ndcPlus - ndcMinus| / 2.
  return Math.abs(ndcPlus - ndcMinus) / 2;
}

describe("track module constants", () => {
  it("exports named defaults matching the spec", () => {
    expect(DEFAULT_EARTH_RADIUS).toBe(1);
    expect(DEFAULT_MOON_ORBIT_RADIUS).toBeCloseTo(60.336, 3);
    expect(DEFAULT_CAMERA_FOV_DEG).toBe(45);
    // Ticket 15, at the user's word: the opening Earth is plainly the subject (was 0.4).
    expect(DEFAULT_EARTH_SHARE).toBeCloseTo(0.8, 6);
    expect(DEFAULT_NEO_STANDOFF_RADII).toBe(4);
    expect(DEFAULT_NEO_NEAR_FRONT_FRACTION).toBeGreaterThan(0);
    expect(DEFAULT_NEO_NEAR_FRONT_FRACTION).toBeLessThan(1);
    // Guided tour 05 (prototype C): the rock fills about half the frame (was a third).
    expect(NEO_VIEW_SHARE).toBe(0.5);
    expect(NEO_VIEW_DEPTH_STRATEGY).toBe("logarithmic-depth-buffer");
    expect(DEFAULT_PULLBACK_DURATION_SEC).toBe(6);
    expect(DEFAULT_STOP_MERGE_FACTOR).toBe(1.5);
    expect(DEFAULT_MAX_DEPTH_RATIO).toBeLessThanOrEqual(1e5);
    expect(DEFAULT_MAX_DEPTH_RATIO).toBeGreaterThan(0);
  });

  it("pins the caption's place at a NEO view (guided tour 05: a column beside the rock, the bottom edge on a phone)", () => {
    // Chosen from master's tour at 1280 by 800 and 390 by 844 (title card bottom 94, Skip and Next
    // from 740): the column starts under the title card and ends above the tour's buttons.
    expect(NEO_VIEW_CAPTION_LAYOUT).toEqual({
      desktop: { insetX: 0.0125, width: 0.3, topPx: 112, bottomPx: 88 },
      phone: { topFraction: 0.62, insetPx: 12, bottomPx: 72 },
    });
    expect(neoViewCaptionBox("left", 1280, 800)).toEqual({ left: 16, right: 400, top: 112, bottom: 712 });
    expect(neoViewCaptionBox("right", 1280, 800)).toEqual({ left: 880, right: 1264, top: 112, bottom: 712 });
    const phone = neoViewCaptionBox("bottom", 390, 844);
    expect(phone.left).toBe(12);
    expect(phone.right).toBe(378);
    expect(phone.top).toBeCloseTo(523.28, 6);
    expect(phone.bottom).toBe(772);
  });

  it("gives the HUD the caption's place as CSS from the same numbers as its box", () => {
    expect(neoViewCaptionCss("left")).toEqual({ left: "1.25%", width: "30%", top: "112px", bottom: "88px" });
    expect(neoViewCaptionCss("right")).toEqual({ right: "1.25%", width: "30%", top: "112px", bottom: "88px" });
    expect(neoViewCaptionCss("bottom")).toEqual({ left: "12px", right: "12px", top: "62%", bottom: "72px" });
  });

  it("renders the caption's CSS to the very box the pose keeps clear, at every size", () => {
    const resolve = (value: string | undefined, of: number) =>
      value === undefined ? undefined : value.endsWith("%") ? (parseFloat(value) / 100) * of : parseFloat(value);
    for (const [width, height] of [[1280, 800], [1877, 1057], [390, 844], [390, 664]]) {
      for (const side of ["left", "right", "bottom"] as const) {
        const css = neoViewCaptionCss(side);
        const left = resolve(css.left, width);
        const right = resolve(css.right, width);
        const w = resolve(css.width, width);
        const box = {
          left: left ?? width - right! - w!,
          right: right !== undefined ? width - right : left! + w!,
          top: resolve(css.top, height)!,
          bottom: height - resolve(css.bottom, height)!,
        };
        const expected = neoViewCaptionBox(side, width, height);
        for (const key of ["left", "right", "top", "bottom"] as const) {
          expect(box[key], `${side} ${width}x${height} ${key}`).toBeCloseTo(expected[key], 6);
        }
      }
    }
  });

  it("mirrors the two layouts across the middle, the caption on the other side", () => {
    for (const aspect of [1, 1280 / 800, 1877 / 1057, 390 / 844]) {
      const [first, mirror] = neoViewLayouts(aspect);
      expect(mirror.rock.x).toBeCloseTo(1 - first.rock.x, 12);
      expect(mirror.earth.x).toBeCloseTo(1 - first.earth.x, 12);
      expect(mirror.rock.y).toBe(first.rock.y);
      expect(mirror.earth.y).toBe(first.earth.y);
    }
    expect(neoViewLayouts(1280 / 800).map((l) => l.captionSide)).toEqual(["left", "right"]);
    expect(neoViewLayouts(390 / 844).map((l) => l.captionSide)).toEqual(["bottom", "bottom"]);
  });

  it("uses the desktop column from a square viewport up, and the bottom edge only below it", () => {
    expect(neoViewLayouts(1.2)[0].captionSide).toBe("left");
    expect(neoViewLayouts(0.99)[0].captionSide).toBe("bottom");
  });

  it("keeps a narrow desktop's rock a gap and its half reach right of the caption column", () => {
    // At aspect 1 the half reach is 0.5 x 1.25 / 2 = 0.3125 of the width: 0.0125 + 0.3 + 0.0125 + 0.3125.
    expect(neoViewLayouts(1)[0].rock.x).toBeCloseTo(0.6375, 12);
    // Wide enough, the rock sits at its least x.
    expect(neoViewLayouts(1877 / 1057)[0].rock.x).toBeCloseTo(0.56, 12);
  });

  it("copies the Scene's sun direction (lib imports nothing from components)", () => {
    expect([NEO_VIEW_SUN_DIRECTION.x, NEO_VIEW_SUN_DIRECTION.y, NEO_VIEW_SUN_DIRECTION.z]).toEqual([
      ...SUN_DIRECTION,
    ]);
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

  it("matches each on-track stop pose, logarithmic mapping, and continuity (distance, near, far) across both days and viewports", () => {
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
      const logMin = Math.log(track.minDistance);
      const logMax = Math.log(track.maxDistance);

      for (const stop of track.trackStops) {
        const atStop = getPoseAtTrackPosition(track, stop.trackPosition);
        expect(atStop.position.x, c.label).toBeCloseTo(stop.pose.position.x, 8);
        expect(atStop.position.y, c.label).toBeCloseTo(stop.pose.position.y, 8);
        expect(atStop.position.z, c.label).toBeCloseTo(stop.pose.position.z, 8);
        expect(atStop.near, c.label).toBeCloseTo(stop.pose.near, 8);
        expect(atStop.far, c.label).toBeCloseTo(stop.pose.far, 8);

        // Independent check against the logarithmic distance formula.
        const expectedLogDistance = Math.exp(
          logMin + (logMax - logMin) * stop.trackPosition
        );
        const dAt = vectorLength(atStop.position);
        expect(dAt, c.label).toBeCloseTo(stop.distance, 6);
        expect(dAt, c.label).toBeCloseTo(expectedLogDistance, 6);

        // Continuity across the stop boundary at a fine step for distance, near, and far.
        const eps = 1e-4;
        const before = getPoseAtTrackPosition(
          track,
          Math.max(0, stop.trackPosition - eps)
        );
        const after = getPoseAtTrackPosition(
          track,
          Math.min(1, stop.trackPosition + eps)
        );
        const dBefore = vectorLength(before.position);
        const dAfter = vectorLength(after.position);

        expect(Math.abs(dAt - dBefore) / dAt, `${c.label} dist before`).toBeLessThan(0.01);
        expect(Math.abs(dAfter - dAt) / dAt, `${c.label} dist after`).toBeLessThan(0.01);
        expect(
          Math.abs(atStop.near - before.near) / atStop.near,
          `${c.label} near before`
        ).toBeLessThan(0.01);
        expect(
          Math.abs(after.near - atStop.near) / atStop.near,
          `${c.label} near after`
        ).toBeLessThan(0.01);
        expect(
          Math.abs(atStop.far - before.far) / atStop.far,
          `${c.label} far before`
        ).toBeLessThan(0.01);
        expect(
          Math.abs(after.far - atStop.far) / atStop.far,
          `${c.label} far after`
        ).toBeLessThan(0.01);
      }
    }
  });
});

describe("framing at Earth and Today stops", () => {
  it("frames Earth's flat disc at 80% of the shorter viewport side at the Earth stop on desktop and phone (ticket 15)", () => {
    for (const aspect of [DESKTOP_ASPECT, PHONE_ASPECT]) {
      const track = createCameraTrack({
        neos: CLOSE_PASS_NEOS,
        aspect,
      });
      const earthStop = track.trackStops.find((s) => s.kind === "earth");
      expect(earthStop).toBeDefined();

      const projectedShare = projectEarthShareOfShorterSide(
        earthStop!.pose,
        DEFAULT_EARTH_RADIUS,
        DEFAULT_CAMERA_FOV_DEG,
        aspect
      );

      // +/-0.005 allows floating-point rounding while verifying the projected Earth disc matches 80% of the shorter side.
      expect(projectedShare).toBeGreaterThanOrEqual(0.8 - 0.005);
      expect(projectedShare).toBeLessThanOrEqual(0.8 + 0.005);

      // The track's near end stays min(2.75, Earth stop).
      expect(track.minDistance).toBeCloseTo(Math.min(2.75, earthStop!.distance), 10);
    }

    // 1 / (0.8 * tan(22.5 deg)) = 3.018 Earth radii at 1280 by 800; 6.53 at 390 by 844 (the width is shorter).
    const desktopEarth = createCameraTrack({ neos: CLOSE_PASS_NEOS, aspect: DESKTOP_ASPECT })
      .trackStops.find((s) => s.kind === "earth")!;
    expect(Math.abs(desktopEarth.distance - 3.018)).toBeLessThan(0.005);
    const phoneEarth = createCameraTrack({ neos: CLOSE_PASS_NEOS, aspect: PHONE_ASPECT })
      .trackStops.find((s) => s.kind === "earth")!;
    expect(Math.abs(phoneEarth.distance - 6.53)).toBeLessThan(0.01);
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

  it("frames the nearest NEO and Earth instead of the farthest NEO when todayStopMode is nearest-neo", () => {
    const allNeosTrack = createCameraTrack({
      neos: FAR_DAY_NEOS,
      aspect: DESKTOP_ASPECT,
      todayStopMode: "all-neos",
    });
    const nearestOnlyTrack = createCameraTrack({
      neos: FAR_DAY_NEOS,
      aspect: DESKTOP_ASPECT,
      todayStopMode: "nearest-neo",
    });

    const allToday = getTodayStop(allNeosTrack);
    const nearestToday = getTodayStop(nearestOnlyTrack);

    // Nearest-neo mode pulls back much less than all-neos mode (6,200 ER vs 14,500 ER).
    expect(nearestToday.distance).toBeLessThan(allToday.distance * 0.6);

    // Nearest NEO and Earth are strictly inside the nearest-neo Today frame.
    const halfV = (DEFAULT_CAMERA_FOV_DEG * Math.PI) / 360;
    const halfH = Math.atan(Math.tan(halfV) * DESKTOP_ASPECT);
    const nearestRadius = FAR_DAY_NEOS[0].distance + FAR_DAY_NEOS[0].radius;
    expect(nearestToday.distance * Math.sin(halfV)).toBeGreaterThan(nearestRadius);
    expect(nearestToday.distance * Math.sin(halfH)).toBeGreaterThan(nearestRadius);
  });
});

describe("elevation that rises along the track (ticket 15)", () => {
  // The fixture days as the Scene builds them, and the inline ones, at both sizes.
  const cases = [
    { label: "close-pass fixture desktop", input: toTrackInput(mapNeosToSpace(CLOSE_PASS_DAY, 0), DESKTOP_ASPECT) },
    { label: "close-pass fixture phone", input: toTrackInput(mapNeosToSpace(CLOSE_PASS_DAY, 0), PHONE_ASPECT) },
    { label: "far-day fixture desktop", input: toTrackInput(mapNeosToSpace(FAR_DAY, 0), DESKTOP_ASPECT) },
    { label: "far-day fixture phone", input: toTrackInput(mapNeosToSpace(FAR_DAY, 0), PHONE_ASPECT) },
    { label: "inline close-pass desktop", input: { neos: CLOSE_PASS_NEOS, aspect: DESKTOP_ASPECT } },
    { label: "inline far-day phone", input: { neos: FAR_DAY_NEOS, aspect: PHONE_ASPECT } },
    { label: "zero NEOs", input: { neos: [], aspect: DESKTOP_ASPECT } },
  ];

  function poseElevation(pose: CameraPose): number {
    return Math.asin(pose.position.y / vectorLength(pose.position));
  }

  it("names the ends: about 9 degrees at the Earth stop, about 55 at Today, and the overview elevation is Today's", () => {
    expect(TRACK_ELEVATION_AT_EARTH_RAD).toBeCloseTo(0.16, 10);
    expect(TRACK_ELEVATION_AT_TODAY_RAD).toBeCloseTo(0.96, 10);
    expect(DEFAULT_CAMERA_ELEVATION_RAD).toBe(TRACK_ELEVATION_AT_TODAY_RAD);
  });

  it("is about 0.16 rad at the Earth stop and about 0.96 at Today (within 0.001 rad), on every day and size", () => {
    for (const c of cases) {
      const track = createCameraTrack(c.input);
      const earth = track.trackStops.find((s) => s.kind === "earth")!;
      const today = getTodayStop(track);
      expect(Math.abs(elevationAtTrackPosition(track, earth.trackPosition) - 0.16), c.label).toBeLessThan(0.001);
      expect(Math.abs(elevationAtTrackPosition(track, today.trackPosition) - 0.96), c.label).toBeLessThan(0.001);
      // Flat outside them.
      expect(elevationAtTrackPosition(track, 0), c.label).toBeCloseTo(0.16, 10);
      expect(elevationAtTrackPosition(track, 1), c.label).toBeCloseTo(0.96, 10);
    }
  });

  it("never falls as the track position rises, and has no jump at a fine step", () => {
    for (const c of cases) {
      const track = createCameraTrack(c.input);
      const steps = 10000;
      let last = elevationAtTrackPosition(track, 0);
      for (let i = 1; i <= steps; i++) {
        const value = elevationAtTrackPosition(track, i / steps);
        expect(value, c.label).toBeGreaterThanOrEqual(last - 1e-12);
        // The steepest a smoothstep over the stops' span gets is 1.5 * 0.8 rad / span; at a 1e-4 step that is far below 0.005.
        expect(value - last, c.label).toBeLessThan(0.005);
        last = value;
      }
    }
  });

  it("poses the camera at the track's elevation everywhere, so each stop's pose is exactly the pose at its position", () => {
    for (const c of cases) {
      const track = createCameraTrack(c.input);
      for (const stop of track.trackStops) {
        const atStop = getPoseAtTrackPosition(track, stop.trackPosition);
        expect(atStop).toEqual(stop.pose);
        expect(poseElevation(stop.pose), c.label).toBeCloseTo(
          elevationAtTrackPosition(track, stop.trackPosition),
          10
        );
      }
      for (let i = 0; i <= 50; i++) {
        const u = i / 50;
        expect(poseElevation(getPoseAtTrackPosition(track, u)), c.label).toBeCloseTo(
          elevationAtTrackPosition(track, u),
          10
        );
      }
    }
  });
});

describe("the camera's elevation: the track's plus the visitor's drag (ticket 15)", () => {
  it("follows the track exactly when nobody dragged", () => {
    let state = { offset: 0, lastSetElevation: 0.16, lastTrackElevation: 0.16 };
    for (const trackElevation of [0.2, 0.4, 0.7, 0.96]) {
      const next = composeCameraElevation({
        ...state,
        cameraElevation: state.lastSetElevation,
        trackElevation,
      });
      expect(next.offset).toBe(0);
      expect(next.elevation).toBeCloseTo(trackElevation, 12);
      state = { offset: next.offset, lastSetElevation: next.elevation, lastTrackElevation: trackElevation };
    }
  });

  it("keeps a drag through travel: the offset is the visitor's, the track's change is added", () => {
    // The visitor dragged 0.3 rad up at the Earth stop.
    const dragged = composeCameraElevation({
      offset: 0,
      lastSetElevation: 0.16,
      lastTrackElevation: 0.16,
      cameraElevation: 0.46,
      trackElevation: 0.16,
    });
    expect(dragged.offset).toBeCloseTo(0.3, 12);
    expect(dragged.elevation).toBeCloseTo(0.46, 12);

    // Then scrolled out to a place where the track is at 0.6: the drag stays.
    const travelled = composeCameraElevation({
      offset: dragged.offset,
      lastSetElevation: dragged.elevation,
      lastTrackElevation: 0.16,
      cameraElevation: dragged.elevation,
      trackElevation: 0.6,
    });
    expect(travelled.offset).toBeCloseTo(0.3, 12);
    expect(travelled.elevation).toBeCloseTo(0.9, 12);
  });

  it("clamps the total short of the pole, and travel that hits the clamp does not undo the drag", () => {
    const atTop = composeCameraElevation({
      offset: 0.6,
      lastSetElevation: 0.76,
      lastTrackElevation: 0.16,
      cameraElevation: 0.76,
      trackElevation: 0.96,
    });
    expect(atTop.elevation).toBe(CAMERA_ELEVATION_MAX_RAD);
    expect(CAMERA_ELEVATION_MAX_RAD).toBeLessThan(Math.PI / 2);
    expect(atTop.offset).toBeCloseTo(0.6, 12);

    // Back toward Earth, the whole drag is there again.
    const back = composeCameraElevation({
      offset: atTop.offset,
      lastSetElevation: atTop.elevation,
      lastTrackElevation: 0.96,
      cameraElevation: atTop.elevation,
      trackElevation: 0.16,
    });
    expect(back.elevation).toBeCloseTo(0.76, 12);

    const atBottom = composeCameraElevation({
      offset: -CAMERA_DRAG_OFFSET_MAX_RAD,
      lastSetElevation: 0,
      lastTrackElevation: 0.16,
      cameraElevation: -1.5,
      trackElevation: 0.16,
    });
    expect(atBottom.elevation).toBeGreaterThanOrEqual(CAMERA_ELEVATION_MIN_RAD);
    expect(CAMERA_ELEVATION_MIN_RAD).toBeGreaterThan(-Math.PI / 2);
  });

  it("bounds the drag's offset, so dragging past the limit piles nothing up to undo", () => {
    const far = composeCameraElevation({
      offset: 0,
      lastSetElevation: 0.16,
      lastTrackElevation: 0.16,
      cameraElevation: 1.5,
      trackElevation: 0.16,
    });
    expect(far.offset).toBe(CAMERA_DRAG_OFFSET_MAX_RAD);
    // Dragging back down from the clamp moves the camera at once.
    const down = composeCameraElevation({
      offset: far.offset,
      lastSetElevation: far.elevation,
      lastTrackElevation: 0.16,
      cameraElevation: far.elevation - 0.1,
      trackElevation: 0.16,
    });
    expect(down.elevation).toBeCloseTo(far.elevation - 0.1, 12);
  });

  it("ignores rounding noise from the controls as a drag", () => {
    const next = composeCameraElevation({
      offset: 0.6,
      lastSetElevation: CAMERA_ELEVATION_MAX_RAD,
      lastTrackElevation: 0.96,
      cameraElevation: CAMERA_ELEVATION_MAX_RAD + 1e-12,
      trackElevation: 0.96,
    });
    expect(next.offset).toBe(0.6);
  });

  // Leaving a NEO view: the NEO view layer moves the camera back along the direction it left the
  // NEO by (about -4 degrees for the far day's first NEO), after the track layer each frame.
  function leaveNeoView(opts: { drag: number; settleSec?: number; trackElevation: number }) {
    const frames: number[] = [];
    let state = { drag: opts.drag, offset: opts.drag };
    let lastSet = opts.trackElevation + opts.drag;
    // Two frames of the scene's own move (the move's last frame, and the one after it).
    for (let i = 0; i < 2; i++) {
      const next = composeCameraElevation({
        ...state,
        cameraElevation: -0.075,
        lastSetElevation: lastSet,
        lastTrackElevation: opts.trackElevation,
        trackElevation: opts.trackElevation,
        movedByScene: true,
        deltaSec: 1 / 60,
        settleSec: opts.settleSec,
      });
      state = { drag: next.drag, offset: next.offset };
      lastSet = next.elevation;
    }
    frames.push(lastSet);
    // Then three seconds with nobody touching the camera.
    for (let i = 0; i < 180; i++) {
      const next = composeCameraElevation({
        ...state,
        cameraElevation: lastSet,
        lastSetElevation: lastSet,
        lastTrackElevation: opts.trackElevation,
        trackElevation: opts.trackElevation,
        deltaSec: 1 / 60,
        settleSec: opts.settleSec,
      });
      state = { drag: next.drag, offset: next.offset };
      lastSet = next.elevation;
      frames.push(lastSet);
    }
    return { frames, state };
  }

  it("does not take a move by the scene (leaving a NEO view) as a drag: the camera eases back to the track's elevation", () => {
    for (const trackElevation of [0.16, 0.96]) {
      const { frames, state } = leaveNeoView({ drag: 0, trackElevation });
      expect(state.drag).toBe(0);
      // It starts where the scene left it, then eases back with no jump.
      expect(frames[0]).toBeCloseTo(-0.075, 10);
      for (let i = 1; i < frames.length; i++) {
        expect(Math.abs(frames[i] - frames[i - 1])).toBeLessThan(0.05);
      }
      expect(Math.abs(frames[frames.length - 1] - trackElevation)).toBeLessThan(0.001);
    }
  });

  it("keeps the visitor's own drag through a NEO view", () => {
    const { frames, state } = leaveNeoView({ drag: 0.2, trackElevation: 0.16 });
    expect(state.drag).toBe(0.2);
    expect(Math.abs(frames[frames.length - 1] - 0.36)).toBeLessThan(0.001);
  });

  it("cuts straight back to the track's elevation under reduced motion (no settle time)", () => {
    const { frames } = leaveNeoView({ drag: 0, settleSec: 0, trackElevation: 0.96 });
    expect(frames[1]).toBeCloseTo(0.96, 12);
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

  it("handles a one-NEO day inside Moon's orbit cleanly with Earth, Moon, and the one NEO view", () => {
    const track = createCameraTrack({
      neos: [{ id: "solo", distance: 55, radius: 0.00002 }],
      aspect: DESKTOP_ASPECT,
    });

    expect(track.trackStops.map((s) => s.kind)).toEqual(["earth", "moon"]);
    expect(track.neoStops).toHaveLength(1);
    expect(track.neoStops[0].neoId).toBe("solo");
  });

  it("handles a one-NEO far day (> 6,000 ER) with Earth, Moon, Today framing the NEO, and the one NEO view", () => {
    const soloFar = { id: "solo-far", distance: 6500, radius: 0.00002 };
    const track = createCameraTrack({
      neos: [soloFar],
      aspect: DESKTOP_ASPECT,
    });

    expect(track.trackStops.map((s) => s.kind)).toEqual([
      "earth",
      "moon",
      "today",
    ]);
    expect(track.neoStops).toHaveLength(1);
    expect(track.neoStops[0].neoId).toBe("solo-far");

    const todayStop = getTodayStop(track);
    expect(todayStop.kind).toBe("today");
    const halfV = (DEFAULT_CAMERA_FOV_DEG * Math.PI) / 360;
    expect(todayStop.distance * Math.sin(halfV)).toBeGreaterThan(
      soloFar.distance + soloFar.radius
    );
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
    const neoInputs = [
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
    ] as const;

    const track = createCameraTrack({
      neos: neoInputs,
      aspect: DESKTOP_ASPECT,
    });

    expect(track.neoStops.map((s) => s.neoId)).toEqual(["inner", "outer"]);

    const byId = new Map<string, (typeof neoInputs)[number]>(
      neoInputs.map((n) => [n.id, n])
    );
    const earthCenter: TrackVec3 = { x: 0, y: 0, z: 0 };

    for (const stop of track.neoStops) {
      const neo = byId.get(stop.neoId)!;
      const neoCenter: TrackVec3 = {
        x: neo.direction.x * neo.distance,
        y: neo.direction.y * neo.distance,
        z: neo.direction.z * neo.distance,
      };

      // Camera-to-NEO distance equals 4 NEO radii (the named stand-off).
      const cameraToNeoDist = vectorLength(sub(stop.pose.position, neoCenter));
      const expectedStandOff = DEFAULT_NEO_STANDOFF_RADII * neo.radius;
      expect(cameraToNeoDist).toBeCloseTo(expectedStandOff, 10);
      expect(stop.standOffDistance).toBeCloseTo(expectedStandOff, 12);

      // Changed in guided tour 05: the look direction is solved so the rock and Earth both fall at
      // their layout points (tested in "the rock and Earth in frame at a NEO view"); here only that
      // the rock is within the field of view and Earth is not on the axis.
      const lookDir = normalize(sub(stop.pose.lookAt, stop.pose.position));
      const toNeoDir = normalize(sub(neoCenter, stop.pose.position));
      expect(Math.acos(Math.min(1, dot(lookDir, toNeoDir)))).toBeLessThan(
        (DEFAULT_CAMERA_FOV_DEG * Math.PI) / 360
      );
      expect(stop.neoCenter.x).toBeCloseTo(neoCenter.x, 9);
      expect(stop.neoCenter.y).toBeCloseTo(neoCenter.y, 9);
      expect(stop.neoCenter.z).toBeCloseTo(neoCenter.z, 9);
      const toEarthDir = normalize(sub(earthCenter, stop.pose.position));
      expect(dot(lookDir, toEarthDir)).toBeLessThan(1);

      // Apparent angular diameter equals 2 * atan(R / d).
      expect(stop.earthAngularDiameterRad).toBeCloseTo(
        computeApparentAngularDiameterRad(
          DEFAULT_EARTH_RADIUS,
          stop.neoDistance
        ),
        12
      );
    }
  });

  it("never clips the rock at a NEO view: near is below the depth of the rock's front along the look axis", () => {
    for (const neos of [CLOSE_PASS_NEOS, FAR_DAY_NEOS]) {
      for (const aspect of [DESKTOP_ASPECT, PHONE_ASPECT]) {
        const track = createCameraTrack({ neos, aspect });
        for (const stop of track.neoStops) {
          const forward = normalize(sub(stop.pose.lookAt, stop.pose.position));
          // Depth is measured along the view axis, as the near plane clips it: the nearest point of
          // the drawn rock (radius times the viewing scale) projected on the look direction.
          const centerDepth = dot(sub(stop.neoCenter, stop.pose.position), forward);
          const frontDepth = centerDepth - stop.neoRadius * stop.viewingScale;
          expect(frontDepth, stop.id).toBeGreaterThan(0);
          expect(stop.pose.near, stop.id).toBeGreaterThan(0);
          expect(stop.pose.near, stop.id).toBeLessThan(frontDepth);
          // A real margin, not a hair: the plane sits at most the named fraction of the way in.
          expect(stop.pose.near, stop.id).toBeLessThanOrEqual(
            frontDepth * 0.9
          );
        }
      }
    }
  });

  it("keeps the far plane past Earth and the Moon's orbit at every NEO view", () => {
    for (const neos of [CLOSE_PASS_NEOS, FAR_DAY_NEOS]) {
      const track = createCameraTrack({ neos, aspect: DESKTOP_ASPECT });
      for (const stop of track.neoStops) {
        expect(stop.pose.far).toBeGreaterThan(
          stop.neoDistance + DEFAULT_EARTH_RADIUS + DEFAULT_MOON_ORBIT_RADIUS
        );
        for (const v of [
          stop.pose.position.x,
          stop.pose.position.y,
          stop.pose.position.z,
          stop.pose.lookAt.x,
          stop.pose.lookAt.y,
          stop.pose.lookAt.z,
          stop.pose.near,
          stop.pose.far,
        ]) {
          expect(Number.isFinite(v), stop.id).toBe(true);
        }
        expect(stop.pose.far).toBeGreaterThan(stop.pose.near);
      }
    }
  });

  it("marks every real NEO view as needing the logarithmic depth buffer, and a huge rock as not", () => {
    for (const day of [FAR_DAY, CLOSE_PASS_DAY]) {
      const track = createCameraTrack(toTrackInput(mapNeosToSpace(day), DESKTOP_ASPECT));
      expect(track.neoStops.length).toBeGreaterThan(0);
      for (const stop of track.neoStops) {
        expect(stop.requiresLogDepth, stop.id).toBe(true);
        expect(stop.pose.far / stop.pose.near, stop.id).toBeGreaterThan(
          DEFAULT_MAX_DEPTH_RATIO
        );
      }
    }
    // A made-up rock of 100 Earth radii at 120: a depth ratio of tens, which a standard buffer holds.
    const huge = createCameraTrack({
      neos: [{ id: "huge", distance: 120, radius: 100 }],
      aspect: DESKTOP_ASPECT,
    });
    expect(huge.neoStops[0].requiresLogDepth).toBe(false);
    expect(huge.neoStops[0].pose.far / huge.neoStops[0].pose.near).toBeLessThan(
      DEFAULT_MAX_DEPTH_RATIO
    );
  });
});

interface RockProjection {
  readonly centerX: number;
  readonly centerY: number;
  /** Projected diameter over the shorter viewport side, from a sampled sphere. */
  readonly shareOfShorterSide: number;
  /** The silhouette's leftmost and rightmost points in NDC (-1 left edge, 1 right edge). */
  readonly minX: number;
  readonly maxX: number;
  /** The silhouette's lowest and highest points in NDC (-1 bottom edge, 1 top edge). */
  readonly minY: number;
  readonly maxY: number;
  readonly allInFront: boolean;
}

/**
 * Projects a sphere of `radius` around `center` through a pinhole camera built from `pose`
 * (the same camera `three` builds from lookAt, up = +Y) by sampling its surface, so it does not
 * share the module's formula. Coordinates are normalized device coordinates, -1 to 1.
 */
function projectSphere(
  pose: CameraPose,
  center: TrackVec3,
  radius: number,
  fovDeg: number,
  aspect: number
): RockProjection {
  const forward = normalize(sub(pose.lookAt, pose.position));
  const right = normalize(cross(forward, { x: 0, y: 1, z: 0 }));
  const up = cross(right, forward);
  const tanHalfV = Math.tan((fovDeg * Math.PI) / 360);
  const tanHalfH = tanHalfV * aspect;

  const samples = 4000;
  const golden = Math.PI * (3 - Math.sqrt(5));
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let allInFront = true;
  for (let i = 0; i < samples; i++) {
    const y = 1 - (2 * (i + 0.5)) / samples;
    const ring = Math.sqrt(1 - y * y);
    const theta = golden * i;
    const point: TrackVec3 = {
      x: center.x + radius * ring * Math.cos(theta),
      y: center.y + radius * y,
      z: center.z + radius * ring * Math.sin(theta),
    };
    const v = sub(point, pose.position);
    const depth = dot(v, forward);
    if (depth <= 0) {
      allInFront = false;
      continue;
    }
    const x = dot(v, right) / (depth * tanHalfH);
    const yy = dot(v, up) / (depth * tanHalfV);
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, yy);
    maxY = Math.max(maxY, yy);
  }
  const widthShare = (maxX - minX) / 2;
  const heightShare = (maxY - minY) / 2;
  return {
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
    shareOfShorterSide: aspect >= 1 ? heightShare : widthShare,
    minX,
    maxX,
    minY,
    maxY,
    allInFront,
  };
}

// Measured (guided tour 05): the close-pass day's NEO views from which the Moon's whole orbit is in
// frame. The orbit spans about 2 asin(1 / lunar distances) of sky about Earth: from fx-close-1 (0.3),
// fx-close-2 and fx-close-3 (13 degrees each side) that is wider than the room between Earth and the
// frame's edge at any size, and from fx-close-4 (7 degrees) wider than it on the phone.
const EXPECTED_CLOSE_DAY_WHOLE_ORBIT_IN_FRAME: string[] = [
  "close-pass day 1280 by 800 neo:fx-close-4",
  "close-pass day 1877 by 1057 neo:fx-close-4",
];

describe("the rock and Earth in frame at a NEO view (guided tour 05)", () => {
  const SIZES = [
    { label: "1280 by 800", width: 1280, height: 800 },
    { label: "390 by 844", width: 390, height: 844 },
    // The user's screenshot of 2026-12-08 ("neo is so far up on the screen and is really dark").
    { label: "1877 by 1057", width: 1877, height: 1057 },
  ];
  const DAYS = [
    { label: "far day", day: FAR_DAY },
    { label: "close-pass day", day: CLOSE_PASS_DAY },
  ];
  // The tour's title card ends at row 94 at both sizes (master, 2026-12-10); the rock keeps 8 px below it.
  const TITLE_CARD_BOTTOM_PX = 94;
  const GAP_PX = 8;
  // The rock's projected diameter is within 0.01 of half the shorter side (the scale is solved for a
  // sphere off the axis, the silhouette sampled).
  const SHARE_TOLERANCE = 0.01;
  // Where a point lands against its layout point, in normalized device coordinates.
  const POINT_TOLERANCE = 0.01;

  const toPx = (ndcX: number, ndcY: number, width: number, height: number) => ({
    x: ((ndcX + 1) / 2) * width,
    y: ((1 - ndcY) / 2) * height,
  });

  function eachStop(
    visit: (stop: NeoViewStop, where: string, size: (typeof SIZES)[number], aspect: number) => void
  ) {
    for (const { label: dayLabel, day } of DAYS) {
      for (const size of SIZES) {
        const aspect = size.width / size.height;
        const track = createCameraTrack(toTrackInput(mapNeosToSpace(day), aspect));
        expect(track.neoStops.length, dayLabel).toBe(day.length);
        for (const stop of track.neoStops) {
          visit(stop, `${dayLabel} ${size.label} ${stop.id}`, size, aspect);
        }
      }
    }
  }

  it("puts Earth's center in frame at the layout's point for every NEO of both fixture days at every size, never moved from its true direction", () => {
    eachStop((stop, where, size, aspect) => {
      // Earth stays at the Scene's origin: only the camera turns, so this is its true direction.
      const earth = projectSphere(stop.pose, { x: 0, y: 0, z: 0 }, 1e-9, DEFAULT_CAMERA_FOV_DEG, aspect);
      expect(earth.allInFront, where).toBe(true);
      expect(Math.abs(earth.centerX), where).toBeLessThan(1);
      expect(Math.abs(earth.centerY), where).toBeLessThan(1);
      expect(Math.abs(earth.centerX - (2 * stop.layout.earth.x - 1)), where).toBeLessThan(POINT_TOLERANCE);
      expect(Math.abs(earth.centerY - (1 - 2 * stop.layout.earth.y)), where).toBeLessThan(POINT_TOLERANCE);
      // Not under the caption, the title card, or the rock's reach.
      const px = toPx(earth.centerX, earth.centerY, size.width, size.height);
      const box = neoViewCaptionBox(stop.layout.captionSide, size.width, size.height);
      const inBox = px.x >= box.left && px.x <= box.right && px.y >= box.top && px.y <= box.bottom;
      expect(inBox, `${where} Earth at ${px.x.toFixed(0)}, ${px.y.toFixed(0)}`).toBe(false);
      expect(px.y, where).toBeGreaterThan(TITLE_CARD_BOTTOM_PX + GAP_PX);
      const rock = projectSphere(
        stop.pose,
        stop.neoCenter,
        stop.neoRadius * stop.viewingScale * NEO_VIEW_ROCK_REACH,
        DEFAULT_CAMERA_FOV_DEG,
        aspect
      );
      const overRock =
        earth.centerX >= rock.minX && earth.centerX <= rock.maxX &&
        earth.centerY >= rock.minY && earth.centerY <= rock.maxY;
      expect(overRock, `${where} Earth behind the rock`).toBe(false);
    });
  });

  it("draws Earth at the space module's true apparent size from the rock", () => {
    eachStop((stop, where) => {
      const km = stop.neoDistance * EARTH_RADIUS_KM;
      expect(stop.earthAngularDiameterRad, where).toBeCloseTo(apparentAngularDiameter(EARTH_RADIUS_KM, km), 12);
    });
  });

  it("has the Moon in frame wherever its whole orbit is, on the far day; on the close-pass day only where the orbit is small enough in the sky", () => {
    // The Moon is drawn on a decorative orbit (`MoonOrbitRing`), not at a true place, so it moves
    // across the frame during a view; it is in frame at every moment only where every point of its
    // orbit (a sphere of the orbit's radius about Earth, whatever the ring's tilt) projects inside
    // the frame. Elsewhere (`EXPECTED_CLOSE_DAY_WHOLE_ORBIT_IN_FRAME`) the Moon is in frame only at
    // some moments (it is labeled while it is).
    const wholeOrbitInFrame: string[] = [];
    eachStop((stop, where, _size, aspect) => {
      const orbit = projectSphere(
        stop.pose,
        { x: 0, y: 0, z: 0 },
        DEFAULT_MOON_ORBIT_RADIUS,
        DEFAULT_CAMERA_FOV_DEG,
        aspect
      );
      const inside =
        orbit.allInFront && orbit.minX > -1 && orbit.maxX < 1 && orbit.minY > -1 && orbit.maxY < 1;
      if (inside) wholeOrbitInFrame.push(where);
    });
    for (const size of SIZES) {
      for (const stop of mapNeosToSpace(FAR_DAY)) {
        expect(wholeOrbitInFrame, `far day ${size.label} neo:${stop.id}`).toContain(
          `far day ${size.label} neo:${stop.id}`
        );
      }
    }
    const closeIn = wholeOrbitInFrame.filter((w) => w.startsWith("close-pass day"));
    expect(closeIn).toEqual(EXPECTED_CLOSE_DAY_WHOLE_ORBIT_IN_FRAME);
  });

  it("puts the rock's center at the layout's point and its diameter at about half the shorter side, for every NEO of both fixture days at every size", () => {
    eachStop((stop, where, _size, aspect) => {
      const projection = projectSphere(
        stop.pose,
        stop.neoCenter,
        stop.neoRadius * stop.viewingScale,
        DEFAULT_CAMERA_FOV_DEG,
        aspect
      );
      expect(projection.allInFront, where).toBe(true);
      expect(Math.abs(projection.centerX - (2 * stop.layout.rock.x - 1)), where).toBeLessThan(0.01);
      expect(Math.abs(projection.centerY - (1 - 2 * stop.layout.rock.y)), where).toBeLessThan(0.01);
      expect(projection.shareOfShorterSide, where).toBeGreaterThan(NEO_VIEW_SHARE - SHARE_TOLERANCE);
      expect(projection.shareOfShorterSide, where).toBeLessThan(NEO_VIEW_SHARE + SHARE_TOLERANCE);
    });
  });

  it("keeps the rock's whole reach clear of the caption's box and the title card, in frame, at every size (ticket 18's budget measured again)", () => {
    eachStop((stop, where, size, aspect) => {
      const reach = projectSphere(
        stop.pose,
        stop.neoCenter,
        // The sphere the scale is solved for, grown to the farthest point a spinning rock reaches.
        stop.neoRadius * stop.viewingScale * NEO_VIEW_ROCK_REACH,
        DEFAULT_CAMERA_FOV_DEG,
        aspect
      );
      const topLeft = toPx(reach.minX, reach.maxY, size.width, size.height);
      const bottomRight = toPx(reach.maxX, reach.minY, size.width, size.height);
      const box = neoViewCaptionBox(stop.layout.captionSide, size.width, size.height);
      const clear =
        bottomRight.x + GAP_PX <= box.left ||
        topLeft.x - GAP_PX >= box.right ||
        bottomRight.y + GAP_PX <= box.top ||
        topLeft.y - GAP_PX >= box.bottom;
      expect(
        clear,
        `${where} rock ${topLeft.x.toFixed(0)}..${bottomRight.x.toFixed(0)} by ${topLeft.y.toFixed(0)}..${bottomRight.y.toFixed(0)}, caption ${box.left.toFixed(0)}..${box.right.toFixed(0)} by ${box.top.toFixed(0)}..${box.bottom.toFixed(0)}`
      ).toBe(true);
      expect(topLeft.y, where).toBeGreaterThanOrEqual(TITLE_CARD_BOTTOM_PX + GAP_PX);
      expect(topLeft.x, where).toBeGreaterThanOrEqual(0);
      expect(bottomRight.x, where).toBeLessThanOrEqual(size.width);
    });
  });

  it("keeps the layout whose camera faces the sun more (the user: Earth wins; the lit side second)", () => {
    const sun = normalize(NEO_VIEW_SUN_DIRECTION);
    eachStop((stop, where, _size, aspect) => {
      const facing = (position: TrackVec3) => dot(normalize(sub(position, stop.neoCenter)), sun);
      const layouts = neoViewLayouts(aspect);
      expect(layouts.length, where).toBe(2);
      expect(layouts, where).toContainEqual(stop.layout);
      const best = Math.max(
        ...layouts.map((layout) =>
          facing(
            placeNeoViewCamera(stop.neoCenter, stop.standOffDistance, DEFAULT_CAMERA_FOV_DEG, aspect, layout)
              .position
          )
        )
      );
      expect(facing(stop.pose.position), where).toBeCloseTo(best, 9);
    });
  });
  it("holds the reach the rule keeps clear: no drawn rock of either fixture day, at either tier, reaches past NEO_VIEW_ROCK_REACH radii", () => {
    for (const { label: dayLabel, day } of DAYS) {
      for (const object of mapNeosToSpace(day)) {
        for (const phone of [false, true]) {
          const position = buildRockGeometry({
            shapeSeed: object.invented.shapeSeed,
            shapeScale: object.invented.shapeScale,
            isPotentiallyHazardous: object.isPotentiallyHazardous,
            phone,
          }).attributes.position;
          let reach = 0;
          for (let i = 0; i < position.count; i++) {
            reach = Math.max(reach, Math.hypot(position.getX(i), position.getY(i), position.getZ(i)));
          }
          expect(reach, `${dayLabel} ${object.id} ${phone ? "phone" : "desktop"}`).toBeLessThanOrEqual(
            NEO_VIEW_ROCK_REACH
          );
        }
      }
    }
  });

  it("derives the viewing scale only from the NEO's stand-off, the field of view and the viewport", () => {
    const base = createCameraTrack(toTrackInput(mapNeosToSpace(CLOSE_PASS_DAY), 1280 / 800));
    const phone = createCameraTrack(toTrackInput(mapNeosToSpace(CLOSE_PASS_DAY), 390 / 844));
    for (let i = 0; i < base.neoStops.length; i++) {
      const a: NeoViewStop = base.neoStops[i];
      const b: NeoViewStop = phone.neoStops[i];
      // Narrower shorter side means a smaller scale to hold half of it.
      expect(b.viewingScale).toBeLessThan(a.viewingScale);
      // The scale never grows the rock past the point where its front reaches the near plane.
      expect(a.viewingScale * a.neoRadius).toBeLessThan(a.standOffDistance - a.pose.near);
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

  it("advances track position by playback rate multiple and scales pull-back duration proportionally with span and rate", () => {
    // A 0.01 s step: small enough that 20x does not reach the end of the track and saturate.
    const u0 = 0.1;
    const u1x = advanceTrackPosition(u0, 0.01, 1);
    const u20x = advanceTrackPosition(u0, 0.01, 20);
    expect(u20x).toBeLessThan(1);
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

    // A shorter pull-back span (nearest-neo mode vs all-neos mode on a far day) takes proportionally less time.
    const fullTrack = createCameraTrack({
      neos: FAR_DAY_NEOS,
      aspect: DESKTOP_ASPECT,
      todayStopMode: "all-neos",
    });
    const shorterTrack = createCameraTrack({
      neos: FAR_DAY_NEOS,
      aspect: DESKTOP_ASPECT,
      todayStopMode: "nearest-neo",
    });

    const fullSpan =
      getTodayStop(fullTrack).trackPosition -
      fullTrack.trackStops[0].trackPosition;
    const shorterSpan =
      getTodayStop(shorterTrack).trackPosition -
      shorterTrack.trackStops[0].trackPosition;
    expect(shorterSpan).toBeLessThan(fullSpan);

    const fullDuration = getPullbackDurationSec(fullTrack, 1);
    const shorterDuration = getPullbackDurationSec(shorterTrack, 1);
    expect(shorterDuration).toBeLessThan(fullDuration);
    expect(shorterDuration / fullDuration).toBeCloseTo(
      shorterSpan / fullSpan,
      10
    );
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
