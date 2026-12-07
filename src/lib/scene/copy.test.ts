import { describe, expect, it } from "vitest";
import * as copy from "@/lib/scene/copy";
import {
  COMPRESSED_LEGEND,
  DISTANCE_CONTROL_COMPRESSED_LABEL,
  DISTANCE_CONTROL_LABEL,
  DISTANCE_CONTROL_TRUE_LABEL,
  DRAWN_NOTE,
  EARTH_UNDER_PIXEL_LABEL,
  TRUE_LEGEND,
  WORKED_FROM_NOTE,
  earthApparentSizeLine,
  earthCaption,
  formatDuration,
  lightTravelTimeLine,
  moonOrbitCaption,
  todayCaption,
  viewFromNeoSentence,
} from "@/lib/scene/copy";

const ALARM_WORDS = /\b(danger|dangerous|threat|threats|hazardous)\b/i;
const BRITISH_SPELLING =
  /\b(kilometres?|metres?|centre|centred|colour|neighbour\w*|metre|grey|analyse)\b/i;

function withoutPotentiallyHazardous(text: string): string {
  return text.replace(/potentially hazardous/gi, "");
}

function expectCalmAmericanText(text: string): void {
  expect(text.trim().length).toBeGreaterThan(0);
  expect(withoutPotentiallyHazardous(text)).not.toMatch(ALARM_WORDS);
  expect(text).not.toMatch(BRITISH_SPELLING);
}

describe("scene copy constants", () => {
  it("states the legend lines as the ticket words them", () => {
    expect(TRUE_LEGEND).toBe(
      "Distances in true proportion; markers drawn larger than true size"
    );
    expect(COMPRESSED_LEGEND).toBe("Distances compressed");
  });

  it("labels the true / compressed control and its two options", () => {
    expect(DISTANCE_CONTROL_LABEL).toBe("Distances");
    expect(DISTANCE_CONTROL_TRUE_LABEL).toBe("True");
    expect(DISTANCE_CONTROL_COMPRESSED_LABEL).toBe("Compressed");
  });

  it("words the Earth-under-a-pixel line and the drawn note", () => {
    expect(EARTH_UNDER_PIXEL_LABEL).toBe(
      "Earth, a pip smaller than a pixel at this scale"
    );
    expect(DRAWN_NOTE).toBe(
      "The rock is drawn larger than life to be seen; Earth and the Moon are at their true apparent size"
    );
  });

  it("keeps the worked-from note as its own constant", () => {
    expect(WORKED_FROM_NOTE).toBe("worked from NASA's Miss distance");
  });

  it("exports only non-empty, calm, American-spelled strings as constants", () => {
    const constants = Object.entries(copy).filter(
      ([, value]) => typeof value === "string"
    );
    expect(constants.length).toBeGreaterThanOrEqual(8);
    for (const [, value] of constants) {
      expectCalmAmericanText(value as string);
    }
  });
});

describe("formatDuration", () => {
  it("formats seconds, minutes and hours", () => {
    expect(formatDuration(128)).toBe("2 min 8 s");
    expect(formatDuration(120)).toBe("2 min");
    expect(formatDuration(45)).toBe("45 s");
    expect(formatDuration(3900)).toBe("1 h 5 min");
    expect(formatDuration(7200)).toBe("2 h");
  });

  it("keeps a fraction under ten seconds", () => {
    expect(formatDuration(1.28)).toBe("1.28 s");
    expect(formatDuration(0.5)).toBe("0.5 s");
  });

  it("carries a rounded-up second into the minute", () => {
    expect(formatDuration(59.6)).toBe("1 min");
    expect(formatDuration(3599.9)).toBe("1 h");
  });

  it("stays finite and non-empty for zero, negative and non-finite input", () => {
    expect(formatDuration(0)).toBe("0 s");
    expect(formatDuration(-5)).toBe("0 s");
    expect(formatDuration(Number.NaN)).toBe("0 s");
    expect(formatDuration(Number.POSITIVE_INFINITY)).toBe("0 s");
  });
});

describe("lightTravelTimeLine", () => {
  it("words 128 seconds as 2 min 8 s", () => {
    expect(lightTravelTimeLine(128)).toBe("light takes 2 min 8 s to reach it");
  });

  it("gives a seconds form for 1.28 seconds", () => {
    expect(lightTravelTimeLine(1.28)).toBe("light takes 1.28 s to reach it");
  });

  it("gives an hours form for long times", () => {
    expect(lightTravelTimeLine(5400)).toBe("light takes 1 h 30 min to reach it");
  });

  it("is calm and non-empty", () => {
    for (const seconds of [0, 0.3, 1.28, 59, 128, 4000, 90000]) {
      expectCalmAmericanText(lightTravelTimeLine(seconds));
    }
  });
});

describe("pull-back captions", () => {
  it("words the Earth caption from a diameter passed in", () => {
    expect(earthCaption(12742)).toBe("Earth, 12,742 km across");
  });

  it("words the Moon's orbit caption from numbers passed in", () => {
    expect(moonOrbitCaption(384400, 1)).toBe(
      "The Moon's orbit: 384,400 km, 1 lunar distance"
    );
  });

  it("words the Today caption with the closest name and distance", () => {
    expect(todayCaption("2024 AB", 12)).toBe(
      "Today's NEOs: closest 2024 AB at 12 lunar distances"
    );
    expect(todayCaption("2024 AB", 0.34)).toBe(
      "Today's NEOs: closest 2024 AB at 0.34 lunar distances"
    );
    expect(todayCaption("2024 AB", 1)).toBe(
      "Today's NEOs: closest 2024 AB at 1 lunar distance"
    );
  });

  it("rounds large lunar distances to a whole number with separators", () => {
    expect(todayCaption("433 Eros", 1234.6)).toBe(
      "Today's NEOs: closest 433 Eros at 1,235 lunar distances"
    );
  });

  it("leaves out the number rather than printing NaN km", () => {
    for (const bad of [NaN, Infinity, -5]) {
      expect(earthCaption(bad)).toBe("Earth");
      expect(moonOrbitCaption(bad, 1)).toBe(
        "The Moon's orbit, 1 lunar distance"
      );
    }
    expect(earthCaption(NaN)).not.toContain("NaN");
    expect(moonOrbitCaption(NaN, 1)).not.toContain("NaN");
  });

  it("is calm and non-empty for the captions it words", () => {
    expectCalmAmericanText(earthCaption(12742));
    expectCalmAmericanText(moonOrbitCaption(384400, 1));
    expectCalmAmericanText(todayCaption("2024 AB", 100));
  });
});

describe("viewFromNeoSentence", () => {
  it("says the same width, never 1 times, for a ratio that rounds to 1", () => {
    for (const ratio of [1, 1.04, 0.99]) {
      const sentence = viewFromNeoSentence(100, 38_440_000, ratio);
      expect(sentence).toContain("about the same width as");
      expect(sentence).not.toContain("1 times");
    }
  });

  it("words 100 lunar distances at 38 million km as about 1/27th of the full Moon", () => {
    expect(viewFromNeoSentence(100, 38_440_000, 1 / 27.2)).toBe(
      "From here Earth is 38 million km away (100 lunar distances) and looks about 1/27th as wide as the full Moon does from your backyard"
    );
  });

  it("gives one decimal for distances under ten million km", () => {
    expect(viewFromNeoSentence(10, 3_844_000, 0.367)).toContain(
      "3.8 million km away (10 lunar distances)"
    );
  });

  it("writes a full kilometer count under a million", () => {
    expect(viewFromNeoSentence(0.5, 192_200, 7.4)).toContain(
      "192,200 km away (0.5 lunar distances)"
    );
  });

  it("says times as wide when Earth looks wider than the full Moon", () => {
    expect(viewFromNeoSentence(1, 384_400, 3.67)).toContain(
      "about 3.7 times as wide as the full Moon does from your backyard"
    );
  });

  it("uses ordinal endings", () => {
    expect(viewFromNeoSentence(50, 19_220_000, 1 / 22)).toContain("1/22nd");
    expect(viewFromNeoSentence(50, 19_220_000, 1 / 23)).toContain("1/23rd");
    expect(viewFromNeoSentence(50, 19_220_000, 1 / 21)).toContain("1/21st");
    expect(viewFromNeoSentence(50, 19_220_000, 1 / 11)).toContain("1/11th");
  });

  it("stays a non-empty sentence when the ratio is not usable", () => {
    for (const ratio of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      const sentence = viewFromNeoSentence(100, 38_440_000, ratio);
      expectCalmAmericanText(sentence);
      expect(sentence).toContain("38 million km away (100 lunar distances)");
    }
  });
});

describe("earthApparentSizeLine", () => {
  it("words degrees and a ratio to the full Moon", () => {
    expect(earthApparentSizeLine(0.019, 1 / 27.2)).toBe(
      "From here Earth looks 0.019 degrees across, about 1/27th as wide as the full Moon"
    );
  });

  it("gives two significant figures for degrees", () => {
    expect(earthApparentSizeLine(1.9, 3.67)).toBe(
      "From here Earth looks 1.9 degrees across, about 3.7 times as wide as the full Moon"
    );
  });

  it("is calm, non-empty and finite for odd input", () => {
    expectCalmAmericanText(earthApparentSizeLine(0, 0));
    expectCalmAmericanText(earthApparentSizeLine(Number.NaN, Number.NaN));
  });
});
