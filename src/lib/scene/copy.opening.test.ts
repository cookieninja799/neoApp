import { describe, expect, it } from "vitest";
import * as copy from "@/lib/scene/copy.opening";

const ALARM_WORDS = /\b(danger|dangerous|threat|threats|hazardous)\b/i;
const BRITISH_SPELLING =
  /\b(kilometres?|metres?|centre|centred|colour|neighbour\w*|grey|analyse)\b/i;

function expectCalmAmericanText(text: string): void {
  expect(text.trim().length).toBeGreaterThan(0);
  expect(text.replace(/potentially hazardous/gi, "")).not.toMatch(ALARM_WORDS);
  expect(text).not.toMatch(BRITISH_SPELLING);
}

describe("opening and readout copy", () => {
  it("every string constant is calm American text", () => {
    for (const [name, value] of Object.entries(copy)) {
      if (typeof value === "string") {
        expect(value.length, name).toBeGreaterThan(0);
        expectCalmAmericanText(value);
      }
    }
  });

  it("every function's output is calm American text", () => {
    expectCalmAmericanText(copy.nearestCaption("2024 XY", 0.34));
    expectCalmAmericanText(copy.stretchBetweenLabel("the Moon's orbit", "the closest NEO"));
    expectCalmAmericanText(copy.lightFromEarthLine("1.28 s"));
    expectCalmAmericanText(copy.closestTodayLine("2024 XY", 0.3));
    expectCalmAmericanText(copy.distanceFromEarthLine(384_400, 1));
    expectCalmAmericanText(copy.sliderValueText("Moon", 384_400, 1));
  });

  it("states a distance in kilometers and lunar distances", () => {
    expect(copy.distanceFromEarthLine(384_400, 1)).toBe(
      "384,400 km from Earth, 1 lunar distance",
    );
    expect(copy.distanceFromEarthLine(38_440, 0.1)).toBe(
      "38,440 km from Earth, 0.1 lunar distances",
    );
    expect(copy.distanceFromEarthLine(29_600_000, 77)).toBe(
      "29.6 million km from Earth, 77 lunar distances",
    );
  });

  it("words the slider's value as spoken: stop name, kilometers, lunar distances", () => {
    expect(copy.sliderValueText("Moon", 384_400, 1)).toBe(
      "Moon, 384,400 kilometers, 1 lunar distance",
    );
    expect(
      copy.sliderValueText("Between the closest NEO and all of today's NEOs", 29_600_000, 77),
    ).toBe(
      "Between the closest NEO and all of today's NEOs, 29.6 million kilometers, 77 lunar distances",
    );
  });

  it("names the Closest NEO stop's NEO and distance, by the same name as its button", () => {
    expect(copy.nearestCaption("2024 XY", 0.34)).toBe(
      "Closest NEO: 2024 XY at 0.34 lunar distances",
    );
    expect(copy.nearestCaption("2024 XY", 0.34)).not.toMatch(/^Nearest/);
  });

  it("labels an empty stretch between two stops", () => {
    expect(
      copy.stretchBetweenLabel(copy.stopInSentence("moon"), copy.stopInSentence("nearest")),
    ).toBe("Empty space between the Moon's orbit and the closest NEO");
  });
});

describe("plain words for the readout (ticket 16)", () => {
  const KINDS = ["earth", "moon", "nearest", "today"] as const;

  it("names each stop by its kind, never Nearest or Today alone", () => {
    expect(copy.stopDisplayName("earth")).toBe("Earth");
    expect(copy.stopDisplayName("moon")).toBe("Moon's orbit");
    expect(copy.stopDisplayName("nearest")).toBe("Closest NEO");
    expect(copy.stopDisplayName("today")).toBe("All of today's NEOs");
    for (const kind of KINDS) {
      expect(copy.stopDisplayName(kind)).not.toMatch(/^(Nearest|Today)$/);
      expectCalmAmericanText(copy.stopDisplayName(kind));
      expectCalmAmericanText(copy.stopInSentence(kind));
    }
  });

  it("words the in-between labels with the display names, inside a sentence", () => {
    expect(
      copy.betweenLabel(copy.stopInSentence("earth"), copy.stopInSentence("moon")),
    ).toBe("Between Earth and the Moon's orbit");
    expect(copy.closerThanLabel(copy.stopInSentence("earth"))).toBe("Close to Earth");
    expect(copy.beyondLabel(copy.stopInSentence("today"))).toBe(
      "Farther out than all of today's NEOs",
    );
  });

  it("gives the distance a visible heading saying whose distance it is", () => {
    expect(copy.READOUT_HEADING).toBe("Distance from Earth to your view");
  });

  it("says what light crosses: from Earth to your view, never 'reach it'", () => {
    const line = copy.lightFromEarthLine("0.06 s");
    expect(line).toBe("Light from Earth takes 0.06 s to reach your view");
    expect(line.toLowerCase()).toContain("light from earth");
    expect(line).not.toContain("reach it");
    expectCalmAmericanText(line);
  });

  it("names today's closest NEO and its distance in lunar distances", () => {
    expect(copy.closestTodayLine("(2024 XY)", 0.3)).toBe(
      "Closest today: (2024 XY), 0.3 lunar distances",
    );
    expect(copy.closestTodayLine("(2024 XY)", 1)).toBe(
      "Closest today: (2024 XY), 1 lunar distance",
    );
    expectCalmAmericanText(copy.closestTodayLine("(2024 XY)", 104.59));
  });

  it("splits the big distance into kilometers and lunar distances", () => {
    expect(copy.kilometersAmount(17_520)).toBe("17,520 km");
    expect(copy.kilometersAmount(29_600_000)).toBe("29.6 million km");
    expect(copy.lunarDistancesAmount(0.0456)).toBe("0.05 lunar distances");
    expect(copy.lunarDistancesAmount(1)).toBe("1 lunar distance");
  });

  it("names where the view is at a NEO view", () => {
    expect(copy.neoViewStretchLabel("(2024 XY)")).toBe("Beside (2024 XY)");
    expectCalmAmericanText(copy.neoViewStretchLabel("(2024 XY)"));
  });

  it("labels the two fold buttons in plain words", () => {
    expect(copy.MORE_LABEL).toBe("More");
    expect(copy.KEY_LABEL).toBe("Key");
  });
});
