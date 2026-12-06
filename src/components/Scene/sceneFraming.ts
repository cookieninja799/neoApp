// The default camera framing, until the camera track (ticket 05) brings the
// stops. Pure: no `three`, no DOM. It puts every NEO of the day and the Moon's
// orbit inside the frame, at any aspect. Units are Earth radii.
import {
  CAMERA_ELEVATION_RAD,
  CAMERA_FAR,
  CAMERA_FOV,
  CAMERA_MAX_DISTANCE_MULTIPLIER,
  CAMERA_NEAR,
  HORIZONTAL_FIT_PADDING,
  MIN_CAMERA_DISTANCE,
  MOON_ORBIT_RADIUS_TRUE,
  MOON_RADIUS,
  VERTICAL_FIT_PADDING,
} from "./constants";

export interface SceneFramingInput {
  readonly aspect: number;
  readonly fovDeg: number;
  /** Position distance of each NEO from Earth's center, in Earth radii. */
  readonly neoDistances: readonly number[];
}

export interface SceneFraming {
  readonly position: [number, number, number];
  readonly distance: number;
  readonly minDistance: number;
  readonly maxDistance: number;
  readonly near: number;
  readonly far: number;
}

/** The radius of the smallest sphere around Earth holding every NEO and the Moon's orbit. */
export function sceneFitRadius(neoDistances: readonly number[]): number {
  let radius = MOON_ORBIT_RADIUS_TRUE + MOON_RADIUS;
  for (const d of neoDistances) {
    if (Number.isFinite(d) && d > radius) {
      radius = d;
    }
  }
  return radius;
}

export function sceneFraming({
  aspect,
  fovDeg,
  neoDistances,
}: SceneFramingInput): SceneFraming {
  const safeAspect = Number.isFinite(aspect) && aspect > 0 ? aspect : 16 / 9;
  const safeFov =
    Number.isFinite(fovDeg) && fovDeg > 1 && fovDeg < 179 ? fovDeg : CAMERA_FOV;
  const radius = sceneFitRadius(neoDistances);

  const halfV = (safeFov * Math.PI) / 360;
  const halfH = Math.atan(Math.tan(halfV) * safeAspect);

  const distance = Math.max(
    MIN_CAMERA_DISTANCE,
    (radius * VERTICAL_FIT_PADDING) / Math.sin(halfV),
    (radius * HORIZONTAL_FIT_PADDING) / Math.sin(halfH)
  );

  return {
    position: [
      0,
      distance * Math.sin(CAMERA_ELEVATION_RAD),
      distance * Math.cos(CAMERA_ELEVATION_RAD),
    ],
    distance,
    minDistance: MIN_CAMERA_DISTANCE,
    maxDistance: distance * CAMERA_MAX_DISTANCE_MULTIPLIER,
    near: CAMERA_NEAR,
    far: CAMERA_FAR,
  };
}
