import { describe, expect, it } from "vitest";
import {
  MODE_CHOICE_KEY,
  readModeChoice,
  stepDistanceMode,
  writeModeChoice,
} from "@/lib/scene/distanceMode";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    getItem: (key: string) => (key in data ? data[key] : null),
    setItem: (key: string, value: string) => {
      data[key] = value;
    },
    data,
  };
}

describe("stepDistanceMode", () => {
  it("moves toward the target, one way only, and lands on it", () => {
    let value = 0;
    const seen: number[] = [];
    for (let i = 0; i < 100; i += 1) {
      value = stepDistanceMode(value, 1, 0.05, { reducedMotion: false });
      seen.push(value);
    }
    for (let i = 1; i < seen.length; i += 1) {
      expect(seen[i]).toBeGreaterThanOrEqual(seen[i - 1]);
    }
    expect(seen[0]).toBeGreaterThan(0);
    expect(seen[0]).toBeLessThan(1);
    expect(value).toBe(1);
  });

  it("goes back the other way too", () => {
    let value = 1;
    for (let i = 0; i < 100; i += 1) {
      value = stepDistanceMode(value, 0, 0.05, { reducedMotion: false });
    }
    expect(value).toBe(0);
  });

  it("switches at once under reduced motion", () => {
    expect(stepDistanceMode(0, 1, 0.001, { reducedMotion: true })).toBe(1);
    expect(stepDistanceMode(1, 0, 0.001, { reducedMotion: true })).toBe(0);
  });

  it("stays put with no time passed and ignores bad numbers", () => {
    expect(stepDistanceMode(0.3, 1, 0, { reducedMotion: false })).toBe(0.3);
    expect(stepDistanceMode(Number.NaN, 1, 0.1, { reducedMotion: false })).toBeGreaterThanOrEqual(0);
    expect(stepDistanceMode(0.5, 0.5, 1, { reducedMotion: false })).toBe(0.5);
  });
});

describe("the visitor's choice for the session", () => {
  it("is empty until the visitor chooses", () => {
    expect(readModeChoice(memoryStorage())).toBeNull();
    expect(readModeChoice(null)).toBeNull();
  });

  it("holds what was written", () => {
    const storage = memoryStorage();
    writeModeChoice(storage, 1);
    expect(readModeChoice(storage)).toBe(1);
    writeModeChoice(storage, 0);
    expect(readModeChoice(storage)).toBe(0);
  });

  it("ignores anything it did not write", () => {
    expect(readModeChoice(memoryStorage({ [MODE_CHOICE_KEY]: "maybe" }))).toBeNull();
  });

  it("survives a storage that throws", () => {
    const broken = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(readModeChoice(broken)).toBeNull();
    expect(() => writeModeChoice(broken, 1)).not.toThrow();
  });
});
