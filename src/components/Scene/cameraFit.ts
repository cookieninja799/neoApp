import { MOON_ORBIT_RADIUS, type NeoSceneValue } from "@/lib/scene/values";
import {
  CAMERA_FOV,
  MAX_CAMERA_DISTANCE,
  MIN_CAMERA_DISTANCE,
  MOON_RADIUS,
} from "./constants";

// Drawn, not data: elevation angle matching the default oblique view over the Moon's orbit.
const CAMERA_ELEVATION_RAD = Math.atan2(0.62, 1.48);

// Drawn, not data: margins keeping the outermost NEO and Moon's orbit clear of edges and overlays.
const HORIZONTAL_FIT_PADDING = 1.12;
const VERTICAL_FIT_PADDING = 1.18;

export interface CameraFitInput {
  readonly aspect: number;
  readonly fovDeg: number;
  readonly fitRadius: number;
  readonly minDistance?: number;
  readonly baseMaxDistance?: number;
}

export interface FittedCamera {
  readonly position: [number, number, number];
  readonly distance: number;
  readonly maxDistance: number;
}

export function computeSceneFitRadius(
  sceneValues: readonly Pick<NeoSceneValue, "distance" | "size">[]
): number {
  let maxRadius = MOON_ORBIT_RADIUS + MOON_RADIUS;
  for (const item of sceneValues) {
    const outer = item.distance + item.size * 2;
    if (Number.isFinite(outer) && outer > maxRadius) {
      maxRadius = outer;
    }
  }
  return maxRadius;
}

export function computeFittedCamera({
  aspect,
  fovDeg,
  fitRadius,
  minDistance = MIN_CAMERA_DISTANCE,
  baseMaxDistance = MAX_CAMERA_DISTANCE,
}: CameraFitInput): FittedCamera {
  const safeAspect =
    Number.isFinite(aspect) && aspect > 0 ? aspect : 16 / 9;
  const safeFov =
    Number.isFinite(fovDeg) && fovDeg > 1 && fovDeg < 179
      ? fovDeg
      : CAMERA_FOV;
  const safeRadius =
    Number.isFinite(fitRadius) && fitRadius > 0
      ? fitRadius
      : MOON_ORBIT_RADIUS + MOON_RADIUS;

  const halfV = (safeFov * Math.PI) / 360;
  const halfH = Math.atan(Math.tan(halfV) * safeAspect);

  const verticalDistance = (safeRadius * VERTICAL_FIT_PADDING) / Math.sin(halfV);
  const horizontalDistance =
    (safeRadius * HORIZONTAL_FIT_PADDING) / Math.sin(halfH);

  const distance = Math.max(minDistance, verticalDistance, horizontalDistance);
  const maxDistance = Math.max(baseMaxDistance, distance * 1.8);

  const position: [number, number, number] = [
    0,
    distance * Math.sin(CAMERA_ELEVATION_RAD),
    distance * Math.cos(CAMERA_ELEVATION_RAD),
  ];

  return { position, distance, maxDistance };
}
