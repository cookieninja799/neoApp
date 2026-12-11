import * as THREE from "three";
import { describe, expect, it } from "vitest";
import {
  compressedFarthestForStops,
  drawnRadiusEarthRadii,
  pickRingLabelSpot,
  ringLabelSpotPoints,
  type ScreenRect,
} from "@/lib/scene/ruler";
import { mapNeosToSpace, TRUE_LAYOUT } from "@/lib/scene/space";
import { FAR_DAY } from "@/lib/scene/space.fixtures";
import { EARTH_RADII_PER_LUNAR_DISTANCE } from "@/lib/scene/space";
import { createCameraTrack } from "@/lib/scene/track";
import { toTrackInput } from "@/lib/scene/trackAdapter";

/**
 * The phone's far day in beat 3 (runtime check run3b: canvas 390 by 844, compressed, the camera at
 * (0, 26.76, 18.74) looking at Earth). The ring labels' spots (`RING_LABEL_ANGLES_DEG`) are there to
 * get round the NEOs' name-and-arrival stacks, which sit on the ring's far side and shoulders.
 */
describe("ring label spots get round the NEO stacks (guided-tour 04, the phone's far day)", () => {
  const viewport = { width: 390, height: 844 };
  const camera = new THREE.PerspectiveCamera(45, viewport.width / viewport.height, 0.1, 1e7);
  camera.position.set(0, 26.7622, 18.7364);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();

  const toScreen = (p: { x: number; y: number; z: number }) => {
    const v = new THREE.Vector3(p.x, p.y, p.z).project(camera);
    if (v.z > 1 || v.z < -1) return null;
    return { x: ((v.x + 1) / 2) * viewport.width, y: ((1 - v.y) / 2) * viewport.height };
  };

  const space = mapNeosToSpace([...FAR_DAY], TRUE_LAYOUT);
  const track = createCameraTrack(toTrackInput(space, viewport.width / viewport.height));
  const farthest = compressedFarthestForStops(track.neoStops, viewport.width / viewport.height);

  // Each NEO drawn at its compressed radius along its direction; its stack (name pill, the arrival
  // line under it) about 260 px wide at a phone's label size, from just above the marker to two
  // rows below it.
  const stacks: ScreenRect[] = track.neoStops.flatMap((stop) => {
    const { x, y, z } = stop.neoCenter;
    const length = Math.hypot(x, y, z);
    const r = drawnRadiusEarthRadii(length / EARTH_RADII_PER_LUNAR_DISTANCE, 1, farthest);
    const at = toScreen({ x: (x / length) * r, y: (y / length) * r, z: (z / length) * r });
    return at ? [{ x0: at.x - 130, x1: at.x + 130, y0: at.y - 16, y1: at.y + 44 }] : [];
  });

  it("puts the Moon's ring label (257 px wide) somewhere clear, on screen and above the controls", () => {
    expect(stacks.length).toBeGreaterThan(0);
    const radius = drawnRadiusEarthRadii(1, 1, farthest);
    const spots = ringLabelSpotPoints(camera.position.x, camera.position.z, radius)
      .map(toScreen)
      .filter((p): p is { x: number; y: number } => p !== null)
      .map((p) => ({ x0: p.x - 128.5, x1: p.x + 128.5, y0: p.y - 11, y1: p.y + 11 }));
    const pick = pickRingLabelSpot(spots, stacks, viewport);
    expect(pick).not.toBeNull();
    for (const stack of stacks) {
      const s = spots[pick!];
      const overlaps = s.x0 < stack.x1 && s.x1 > stack.x0 && s.y0 < stack.y1 && s.y1 > stack.y0;
      expect(overlaps).toBe(false);
    }
  });

  it("starts at the far side, and goes on round the whole ring", () => {
    const points = ringLabelSpotPoints(0, 10, 5);
    // The camera on +z: the far side is -z.
    expect(points[0].x).toBeCloseTo(0, 9);
    expect(points[0].z).toBeCloseTo(-5, 9);
    expect(points.some((p) => p.z > 4.9)).toBe(true); // the near side is tried too
    expect(ringLabelSpotPoints(0, 0, 5)).toEqual([]);
  });
});
