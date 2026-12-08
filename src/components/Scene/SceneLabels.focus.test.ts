import { describe, expect, it } from "vitest";
import { focusedPillOrigin } from "./SceneLabels";

const VIEWPORT = { width: 1280, height: 800 };
const PILL = { width: 259, height: 22.5 };

describe("a focused marker's pill during the tour stays on screen", () => {
  it("sits right of its marker when there is room", () => {
    expect(focusedPillOrigin({ x: 600, y: 400 }, PILL, VIEWPORT)).toEqual({ x: 610, y: 388.75 });
  });

  it("flips to the marker's left when the right would run off screen (beat 3's marker at x 1200)", () => {
    const at = focusedPillOrigin({ x: 1200, y: 587 }, PILL, VIEWPORT);
    expect(at.x + PILL.width).toBeLessThanOrEqual(VIEWPORT.width);
    expect(at.x).toBe(1200 - 10 - PILL.width);
  });

  it("stays inside the viewport's height at its top and bottom edges", () => {
    expect(focusedPillOrigin({ x: 100, y: 2 }, PILL, VIEWPORT).y).toBe(0);
    expect(focusedPillOrigin({ x: 100, y: 799 }, PILL, VIEWPORT).y).toBe(800 - 22.5);
  });
});
