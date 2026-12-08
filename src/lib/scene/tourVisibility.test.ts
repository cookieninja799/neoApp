import { describe, expect, it } from "vitest";
import { tourVisibility } from "@/lib/scene/tourVisibility";

describe("tourVisibility", () => {
  it("hides master HUD, ruler ring labels, Earth label, and NEO labels during beat 1", () => {
    const v = tourVisibility({
      phase: "waiting",
      beatId: "intro",
      labelException: "none",
      layout: "true",
      layoutLabeled: false,
    });
    expect(v.showTourControls).toBe(true);
    expect(v.showIntroBlock).toBe(true);
    expect(v.showCompressedLabel).toBe(false);
    expect(v.showRestartButton).toBe(false);
    expect(v.showSceneHud).toBe(false);
    expect(v.neoViewCardMode).toBe("hidden");
    expect(v.showNeoLabels).toBe(false);
    expect(v.showMoonLabel).toBe(false);
    expect(v.showEarthLabel).toBe(false);
    expect(v.showRulerRingLabels).toBe(false);
  });

  it("shows NEO names during beat 2 and shows compressed label when layout is compressed", () => {
    const beat2 = tourVisibility({
      phase: "playing",
      beatId: "pullback",
      labelException: "neo-names",
      layout: "compressed",
      layoutLabeled: true,
    });
    expect(beat2.showTourControls).toBe(true);
    expect(beat2.showIntroBlock).toBe(false);
    expect(beat2.showCompressedLabel).toBe(true);
    expect(beat2.showSceneHud).toBe(false);
    expect(beat2.showNeoLabels).toBe(true);
    expect(beat2.showArrivalLabels).toBe(false);
    expect(beat2.showEarthLabel).toBe(true);
    expect(beat2.showRulerRingLabels).toBe(false);

    const beat3 = tourVisibility({
      phase: "waiting",
      beatId: "light",
      labelException: "arrival-times",
      layout: "compressed",
      layoutLabeled: true,
    });
    expect(beat3.showTourControls).toBe(true);
    expect(beat3.showCompressedLabel).toBe(true);
    expect(beat3.showSceneHud).toBe(false);
    expect(beat3.showNeoLabels).toBe(false);
    expect(beat3.showArrivalLabels).toBe(true);
    expect(beat3.showRulerRingLabels).toBe(true);

    // Compressed label stays visible while the drawn layout is still tweening out (Spec other 1).
    const tweeningOut = tourVisibility({
      phase: "playing",
      beatId: "rock",
      labelException: "earth-and-moon",
      layout: "true",
      layoutLabeled: false,
      drawnCompressed: true,
    });
    expect(tweeningOut.showCompressedLabel).toBe(true);
  });

  it("on a step back to beat 1 the compressed label stays until the picture is true, and beat 1's block waits for it", () => {
    const stillCompressed = tourVisibility({
      phase: "waiting",
      beatId: "intro",
      labelException: "none",
      layout: "true",
      layoutLabeled: false,
      drawnCompressed: true,
    });
    expect(stillCompressed.showCompressedLabel).toBe(true);
    expect(stillCompressed.showIntroBlock).toBe(false);
    expect(stillCompressed.showTourControls).toBe(true);

    const nowTrue = tourVisibility({
      phase: "waiting",
      beatId: "intro",
      labelException: "none",
      layout: "true",
      layoutLabeled: false,
      drawnCompressed: false,
    });
    expect(nowTrue.showCompressedLabel).toBe(false);
    expect(nowTrue.showIntroBlock).toBe(true);
  });

  it("shows tour-mode NEO card in beat 4 with Earth and Moon labels allowed", () => {
    const beat4 = tourVisibility({
      phase: "waiting",
      beatId: "rock",
      labelException: "earth-and-moon",
      layout: "true",
      layoutLabeled: false,
    });
    expect(beat4.showTourControls).toBe(true);
    expect(beat4.showCompressedLabel).toBe(false);
    expect(beat4.showSceneHud).toBe(false);
    expect(beat4.neoViewCardMode).toBe("tour");
    expect(beat4.showNeoLabels).toBe(false);
    expect(beat4.showEarthLabel).toBe(true);
    expect(beat4.showMoonLabel).toBe(true);
    expect(beat4.showRulerRingLabels).toBe(false);
  });

  it("restores master's HUD and labels in ended and offers Start the tour again", () => {
    const ended = tourVisibility({
      phase: "ended",
      beatId: null,
      labelException: "none",
    });
    expect(ended.showTourControls).toBe(false);
    expect(ended.showIntroBlock).toBe(false);
    expect(ended.showCompressedLabel).toBe(false);
    expect(ended.showRestartButton).toBe(true);
    expect(ended.showSceneHud).toBe(true);
    expect(ended.neoViewCardMode).toBe("full");
    expect(ended.showNeoLabels).toBe(true);
    expect(ended.showMoonLabel).toBe(true);
    expect(ended.showEarthLabel).toBe(true);
    expect(ended.showRulerRingLabels).toBe(true);
  });
});
