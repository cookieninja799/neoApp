/**
 * Pure light-rig definitions and blending for the Scene (ticket 17).
 * Away from a NEO view, the overview rig keeps Earth and markers evenly legible.
 * At a NEO view, the rig blends to hard sunlight from SUN_DIRECTION (matching
 * Earth's shader) with a dark shadow side and a faint cool back fill.
 */
import {
  AMBIENT_LIGHT_INTENSITY,
  FILL_LIGHT_INTENSITY,
  HEMISPHERE_LIGHT_INTENSITY,
  KEY_LIGHT_INTENSITY,
  NEO_VIEW_AMBIENT_LIGHT_INTENSITY,
  NEO_VIEW_FILL_LIGHT_INTENSITY,
  NEO_VIEW_HEMISPHERE_LIGHT_INTENSITY,
  NEO_VIEW_KEY_LIGHT_INTENSITY,
} from "./constants";
import { SUN_DIRECTION } from "./earthShaders";

export type Vec3Tuple = readonly [number, number, number];
export type RgbTuple = readonly [number, number, number];

export interface LightRig {
  readonly ambient: {
    readonly intensity: number;
    readonly color: RgbTuple;
  };
  readonly hemisphere: {
    readonly intensity: number;
    readonly skyColor: RgbTuple;
    readonly groundColor: RgbTuple;
  };
  readonly key: {
    readonly intensity: number;
    readonly color: RgbTuple;
    readonly position: Vec3Tuple;
  };
  readonly fill: {
    readonly intensity: number;
    readonly color: RgbTuple;
    readonly position: Vec3Tuple;
  };
}

function hexToRgb(hex: string): RgbTuple {
  const clean = hex.replace("#", "");
  const n = Number.parseInt(clean, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerp3(a: Vec3Tuple, b: Vec3Tuple, t: number): Vec3Tuple {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(Math.max(value, 0), 1);
}

/** Overview rig: unchanged from before ticket 17. */
export const OVERVIEW_LIGHT_RIG: LightRig = {
  ambient: {
    intensity: AMBIENT_LIGHT_INTENSITY,
    color: hexToRgb("#d4e4f7"),
  },
  hemisphere: {
    intensity: HEMISPHERE_LIGHT_INTENSITY,
    skyColor: hexToRgb("#c8def7"),
    groundColor: hexToRgb("#233554"),
  },
  key: {
    intensity: KEY_LIGHT_INTENSITY,
    color: hexToRgb("#fff8ee"),
    position: SUN_DIRECTION,
  },
  fill: {
    intensity: FILL_LIGHT_INTENSITY,
    color: hexToRgb("#9fc2f2"),
    position: [-18, -10, -16],
  },
};

/** NEO-view rig: hard sunlight from SUN_DIRECTION, dim cool bounce, faint rear fill. */
export const NEO_VIEW_LIGHT_RIG: LightRig = {
  ambient: {
    intensity: NEO_VIEW_AMBIENT_LIGHT_INTENSITY,
    color: hexToRgb("#8fa8c8"),
  },
  hemisphere: {
    intensity: NEO_VIEW_HEMISPHERE_LIGHT_INTENSITY,
    skyColor: hexToRgb("#c8def7"),
    groundColor: hexToRgb("#233554"),
  },
  key: {
    intensity: NEO_VIEW_KEY_LIGHT_INTENSITY,
    color: hexToRgb("#fffaf0"),
    position: SUN_DIRECTION,
  },
  fill: {
    intensity: NEO_VIEW_FILL_LIGHT_INTENSITY,
    color: hexToRgb("#6e95c4"),
    position: [-SUN_DIRECTION[0], -SUN_DIRECTION[1], -SUN_DIRECTION[2]],
  },
};

/**
 * Pure helper for the NEO-view key light position relative to the camera.
 * Keeps SUN_DIRECTION unchanged when it already illuminates the visible face
 * (dot(sunDir, toCamera) >= 0.45). When the camera stands on the eclipsed night
 * side of a NEO (where SUN_DIRECTION would turn the rock into a dark silhouette),
 * rotates the key direction forward to a 3/4 side-lit angle while preserving a
 * strong day side and a dark shadow side.
 */
export function neoViewKeyPosition(
  cameraForward: Vec3Tuple,
  cameraRight: Vec3Tuple,
  cameraUp: Vec3Tuple,
  sunPos: Vec3Tuple = SUN_DIRECTION,
): Vec3Tuple {
  const sunLen = Math.hypot(sunPos[0], sunPos[1], sunPos[2]) || 1;
  const sx = sunPos[0] / sunLen;
  const sy = sunPos[1] / sunLen;
  const sz = sunPos[2] / sunLen;

  // Direction from rock toward camera is -cameraForward.
  const toCamX = -cameraForward[0];
  const toCamY = -cameraForward[1];
  const toCamZ = -cameraForward[2];
  const dotCam = sx * toCamX + sy * toCamY + sz * toCamZ;

  if (dotCam >= 0.45) {
    return sunPos;
  }

  // Keep the sun on the same horizontal side (right vs left) as SUN_DIRECTION,
  // lifted to a 3/4 grazing angle so craters and ridges read clearly with a dark shadow side.
  const dotRight = sx * cameraRight[0] + sy * cameraRight[1] + sz * cameraRight[2];
  const sideSign = dotRight < -0.05 ? -1 : 1;
  const lx = 0.58 * toCamX + 0.68 * sideSign * cameraRight[0] + 0.45 * cameraUp[0];
  const ly = 0.58 * toCamY + 0.68 * sideSign * cameraRight[1] + 0.45 * cameraUp[1];
  const lz = 0.58 * toCamZ + 0.68 * sideSign * cameraRight[2] + 0.45 * cameraUp[2];
  const lLen = Math.hypot(lx, ly, lz) || 1;
  return [(lx / lLen) * sunLen, (ly / lLen) * sunLen, (lz / lLen) * sunLen];
}

/**
 * Blend between the overview rig (t = 0) and the NEO-view rig (t = 1).
 * Clamps out-of-range or non-finite inputs to [0, 1].
 */
export function blendLightRig(t: number): LightRig {
  const e = clamp01(t);
  if (e <= 0) return OVERVIEW_LIGHT_RIG;
  if (e >= 1) return NEO_VIEW_LIGHT_RIG;

  return {
    ambient: {
      intensity: lerp(
        OVERVIEW_LIGHT_RIG.ambient.intensity,
        NEO_VIEW_LIGHT_RIG.ambient.intensity,
        e,
      ),
      color: lerp3(
        OVERVIEW_LIGHT_RIG.ambient.color,
        NEO_VIEW_LIGHT_RIG.ambient.color,
        e,
      ),
    },
    hemisphere: {
      intensity: lerp(
        OVERVIEW_LIGHT_RIG.hemisphere.intensity,
        NEO_VIEW_LIGHT_RIG.hemisphere.intensity,
        e,
      ),
      skyColor: lerp3(
        OVERVIEW_LIGHT_RIG.hemisphere.skyColor,
        NEO_VIEW_LIGHT_RIG.hemisphere.skyColor,
        e,
      ),
      groundColor: lerp3(
        OVERVIEW_LIGHT_RIG.hemisphere.groundColor,
        NEO_VIEW_LIGHT_RIG.hemisphere.groundColor,
        e,
      ),
    },
    key: {
      intensity: lerp(
        OVERVIEW_LIGHT_RIG.key.intensity,
        NEO_VIEW_LIGHT_RIG.key.intensity,
        e,
      ),
      color: lerp3(OVERVIEW_LIGHT_RIG.key.color, NEO_VIEW_LIGHT_RIG.key.color, e),
      position: lerp3(
        OVERVIEW_LIGHT_RIG.key.position,
        NEO_VIEW_LIGHT_RIG.key.position,
        e,
      ),
    },
    fill: {
      intensity: lerp(
        OVERVIEW_LIGHT_RIG.fill.intensity,
        NEO_VIEW_LIGHT_RIG.fill.intensity,
        e,
      ),
      color: lerp3(
        OVERVIEW_LIGHT_RIG.fill.color,
        NEO_VIEW_LIGHT_RIG.fill.color,
        e,
      ),
      position: lerp3(
        OVERVIEW_LIGHT_RIG.fill.position,
        NEO_VIEW_LIGHT_RIG.fill.position,
        e,
      ),
    },
  };
}

/**
 * Advance the linear light-rig blend toward `target` (0 or 1) over `durationSec`.
 * Under reduced motion (or zero duration), cuts straight to `target`.
 */
export function stepLightBlend(
  current: number,
  target: number,
  deltaSec: number,
  durationSec: number,
  reducedMotion: boolean,
): number {
  const goal = clamp01(target);
  if (reducedMotion || durationSec <= 0 || !Number.isFinite(deltaSec)) {
    return goal;
  }
  const step = Math.max(0, deltaSec) / durationSec;
  if (current < goal) return Math.min(current + step, goal);
  if (current > goal) return Math.max(current - step, goal);
  return goal;
}
