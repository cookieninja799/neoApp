import { describe, expect, it } from "vitest";
import { SUN_DIRECTION } from "./earthShaders";
import {
  NEO_VIEW_LIGHT_RIG,
  OVERVIEW_LIGHT_RIG,
  blendLightRig,
  neoViewKeyPosition,
  stepLightBlend,
} from "./sceneLights";

describe("blendLightRig", () => {
  it("returns the overview rig at 0 (without a NEO view)", () => {
    const rig = blendLightRig(0);
    expect(rig).toEqual(OVERVIEW_LIGHT_RIG);
    expect(rig.ambient.intensity).toBeGreaterThan(0.5);
    expect(rig.hemisphere.intensity).toBeGreaterThan(0.5);
    expect(rig.key.position).toEqual(SUN_DIRECTION);
  });

  it("returns the NEO-view rig at 1 (hard sunlight, dark shadow side)", () => {
    const rig = blendLightRig(1);
    expect(rig).toEqual(NEO_VIEW_LIGHT_RIG);
    expect(rig.ambient.intensity).toBeCloseTo(0.08, 4);
    expect(rig.hemisphere.intensity).toBe(0);
    expect(rig.key.intensity).toBeCloseTo(3.6, 4);
    expect(rig.key.position).toEqual(SUN_DIRECTION);
    expect(rig.fill.intensity).toBeCloseTo(0.25, 4);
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

describe("neoViewKeyPosition", () => {
  it("keeps SUN_DIRECTION when it already lights the camera-facing side", () => {
    // Camera looking toward -Z means toCamera is +Z, well aligned with SUN_DIRECTION [16, 12, 26].
    const pos = neoViewKeyPosition([0, 0, -1], [1, 0, 0], [0, 1, 0]);
    expect(pos).toEqual(SUN_DIRECTION);
  });

  it("rotates the key forward to a 3/4 grazing angle when the rock is backlit", () => {
    // Camera looking toward +Z puts SUN_DIRECTION behind the rock.
    const pos = neoViewKeyPosition([0, 0, 1], [-1, 0, 0], [0, 1, 0]);
    const len = Math.hypot(pos[0], pos[1], pos[2]);
    // toCamera is [0, 0, -1]; dot(L, toCamera) should be ~0.58 (3/4 front-side angle, not flat).
    const dotToCam = -pos[2] / len;
    expect(dotToCam).toBeGreaterThan(0.45);
    expect(dotToCam).toBeLessThan(0.75);
  });
});
