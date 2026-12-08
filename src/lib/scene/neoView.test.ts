import { describe, expect, it } from "vitest";
import {
  blendPoses,
  earthDirectionFromPose,
  EARTH_MARKER_INSET,
  trackPositionForDistance,
} from "@/lib/scene/neoView";
import { mapNeosToSpace } from "@/lib/scene/space";
import { CLOSE_PASS_DAY, FAR_DAY } from "@/lib/scene/space.fixtures";
import {
  createCameraTrack,
  DEFAULT_CAMERA_FOV_DEG,
  getPoseAtTrackPosition,
  getTodayStop,
  type CameraPose,
  type TrackVec3,
} from "@/lib/scene/track";
import { toTrackInput } from "@/lib/scene/trackAdapter";

const DESKTOP = 1280 / 800;
const PHONE = 390 / 844;

function distance(a: TrackVec3, b: TrackVec3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

describe("earthDirectionFromPose", () => {
  // Ticket 07's `< 65` upper bound was dropped on 2026-12-07 (overtaken by the user's yes to
  // reversing 07 so the guided tour's rock beat will bring Earth into frame; ticket 17 places the
  // camera on the sun-facing side while keeping Earth out of frame and the edge marker working).
  it("puts Earth more than 45 degrees off the look axis and outside the frame at every NEO view, on both fixture days and both viewports", () => {
    for (const day of [FAR_DAY, CLOSE_PASS_DAY]) {
      for (const aspect of [DESKTOP, PHONE]) {
        const track = createCameraTrack(toTrackInput(mapNeosToSpace(day), aspect));
        for (const stop of track.neoStops) {
          const earth = earthDirectionFromPose(stop.pose, DEFAULT_CAMERA_FOV_DEG, aspect);
          expect(earth.degreesOffAxis, stop.id).toBeGreaterThan(45);
          expect(earth.inFrame, stop.id).toBe(false);
        }
      }
    }
  });

  it("places the edge marker on the inset frame edge, in the direction Earth lies", () => {
    for (const aspect of [DESKTOP, PHONE]) {
      const track = createCameraTrack(toTrackInput(mapNeosToSpace(FAR_DAY), aspect));
      for (const stop of track.neoStops) {
        const earth = earthDirectionFromPose(stop.pose, DEFAULT_CAMERA_FOV_DEG, aspect);
        const { x, y } = earth.edge;
        expect(Math.abs(x)).toBeLessThanOrEqual(1 - EARTH_MARKER_INSET + 1e-9);
        expect(Math.abs(y)).toBeLessThanOrEqual(1 - EARTH_MARKER_INSET + 1e-9);
        // On the boundary of the inset rectangle on at least one axis.
        const onEdge =
          Math.abs(Math.abs(x) - (1 - EARTH_MARKER_INSET)) < 1e-9 ||
          Math.abs(Math.abs(y) - (1 - EARTH_MARKER_INSET)) < 1e-9;
        expect(onEdge, stop.id).toBe(true);
        // The marker lies along the screen direction of Earth (in the half-height unit).
        const angle = Math.atan2(y, x * aspect);
        expect(Math.cos(angle - earth.screenAngleRad)).toBeCloseTo(1, 9);
      }
    }
  });

  it("reports Earth in frame, straight ahead, with no degrees off axis", () => {
    const pose: CameraPose = {
      position: { x: 0, y: 0, z: 10 },
      lookAt: { x: 0, y: 0, z: 0 },
      near: 0.1,
      far: 100,
    };
    const earth = earthDirectionFromPose(pose, 45, DESKTOP);
    expect(earth.inFrame).toBe(true);
    expect(earth.degreesOffAxis).toBeCloseTo(0, 6);
  });

  it("reports Earth behind the camera as outside the frame at 180 degrees", () => {
    const pose: CameraPose = {
      position: { x: 0, y: 0, z: 10 },
      lookAt: { x: 0, y: 0, z: 20 },
      near: 0.1,
      far: 100,
    };
    const earth = earthDirectionFromPose(pose, 45, DESKTOP);
    expect(earth.inFrame).toBe(false);
    expect(earth.degreesOffAxis).toBeCloseTo(180, 6);
    expect(Number.isFinite(earth.edge.x)).toBe(true);
    expect(Number.isFinite(earth.edge.y)).toBe(true);
  });

  it("is in frame just inside the field of view and out just past it", () => {
    const base = { near: 0.1, far: 100 };
    // Camera at z = 10 looking along -z; Earth moves up the screen as the camera drops below it.
    const halfV = (45 * Math.PI) / 360;
    const at = (angle: number): CameraPose => ({
      ...base,
      position: { x: 0, y: -10 * Math.tan(angle), z: 10 },
      lookAt: { x: 0, y: -10 * Math.tan(angle), z: 0 },
    });
    expect(earthDirectionFromPose(at(halfV * 0.98), 45, DESKTOP).inFrame).toBe(true);
    expect(earthDirectionFromPose(at(halfV * 1.02), 45, DESKTOP).inFrame).toBe(false);
  });
});

describe("blendPoses", () => {
  const FROM: CameraPose = {
    position: { x: 0, y: 5000, z: 12000 },
    lookAt: { x: 0, y: 0, z: 0 },
    near: 12,
    far: 50000,
  };
  const TO: CameraPose = {
    position: { x: 6500.00004, y: 0.00002, z: 0.00003 },
    lookAt: { x: 6500, y: 0, z: 0 },
    near: 0.00002,
    far: 6600,
  };
  const PIVOT: TrackVec3 = { x: 6500, y: 0, z: 0 };

  it("is exactly the start at 0 and exactly the end at 1", () => {
    expect(blendPoses(FROM, TO, PIVOT, 0)).toEqual(FROM);
    expect(blendPoses(FROM, TO, PIVOT, 1)).toEqual(TO);
    expect(blendPoses(FROM, TO, PIVOT, -3)).toEqual(FROM);
    expect(blendPoses(FROM, TO, PIVOT, 7)).toEqual(TO);
  });

  it("closes on the pivot by the same factor each step, with no jump and a steady turn", () => {
    const steps = 400;
    let previous = blendPoses(FROM, TO, PIVOT, 0);
    let previousRange = distance(previous.position, PIVOT);
    const totalDecades = Math.log10(
      distance(FROM.position, PIVOT) / distance(TO.position, PIVOT)
    );
    for (let i = 1; i <= steps; i++) {
      const pose = blendPoses(FROM, TO, PIVOT, i / steps);
      const range = distance(pose.position, PIVOT);
      // Each step changes the camera's distance from the pivot by about the same factor.
      const decadesThisStep = Math.log10(previousRange / range);
      expect(decadesThisStep).toBeGreaterThan(0);
      expect(decadesThisStep).toBeLessThan((totalDecades / steps) * 1.5);
      // And the camera moves no farther than a small multiple of its remaining range.
      expect(distance(pose.position, previous.position) / previousRange).toBeLessThan(0.1);
      expect(pose.near).toBeGreaterThan(0);
      expect(pose.far).toBeGreaterThan(pose.near);
      expect(Number.isFinite(pose.position.x + pose.position.y + pose.position.z)).toBe(true);
      previous = pose;
      previousRange = range;
    }
  });

  it("moves between two NEO views, and away from one to the Today pose, with no jump", () => {
    const track = createCameraTrack(toTrackInput(mapNeosToSpace(CLOSE_PASS_DAY), DESKTOP));
    const [first, second] = track.neoStops;
    const today = getTodayStop(track);
    const cases: ReadonlyArray<readonly [string, CameraPose, CameraPose, TrackVec3]> = [
      ["step", first.pose, second.pose, second.neoCenter],
      ["entry from Today", today.pose, first.pose, first.neoCenter],
      ["exit to Today", first.pose, today.pose, first.neoCenter],
    ];
    for (const [label, from, to, pivot] of cases) {
      let previous = from;
      for (let i = 1; i <= 300; i++) {
        const pose = blendPoses(from, to, pivot, i / 300);
        const range = Math.max(distance(previous.position, pivot), 1e-12);
        expect(distance(pose.position, previous.position) / range, label).toBeLessThan(0.15);
        previous = pose;
      }
    }
  });

  it("turns through the right way when the start and end are on opposite sides of the pivot", () => {
    const from: CameraPose = { ...TO, position: { x: 6500 - 0.00004, y: 0, z: 0 } };
    const pose = blendPoses(from, TO, PIVOT, 0.5);
    expect(Number.isFinite(pose.position.x)).toBe(true);
    expect(distance(pose.position, PIVOT)).toBeGreaterThan(0);
  });
});

describe("trackPositionForDistance", () => {
  it("inverts the track's logarithmic mapping and clamps to the track", () => {
    const track = createCameraTrack(toTrackInput(mapNeosToSpace(FAR_DAY), DESKTOP));
    for (const u of [0, 0.25, 0.5, 0.8, 1]) {
      const d = Math.hypot(
        getPoseAtTrackPosition(track, u).position.x,
        getPoseAtTrackPosition(track, u).position.y,
        getPoseAtTrackPosition(track, u).position.z
      );
      expect(trackPositionForDistance(track, d)).toBeCloseTo(u, 6);
    }
    expect(trackPositionForDistance(track, track.maxDistance * 10)).toBe(1);
    expect(trackPositionForDistance(track, track.minDistance / 10)).toBe(0);
    expect(trackPositionForDistance(track, Number.NaN)).toBe(0);
    expect(trackPositionForDistance(track, -4)).toBe(0);
  });

  it("puts a NEO's own distance inside the track on both fixture days", () => {
    for (const day of [FAR_DAY, CLOSE_PASS_DAY]) {
      const track = createCameraTrack(toTrackInput(mapNeosToSpace(day), DESKTOP));
      for (const stop of track.neoStops) {
        const u = trackPositionForDistance(track, stop.neoDistance);
        expect(u).toBeGreaterThan(0);
        expect(u).toBeLessThan(1);
      }
    }
  });
});
