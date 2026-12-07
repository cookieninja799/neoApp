import { describe, expect, it } from "vitest";
import { DRAWN_NOTE } from "@/lib/scene/copy";
import * as copy from "@/lib/scene/copy.view";

const ALARM_WORDS = /\b(danger|dangerous|threat|threats|hazardous|warning|alert|collision|impact)\b/i;
const BRITISH_SPELLING =
  /\b(kilometres?|metres?|centre|centred|colour|neighbour\w*|grey|analyse)\b/i;

function expectCalmAmericanText(text: string): void {
  expect(text.trim().length).toBeGreaterThan(0);
  expect(text.replace(/potentially hazardous/gi, "")).not.toMatch(ALARM_WORDS);
  expect(text).not.toMatch(BRITISH_SPELLING);
}

describe("view-from-a-NEO copy", () => {
  it("every string constant is non-empty calm American text", () => {
    for (const [name, value] of Object.entries(copy)) {
      if (typeof value === "string") {
        expect(value.length, name).toBeGreaterThan(0);
        expectCalmAmericanText(value);
      }
    }
  });

  it("every function's output is calm American text", () => {
    for (const angle of [0, 1, 2, 3, 4, 5, 6, -1, Number.NaN]) {
      expectCalmAmericanText(copy.earthOffScreenSentence(53.13, angle));
      expectCalmAmericanText(copy.earthMarkerDescription(53.13, angle));
      expectCalmAmericanText(copy.screenDirectionWords(angle));
    }
    expectCalmAmericanText(copy.earthOnScreenSentence(12.4));
    for (const scale of [0.25, 0.55, 1, 3.2, Number.NaN, 0, -2]) {
      expectCalmAmericanText(copy.viewingScaleLine(scale));
      expectCalmAmericanText(copy.viewingScaleNote(scale));
    }
    expectCalmAmericanText(copy.missDistanceValue(38_440_000));
    expectCalmAmericanText(copy.speedValue(14.1));
  });

  it("names the button as the ticket does", () => {
    expect(copy.VIEW_FROM_HERE_LABEL).toBe("View from here");
    expect(copy.BACK_TO_EARTH_LABEL).toBe("Back to Earth");
    expect(copy.VIEW_SHAPE_SPIN_LABEL).toBe("View, shape and spin");
  });

  it("states Miss distance and speed in plain units", () => {
    expect(copy.missDistanceValue(38_440_000)).toBe("38 million km");
    expect(copy.missDistanceValue(4_100_000)).toBe("4.1 million km");
    expect(copy.missDistanceValue(384_400)).toBe("384,400 km");
    expect(copy.speedValue(14.1)).toBe("14.1 km/s");
    expect(copy.speedValue(6.8)).toBe("6.8 km/s");
    expect(copy.missDistanceValue(Number.NaN)).toBe("0 km");
  });

  it("words the direction of Earth from the screen angle", () => {
    expect(copy.screenDirectionWords(0)).toBe("right");
    expect(copy.screenDirectionWords(Math.PI / 2)).toBe("up");
    expect(copy.screenDirectionWords(Math.PI)).toBe("left");
    expect(copy.screenDirectionWords(-Math.PI / 2)).toBe("down");
    expect(copy.screenDirectionWords(Math.PI * 1.25)).toBe("lower left");
    expect(copy.screenDirectionWords(-Math.PI / 4)).toBe("lower right");
    expect(copy.earthOffScreenSentence(53.13, Math.PI * 0.75)).toBe(
      "Earth is off the screen, 53 degrees toward the upper left from where you are looking",
    );
    expect(copy.earthOnScreenSentence(12.4)).toBe(
      "Earth is 12 degrees from the center of the view",
    );
  });

  it("says the rock is drawn larger than life only when it is, and always says what is drawn", () => {
    expect(copy.viewingScaleNote(3)).toBe(DRAWN_NOTE);
    expect(copy.viewingScaleNote(0.55)).not.toBe(DRAWN_NOTE);
    expect(copy.viewingScaleNote(0.55)).not.toMatch(/larger/i);
    expect(copy.viewingScaleNote(0.55)).toMatch(/true apparent size/);
    expect(copy.viewingScaleLine(0.547)).toBe("Rock drawn at 55% of its true size");
    expect(copy.viewingScaleLine(3.24)).toBe("Rock drawn at 3.2 times its true size");
  });
});
