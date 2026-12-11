import { describe, expect, it } from "vitest";
import { nearestOnScreen } from "./nearestPick";

describe("nearestOnScreen: the tap goes to the NEO drawn nearest the finger", () => {
  it("picks the candidate whose drawn centre is nearest the tap, not the first hit", () => {
    const hits = [
      { item: "front", x: 102, y: 100 },
      { item: "behind", x: 98, y: 100 },
    ];
    expect(nearestOnScreen(hits, { x: 97, y: 100 })).toBe("behind");
    expect(nearestOnScreen(hits, { x: 103, y: 100 })).toBe("front");
  });

  it("keeps the first hit (nearest the camera) on a tie", () => {
    const hits = [
      { item: "front", x: 100, y: 102 },
      { item: "behind", x: 100, y: 98 },
    ];
    expect(nearestOnScreen(hits, { x: 100, y: 100 })).toBe("front");
  });

  it("returns null with no candidates and skips positions that are not numbers", () => {
    expect(nearestOnScreen([], { x: 0, y: 0 })).toBeNull();
    const hits = [
      { item: "lost", x: Number.NaN, y: 0 },
      { item: "kept", x: 50, y: 50 },
    ];
    expect(nearestOnScreen(hits, { x: 0, y: 0 })).toBe("kept");
  });
});
