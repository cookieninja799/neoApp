import { describe, expect, it } from "vitest";
import * as pullbackCopy from "@/lib/scene/copy.tourPullback";
import { captionSpokenText, distanceAmountLine } from "@/lib/scene/copy.tourPullback";
import { hasTourBannedWord } from "@/lib/scene/copy.tour";

const BRITISH_SPELLING =
  /\b(kilometres?|metres?|centre|centred|colour|neighbour\w*|metre|grey|analyse)\b/i;

function expectCalmAmerican(text: string): void {
  expect(text.trim().length).toBeGreaterThan(0);
  expect(hasTourBannedWord(text)).toBe(false);
  expect(text).not.toMatch(BRITISH_SPELLING);
  expect(text).not.toMatch(/Potentially hazardous/i);
}

describe("distanceAmountLine", () => {
  it("words the view's distance in km and lunar distances, as the readout does", () => {
    expect(distanceAmountLine(19_134, 0.0498)).toBe("19,134 km · 0.05 lunar distances");
    expect(distanceAmountLine(384_400, 1)).toBe("384,400 km · 1 lunar distance");
    expect(distanceAmountLine(143_000_000, 372)).toBe("143 million km · 372 lunar distances");
  });
});

describe("captionSpokenText", () => {
  it("reads a caption with its tag and note, once, as one line", () => {
    expect(captionSpokenText("Earth, 12,742 km across", "NASA", null)).toBe(
      "Earth, 12,742 km across (NASA)",
    );
    expect(
      captionSpokenText(
        "The Moon's orbit: 384,400 km, 1 lunar distance",
        "NASA",
        "worked from NASA's Miss distance",
      ),
    ).toBe(
      "The Moon's orbit: 384,400 km, 1 lunar distance (NASA, worked from NASA's Miss distance)",
    );
  });
});

describe("copy.tourPullback strings", () => {
  it("are calm, American-spelled, free of the tour's banned words and of hazard words", () => {
    const outputs = [
      distanceAmountLine(5_500_000, 14.2),
      captionSpokenText("Closest today: (2016 NV), 14.2 lunar distances", "NASA", null),
      ...(Object.values(pullbackCopy) as unknown[]).filter(
        (value): value is string => typeof value === "string",
      ),
    ];
    for (const text of outputs) expectCalmAmerican(text);
  });
});
