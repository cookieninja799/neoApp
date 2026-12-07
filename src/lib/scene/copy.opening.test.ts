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
    expectCalmAmericanText(copy.stretchBetweenLabel("Moon", "Today"));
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
    expect(copy.sliderValueText("Between Moon and Today", 29_600_000, 77)).toBe(
      "Between Moon and Today, 29.6 million kilometers, 77 lunar distances",
    );
  });

  it("names the nearest stop's NEO and distance", () => {
    expect(copy.nearestCaption("2024 XY", 0.34)).toBe(
      "Nearest: 2024 XY at 0.34 lunar distances",
    );
  });

  it("labels an empty stretch between two stops", () => {
    expect(copy.stretchBetweenLabel("Moon", "Today")).toBe(
      "Empty space between Moon and Today",
    );
  });
});
