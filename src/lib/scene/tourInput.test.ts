import { describe, expect, it } from "vitest";
import { tourInputOwner, type TourInputKind } from "@/lib/scene/tourInput";
import type { TourPhase } from "@/lib/scene/tourController";

describe("tourInputOwner", () => {
  const stepInputs: readonly TourInputKind[] = [
    "wheel",
    "swipe",
    "key-space",
    "key-arrow",
    "key-page",
  ];

  it("gives wheel, swipe, Space, Page Down/Up and arrows to the tour while playing or waiting", () => {
    for (const phase of ["playing", "waiting"] as const) {
      for (const input of stepInputs) {
        expect(tourInputOwner(phase, input)).toBe("tour");
      }
      expect(tourInputOwner(phase, "key-escape")).toBe("tour");
      expect(tourInputOwner(phase, "key-escape", { overlayOpen: true })).toBe("none");
    }
  });

  it("returns wheel, Space, arrows, brackets and Esc to the track once ended", () => {
    for (const input of [
      "wheel",
      "key-space",
      "key-arrow",
      "key-page",
      "key-escape",
      "key-bracket",
      "key-home-end",
      "drag",
      "pinch",
    ] as const) {
      expect(tourInputOwner("ended", input)).toBe("track");
    }
  });

  it("never gives Tab, drag, pinch, brackets or Home/End to the tour", () => {
    const phases: readonly TourPhase[] = ["playing", "waiting", "held", "ended"];
    for (const phase of phases) {
      expect(tourInputOwner(phase, "key-tab")).toBe("none");
      expect(tourInputOwner(phase, "drag")).toBe("track");
    }
    for (const phase of ["playing", "waiting", "held"] as const) {
      expect(tourInputOwner(phase, "pinch")).toBe("none");
      expect(tourInputOwner(phase, "key-bracket")).toBe("none");
      expect(tourInputOwner(phase, "key-home-end")).toBe("none");
    }
  });

  it("suppresses tour stepping while held (a panel is open over the tour)", () => {
    for (const input of stepInputs) {
      expect(tourInputOwner("held", input)).toBe("none");
    }
    expect(tourInputOwner("held", "key-escape", { overlayOpen: true })).toBe("none");
  });
});
