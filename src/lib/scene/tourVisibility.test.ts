import { describe, expect, it } from "vitest";
import { tourVisibility } from "@/lib/scene/tourVisibility";

describe("tourVisibility", () => {
  it("hides master HUD and all labels during beat 1, showing intro block and Skip/Next", () => {
    const v = tourVisibility({
      phase: "waiting",
      beatId: "intro",
      labelException: "none",
    });
    expect(v.showTourControls).toBe(true);
    expect(v.showIntroBlock).toBe(true);
    expect(v.showRestartButton).toBe(false);
    expect(v.showSceneHud).toBe(false);
    expect(v.neoViewCardMode).toBe("hidden");
    expect(v.showNeoLabels).toBe(false);
    expect(v.showMoonLabel).toBe(false);
    expect(v.showEarthLabel).toBe(false);
  });

  it("shows NEO names during beat 2 and hides them in beat 3", () => {
    const beat2 = tourVisibility({
      phase: "playing",
      beatId: "pullback",
      labelException: "neo-names",
    });
    expect(beat2.showTourControls).toBe(true);
    expect(beat2.showIntroBlock).toBe(false);
    expect(beat2.showSceneHud).toBe(false);
    expect(beat2.showNeoLabels).toBe(true);

    const beat3 = tourVisibility({
      phase: "waiting",
      beatId: "light",
      labelException: "arrival-times",
    });
    expect(beat3.showTourControls).toBe(true);
    expect(beat3.showSceneHud).toBe(false);
    expect(beat3.showNeoLabels).toBe(false);
  });

  it("shows only the caption in beat 4's NEO view card, with Earth and Moon labels allowed", () => {
    const beat4 = tourVisibility({
      phase: "waiting",
      beatId: "rock",
      labelException: "earth-and-moon",
    });
    expect(beat4.showTourControls).toBe(true);
    expect(beat4.showSceneHud).toBe(false);
    expect(beat4.neoViewCardMode).toBe("tour-caption");
    expect(beat4.showNeoLabels).toBe(false);
    expect(beat4.showEarthLabel).toBe(true);
    expect(beat4.showMoonLabel).toBe(true);
  });

  it("restores master's HUD and labels in ended and offers Start the tour again", () => {
    const ended = tourVisibility({
      phase: "ended",
      beatId: null,
      labelException: "none",
    });
    expect(ended.showTourControls).toBe(false);
    expect(ended.showIntroBlock).toBe(false);
    expect(ended.showRestartButton).toBe(true);
    expect(ended.showSceneHud).toBe(true);
    expect(ended.neoViewCardMode).toBe("full");
    expect(ended.showNeoLabels).toBe(true);
    expect(ended.showMoonLabel).toBe(true);
    expect(ended.showEarthLabel).toBe(true);
  });
});
