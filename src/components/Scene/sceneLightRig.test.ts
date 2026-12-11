import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { SUN_DIRECTION } from "./earthShaders";
import {
  NEO_VIEW_LIGHT_RIG,
  OVERVIEW_LIGHT_RIG,
  applyLightRig,
  blendLightRig,
  stepLightBlend,
} from "./sceneLightRig";

describe("blendLightRig", () => {
  it("returns the overview rig at 0 (without a NEO view)", () => {
    const rig = blendLightRig(0);
    expect(rig).toEqual(OVERVIEW_LIGHT_RIG);
    expect(rig.ambient.intensity).toBeGreaterThan(0.5);
    expect(rig.hemisphere.intensity).toBeGreaterThan(0.5);
    expect(rig.key.position).toEqual(SUN_DIRECTION);
  });

  it("returns the NEO-view rig at 1 (hard sunlight from SUN_DIRECTION, dark shadow side)", () => {
    const rig = blendLightRig(1);
    expect(rig).toEqual(NEO_VIEW_LIGHT_RIG);
    expect(rig.ambient.intensity).toBeCloseTo(0.07, 4);
    expect(rig.hemisphere.intensity).toBe(0);
    expect(rig.key.intensity).toBeCloseTo(3.6, 4);
    expect(rig.key.position).toEqual(SUN_DIRECTION);
    expect(rig.fill.intensity).toBeCloseTo(0.22, 4);
    // Fill comes from behind the sun (opposite side).
    const dot =
      rig.fill.position[0] * SUN_DIRECTION[0] +
      rig.fill.position[1] * SUN_DIRECTION[1] +
      rig.fill.position[2] * SUN_DIRECTION[2];
    expect(dot).toBeLessThan(0);
  });

  it("blends smoothly between overview and NEO-view rigs", () => {
    const mid = blendLightRig(0.5);
    expect(mid.ambient.intensity).toBeCloseTo(
      (OVERVIEW_LIGHT_RIG.ambient.intensity +
        NEO_VIEW_LIGHT_RIG.ambient.intensity) /
        2,
      6,
    );
    expect(mid.hemisphere.intensity).toBeCloseTo(
      OVERVIEW_LIGHT_RIG.hemisphere.intensity / 2,
      6,
    );
    expect(mid.key.intensity).toBeCloseTo(
      (OVERVIEW_LIGHT_RIG.key.intensity + NEO_VIEW_LIGHT_RIG.key.intensity) / 2,
      6,
    );
    expect(mid.fill.intensity).toBeCloseTo(
      (OVERVIEW_LIGHT_RIG.fill.intensity + NEO_VIEW_LIGHT_RIG.fill.intensity) /
        2,
      6,
    );
  });

  it("clamps out-of-range and non-finite inputs", () => {
    expect(blendLightRig(-1)).toEqual(OVERVIEW_LIGHT_RIG);
    expect(blendLightRig(2)).toEqual(NEO_VIEW_LIGHT_RIG);
    expect(blendLightRig(Number.NaN)).toEqual(OVERVIEW_LIGHT_RIG);
  });
});

describe("applyLightRig", () => {
  it("writes sRGB colors to Three.js lights in the sRGB color space (matching JSX hex props)", () => {
    const ambient = new THREE.AmbientLight();
    const hemisphere = new THREE.HemisphereLight();
    const key = new THREE.DirectionalLight();
    const fill = new THREE.DirectionalLight();

    applyLightRig({ ambient, hemisphere, key, fill }, OVERVIEW_LIGHT_RIG);
    expect(ambient.color.getHexString()).toBe("d4e4f7");
    expect(key.color.getHexString()).toBe("fff8ee");
    expect(fill.color.getHexString()).toBe("9fc2f2");

    applyLightRig({ ambient, hemisphere, key, fill }, NEO_VIEW_LIGHT_RIG);
    expect(ambient.color.getHexString()).toBe("6b84a6");
    expect(key.color.getHexString()).toBe("fffaf0");
    expect(fill.color.getHexString()).toBe("466899");
    expect(ambient.intensity).toBeCloseTo(0.07, 4);
    expect(hemisphere.intensity).toBe(0);
    expect(key.intensity).toBeCloseTo(3.6, 4);
    expect(fill.intensity).toBeCloseTo(0.22, 4);
  });
});

describe("stepLightBlend", () => {
  it("advances smoothly over the move duration under normal motion", () => {
    const next = stepLightBlend(0, 1, 0.7, 1.4, false);
    expect(next).toBeCloseTo(0.5, 6);
    expect(stepLightBlend(next, 1, 0.7, 1.4, false)).toBe(1);
    expect(stepLightBlend(1, 0, 0.7, 1.4, false)).toBeCloseTo(0.5, 6);
  });

  it("cuts immediately under reduced motion", () => {
    expect(stepLightBlend(0, 1, 0.016, 1.4, true)).toBe(1);
    expect(stepLightBlend(1, 0, 0.016, 1.4, true)).toBe(0);
  });
});
