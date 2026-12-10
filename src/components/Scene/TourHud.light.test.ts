import { describe, expect, it } from "vitest";
import { IDLE_LAYOUT_TWEEN, lightFramingSettled } from "./TourHud";

describe("beat 3 waits for its framing before the light leaves Earth (guided-tour 04)", () => {
  const settled = {
    tween: IDLE_LAYOUT_TWEEN,
    trackPosition: 0.8,
    stopPosition: 0.8,
    distanceMode: 1,
    beatMode: 1 as const,
  };

  it("starts once the camera is at the beat's stop and the layout is the beat's", () => {
    expect(lightFramingSettled(settled)).toBe(true);
  });

  it("waits while the camera still eases to the stop", () => {
    expect(lightFramingSettled({ ...settled, trackPosition: 0.79 })).toBe(false);
  });

  it("waits while the layout still tweens toward the compressed view", () => {
    expect(
      lightFramingSettled({ ...settled, tween: { targetMode: 1, delayRemainingSec: 0 } }),
    ).toBe(false);
    expect(lightFramingSettled({ ...settled, distanceMode: 0.6 })).toBe(false);
  });

  it("waits with no stop to hold at", () => {
    expect(lightFramingSettled({ ...settled, stopPosition: null })).toBe(false);
  });
});
