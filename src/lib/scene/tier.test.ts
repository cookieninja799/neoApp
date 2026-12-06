import { describe, expect, it } from "vitest";
import {
  DESKTOP_DPR_CAP,
  PHONE_DPR_CAP,
  PHONE_WIDTH_BREAKPOINT_PX,
  resolveSceneTier,
  type SceneTierInput,
} from "@/lib/scene/tier";

describe("resolveSceneTier", () => {
  it("exports the phone DPR cap (1.5), desktop DPR cap, and width breakpoint", () => {
    expect(PHONE_DPR_CAP).toBe(1.5);
    expect(DESKTOP_DPR_CAP).toBe(2);
    expect(PHONE_WIDTH_BREAKPOINT_PX).toBe(768);
  });

  it("returns the desktop tier for a wide viewport with a fine pointer and no reduced motion", () => {
    const tier = resolveSceneTier({
      viewportWidth: 1280,
      pointer: "fine",
      reducedMotion: false,
    });

    expect(tier).toEqual({
      phone: false,
      reducedMotion: false,
      dprCap: 2,
      frameloop: "always",
      allowsAutoMotion: true,
    });
  });

  it("returns the phone tier for a narrow viewport, capping dpr at 1.5", () => {
    const tier = resolveSceneTier({
      viewportWidth: 390,
      pointer: "coarse",
      reducedMotion: false,
    });

    expect(tier).toEqual({
      phone: true,
      reducedMotion: false,
      dprCap: 1.5,
      frameloop: "always",
      allowsAutoMotion: true,
    });
  });

  it("returns the phone tier for a narrow viewport even with a fine pointer", () => {
    const tier = resolveSceneTier({
      viewportWidth: 480,
      pointer: "fine",
      reducedMotion: false,
    });

    expect(tier).toEqual({
      phone: true,
      reducedMotion: false,
      dprCap: 1.5,
      frameloop: "always",
      allowsAutoMotion: true,
    });
  });

  it("returns the still desktop tier when reduced motion is enabled on desktop", () => {
    const tier = resolveSceneTier({
      viewportWidth: 1440,
      pointer: "fine",
      reducedMotion: true,
    });

    expect(tier).toEqual({
      phone: false,
      reducedMotion: true,
      dprCap: 2,
      frameloop: "demand",
      allowsAutoMotion: false,
    });
  });

  it("combines phone and reduced motion into the still, light tier", () => {
    const tier = resolveSceneTier({
      viewportWidth: 390,
      pointer: "coarse",
      reducedMotion: true,
    });

    expect(tier).toEqual({
      phone: true,
      reducedMotion: true,
      dprCap: 1.5,
      frameloop: "demand",
      allowsAutoMotion: false,
    });
  });

  it("switches from phone to desktop at the width breakpoint boundary", () => {
    const justBelow = resolveSceneTier({
      viewportWidth: PHONE_WIDTH_BREAKPOINT_PX - 1,
      pointer: "fine",
      reducedMotion: false,
    });
    const atBreakpoint = resolveSceneTier({
      viewportWidth: PHONE_WIDTH_BREAKPOINT_PX,
      pointer: "fine",
      reducedMotion: false,
    });

    expect(justBelow.phone).toBe(true);
    expect(justBelow.dprCap).toBe(1.5);

    expect(atBreakpoint.phone).toBe(false);
    expect(atBreakpoint.dprCap).toBe(2);
  });

  it("returns the phone tier for a coarse pointer on a wide viewport", () => {
    const tier = resolveSceneTier({
      viewportWidth: 1280,
      pointer: "coarse",
      reducedMotion: false,
    });

    expect(tier).toEqual({
      phone: true,
      reducedMotion: false,
      dprCap: 1.5,
      frameloop: "always",
      allowsAutoMotion: true,
    });
  });

  it("returns equal outputs for equal inputs", () => {
    const input: SceneTierInput = {
      viewportWidth: 390,
      pointer: "coarse",
      reducedMotion: true,
    };

    const first = resolveSceneTier(input);
    const second = resolveSceneTier({ ...input });

    expect(first).toEqual(second);
  });

  it("treats non-positive or non-finite viewport widths as non-narrow", () => {
    for (const width of [0, -320, Number.NaN, Number.POSITIVE_INFINITY]) {
      const fineTier = resolveSceneTier({
        viewportWidth: width,
        pointer: "fine",
        reducedMotion: false,
      });
      expect(fineTier.phone).toBe(false);
      expect(fineTier.dprCap).toBe(2);

      const coarseTier = resolveSceneTier({
        viewportWidth: width,
        pointer: "coarse",
        reducedMotion: false,
      });
      expect(coarseTier.phone).toBe(true);
      expect(coarseTier.dprCap).toBe(1.5);
    }
  });
});
