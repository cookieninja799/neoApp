/**
 * Pure light-rig definitions, blending, and application for the Scene (ticket 17).
 * Away from a NEO view, the overview rig keeps Earth and markers evenly legible.
 * At a NEO view, the rig blends to hard sunlight strictly from SUN_DIRECTION
 * (matching Earth's shader) with a dark shadow side and a faint cool fill from
 * behind. (Earlier camera-relative key light substitution was withdrawn: the
 * sun always comes from SUN_DIRECTION.)
 */
import * as THREE from "three";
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
/** sRGB channel fractions in [0, 1] (passed to Three.js with THREE.SRGBColorSpace). */
export type RgbTuple = readonly [number, number, number];

export interface LightRig {
  readonly ambient: {
    readonly intensity: number;
    readonly color: RgbTuple;
  };
  readonly hemisphere: {
    readonly intensity: number;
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

export interface SceneLightTargets {
  readonly ambient: THREE.AmbientLight | null;
  readonly hemisphere: THREE.HemisphereLight | null;
  readonly key: THREE.DirectionalLight | null;
  readonly fill: THREE.DirectionalLight | null;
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

/** NEO-view rig: hard sunlight from SUN_DIRECTION, dim cool ambient, faint cool rear fill (prototype C). */
export const NEO_VIEW_LIGHT_RIG: LightRig = {
  ambient: {
    intensity: NEO_VIEW_AMBIENT_LIGHT_INTENSITY,
    color: hexToRgb("#6b84a6"),
  },
  hemisphere: {
    intensity: NEO_VIEW_HEMISPHERE_LIGHT_INTENSITY,
  },
  key: {
    intensity: NEO_VIEW_KEY_LIGHT_INTENSITY,
    color: hexToRgb("#fffaf0"),
    position: SUN_DIRECTION,
  },
  fill: {
    intensity: NEO_VIEW_FILL_LIGHT_INTENSITY,
    color: hexToRgb("#466899"),
    position: [-SUN_DIRECTION[0], -SUN_DIRECTION[1], -SUN_DIRECTION[2]],
  },
};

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
 * Apply a LightRig to the four Three.js lights, converting sRGB fractions via
 * `THREE.SRGBColorSpace` so colors match JSX hex props identically.
 */
export function applyLightRig(
  lights: SceneLightTargets,
  rig: LightRig,
): void {
  if (lights.ambient) {
    lights.ambient.intensity = rig.ambient.intensity;
    lights.ambient.color.setRGB(
      rig.ambient.color[0],
      rig.ambient.color[1],
      rig.ambient.color[2],
      THREE.SRGBColorSpace,
    );
  }
  if (lights.hemisphere) {
    lights.hemisphere.intensity = rig.hemisphere.intensity;
  }
  if (lights.key) {
    lights.key.intensity = rig.key.intensity;
    lights.key.color.setRGB(
      rig.key.color[0],
      rig.key.color[1],
      rig.key.color[2],
      THREE.SRGBColorSpace,
    );
    lights.key.position.set(
      rig.key.position[0],
      rig.key.position[1],
      rig.key.position[2],
    );
  }
  if (lights.fill) {
    lights.fill.intensity = rig.fill.intensity;
    lights.fill.color.setRGB(
      rig.fill.color[0],
      rig.fill.color[1],
      rig.fill.color[2],
      THREE.SRGBColorSpace,
    );
    lights.fill.position.set(
      rig.fill.position[0],
      rig.fill.position[1],
      rig.fill.position[2],
    );
  }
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
