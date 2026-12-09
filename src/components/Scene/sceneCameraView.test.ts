import { _roots } from "@react-three/fiber";
import * as THREE from "three";
import { afterEach, describe, expect, it } from "vitest";
import { mapNeosToSpace } from "@/lib/scene/space";
import { FAR_DAY } from "@/lib/scene/space.fixtures";
import { createCameraTrack, elevationAtTrackPosition } from "@/lib/scene/track";
import { toTrackInput } from "@/lib/scene/trackAdapter";
import { readSceneCameraView } from "./sceneCameraView";

const track = createCameraTrack(toTrackInput(mapNeosToSpace(FAR_DAY), 1.6));
const u = 0.5;
const canvas = {} as HTMLCanvasElement;

/** A Scene canvas's store as react-three-fiber keeps it, with the camera at `position`. */
function mountCamera(position: THREE.Vector3, target = new THREE.Vector3()) {
  const state = { camera: { position }, controls: { target } };
  (_roots as Map<unknown, unknown>).set(canvas, { store: { getState: () => state } });
}

afterEach(() => {
  (_roots as Map<unknown, unknown>).delete(canvas);
});

describe("readSceneCameraView: which way the Scene's camera looks", () => {
  it("reads the azimuth about Earth's axis as atan2(x, z) of the camera's place, and the elevation against the track's", () => {
    // Known inputs: 0.6 rad round from +z toward +x, 0.25 rad up, 50 Earth radii out.
    const d = 50;
    const az = 0.6;
    const el = 0.25;
    mountCamera(new THREE.Vector3(d * Math.cos(el) * Math.sin(az), d * Math.sin(el), d * Math.cos(el) * Math.cos(az)));
    const view = readSceneCameraView(track, u);
    expect(view).not.toBeNull();
    expect(view!.azimuth).toBeCloseTo(0.6, 3);
    expect(view!.elevationOffset).toBeCloseTo(0.25 - elevationAtTrackPosition(track, u), 3);
  });

  it("reads a camera on the other side, turned the other way, as a negative azimuth", () => {
    mountCamera(new THREE.Vector3(-30, 5, -10));
    expect(readSceneCameraView(track, u)!.azimuth).toBeCloseTo(Math.atan2(-30, -10), 3);
  });

  it("cannot read the view when the camera looks anywhere but Earth's center (the NEO view's move)", () => {
    mountCamera(new THREE.Vector3(0, 0, 50), new THREE.Vector3(3, 0, 0));
    expect(readSceneCameraView(track, u)).toBeNull();
  });

  it("cannot read the view with no Scene canvas", () => {
    expect(readSceneCameraView(track, u)).toBeNull();
  });
});
