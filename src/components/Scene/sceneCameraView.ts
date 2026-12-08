import { _roots } from "@react-three/fiber";
import type { CameraView } from "@/lib/scene/tourCaptions";
import { elevationAtTrackPosition, type CameraTrack } from "@/lib/scene/track";

/** Rounded so a still camera reads the same view from frame to frame. */
const VIEW_PRECISION = 1e3;

/**
 * Which way the Scene's camera looks, as it is now (guided-tour 02): its azimuth about Earth's
 * axis and how far its elevation is from the track's at track position `u`. A drag turns the
 * camera and it stays turned (`TrackLayer` keeps the visitor's azimuth), whenever the drag was.
 *
 * Read from the canvas's own react-three-fiber store (`_roots`, keyed by canvas element), so the
 * caption layer, outside the canvas, sees the camera without the canvas publishing it. Null when
 * there is no Scene canvas, or when the camera is not looking at Earth's center (the NEO view
 * layer has it): then where a NEO is drawn cannot be worked out from the track.
 */
export function readSceneCameraView(track: CameraTrack, u: number): CameraView | null {
  for (const root of _roots.values()) {
    const state = root.store.getState();
    const controls = state.controls as { target?: { lengthSq(): number } } | null;
    if (!controls?.target) continue;
    if (controls.target.lengthSq() > 1e-9) return null;
    const p = state.camera.position;
    const length = p.length();
    if (!(length > 0)) return null;
    const azimuth = Math.atan2(p.x, p.z);
    const elevation = Math.asin(Math.min(1, Math.max(-1, p.y / length)));
    const round = (v: number) => Math.round(v * VIEW_PRECISION) / VIEW_PRECISION;
    return {
      azimuth: round(azimuth),
      elevationOffset: round(elevation - elevationAtTrackPosition(track, u)),
    };
  }
  return null;
}
