import { describe, expect, it } from "vitest";
import { containedTabTarget } from "@/lib/focusContain";

describe("containedTabTarget", () => {
  it("wraps Tab from the last focusable to the first", () => {
    expect(containedTabTarget(4, 3, false)).toBe(0);
  });

  it("wraps Shift+Tab from the first focusable to the last", () => {
    expect(containedTabTarget(4, 0, true)).toBe(3);
  });

  it("leaves Tab between inner focusables to the browser", () => {
    expect(containedTabTarget(4, 1, false)).toBeNull();
    expect(containedTabTarget(4, 2, true)).toBeNull();
  });

  it("brings focus from outside the container (or the container itself) back inside", () => {
    expect(containedTabTarget(4, -1, false)).toBe(0);
    expect(containedTabTarget(4, -1, true)).toBe(3);
  });

  it("has nowhere to send focus when the container holds no focusable", () => {
    expect(containedTabTarget(0, -1, false)).toBeNull();
  });
});
