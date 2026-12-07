import { describe, expect, it } from "vitest";
import { acesFilmic, compensateForAces } from "./toneCompensation";

describe("compensateForAces", () => {
  it("makes the tone-mapped result match the wanted color", () => {
    // The sky background in linear light (sRGB #050814 decoded).
    const wanted: [number, number, number] = [0.0015, 0.0024, 0.007];
    const pre = compensateForAces(wanted);
    const out = acesFilmic(pre);
    for (let i = 0; i < 3; i++) {
      expect(out[i]).toBeCloseTo(wanted[i], 3);
    }
  });

  it("leaves black as black and never returns a negative", () => {
    const pre = compensateForAces([0, 0, 0]);
    for (const c of pre) expect(c).toBeGreaterThanOrEqual(0);
    for (const c of acesFilmic(pre)) expect(c).toBeLessThan(1e-3);
  });

  it("raises dark colors (ACES darkens them)", () => {
    const wanted: [number, number, number] = [0.01, 0.02, 0.05];
    const pre = compensateForAces(wanted);
    expect(pre[2]).toBeGreaterThan(wanted[2]);
  });
});
