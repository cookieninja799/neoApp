import { describe, expect, it } from "vitest";
import {
  DEFAULT_SKY_TINT,
  generateStarField,
  resolveSkyTint,
  STAR_COUNT_DESKTOP,
  STAR_COUNT_PHONE,
  starCountFor,
} from "./sky";

describe("generateStarField", () => {
  it("is deterministic for a seed", () => {
    const a = generateStarField(123, 400);
    const b = generateStarField(123, 400);
    expect(Array.from(a.positions)).toEqual(Array.from(b.positions));
    expect(Array.from(a.colors)).toEqual(Array.from(b.colors));
    expect(Array.from(a.sizes)).toEqual(Array.from(b.sizes));
  });

  it("differs for another seed", () => {
    const a = generateStarField(1, 200);
    const b = generateStarField(2, 200);
    expect(Array.from(a.positions)).not.toEqual(Array.from(b.positions));
  });

  it("keeps every star on the shell, inside its radius band", () => {
    const radius = 100;
    const field = generateStarField(7, 500, radius);
    expect(field.count).toBe(500);
    for (let i = 0; i < field.count; i++) {
      const r = Math.hypot(
        field.positions[i * 3],
        field.positions[i * 3 + 1],
        field.positions[i * 3 + 2]
      );
      expect(r).toBeGreaterThanOrEqual(radius * 0.99);
      expect(r).toBeLessThanOrEqual(radius * 1.01);
    }
  });

  it("has several brightness classes and valid colors and sizes", () => {
    const field = generateStarField(9, 1500);
    const sizes = new Set(Array.from(field.sizes));
    expect(sizes.size).toBeGreaterThanOrEqual(3);
    for (const c of field.colors) {
      expect(c).toBeGreaterThanOrEqual(0);
      expect(c).toBeLessThanOrEqual(1);
    }
    const reds = [];
    for (let i = 0; i < field.count; i++) reds.push(field.colors[i * 3]);
    expect(new Set(reds.map((v) => v.toFixed(2))).size).toBeGreaterThan(5);
  });

  it("puts a share of stars in a faint band (a thin slab through the sky)", () => {
    const field = generateStarField(11, 2000, 100);
    expect(field.bandCount).toBeGreaterThan(0);
    expect(field.bandCount).toBeLessThan(field.count);
  });
});

describe("starCountFor", () => {
  it("gives phones fewer stars than desktop", () => {
    expect(starCountFor(true)).toBe(STAR_COUNT_PHONE);
    expect(starCountFor(false)).toBe(STAR_COUNT_DESKTOP);
    expect(STAR_COUNT_PHONE).toBeLessThan(STAR_COUNT_DESKTOP);
  });
});

describe("resolveSkyTint", () => {
  it("returns today's default with no tint", () => {
    expect(resolveSkyTint(undefined)).toEqual(DEFAULT_SKY_TINT);
    expect(resolveSkyTint(null)).toEqual(DEFAULT_SKY_TINT);
  });

  it("default is today's colors (background, atmosphere rim)", () => {
    expect(DEFAULT_SKY_TINT.rim).toBe("#6aa6e8");
    expect(DEFAULT_SKY_TINT.sky).toBe("#050814");
  });

  it("lets a tint override one color and keeps the rest", () => {
    const tint = resolveSkyTint({ rim: "#112233" });
    expect(tint.rim).toBe("#112233");
    expect(tint.sky).toBe(DEFAULT_SKY_TINT.sky);
  });
});
