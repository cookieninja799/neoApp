import { describe, expect, it } from "vitest";
import * as lightCopy from "@/lib/scene/copy.tourLight";
import {
  ARRIVAL_REACHED_LINE,
  PASSENGER_JET_KM_PER_HOUR,
  arrivalCountdownLine,
  arrivalStillLine,
  jetCaption,
  jetTimePhrase,
  tourClockLine,
} from "@/lib/scene/copy.tourLight";
import { ringLabel } from "@/lib/scene/copy.ruler";
import { hasTourBannedWord } from "@/lib/scene/copy.tour";

const BRITISH_SPELLING =
  /\b(kilometres?|metres?|centre|centred|colour|neighbour\w*|metre|grey|analyse|travelled)\b/i;
const ALARM_WORDS = /\b(danger|dangerous|threat|threats|hazardous)\b/i;

function expectCalmAmerican(text: string): void {
  expect(text.trim().length).toBeGreaterThan(0);
  expect(hasTourBannedWord(text)).toBe(false);
  expect(text).not.toMatch(BRITISH_SPELLING);
  expect(text).not.toMatch(ALARM_WORDS);
}

describe("copy.tourLight", () => {
  it("the arrival label counts down, then turns to a quiet 'reached'", () => {
    expect(arrivalCountdownLine(13.7)).toBe("light reaches it in 13.7 s");
    expect(arrivalCountdownLine(0.04)).toBe("light reaches it in 0 s");
    expect(arrivalCountdownLine(128.2)).toBe("light reaches it in 2 min 8 s");
    expect(ARRIVAL_REACHED_LINE).toBe("light has reached it");
  });

  it("under reduced motion it gives the light time still", () => {
    expect(arrivalStillLine(13.7)).toBe("light takes 13.7 s to reach it");
    expect(arrivalStillLine(128.2)).toBe("light takes 2 min 8 s to reach it");
  });

  it("the clock names the light time and the multiple at every rate", () => {
    expect(tourClockLine(1.28, 1)).toBe("Light time: 1.3 s · 1x light speed");
    expect(tourClockLine(0, 1)).toBe("Light time: 0 s · 1x light speed");
    expect(tourClockLine(158.7, 30)).toBe("Light time: 2 min 39 s · 30x light speed");
    for (const multiple of [1, 20, 30, 200, 1500]) {
      expect(tourClockLine(5, multiple)).toContain(`${multiple.toLocaleString("en-US")}x light speed`);
    }
    expect(tourClockLine(60, 20)).not.toMatch(/real[- ]time/i);
  });

  it("the ring labels are 06's words and numbers, the Moon's ring naming the Moon", () => {
    const seconds = (lunar: number) => lunar * 1.2822;
    expect(ringLabel(1, seconds(1))).toBe("1 lunar distance · Moon · 1.28 s of light travel");
    expect(ringLabel(10, seconds(10))).toBe("10 lunar distances · 13 s of light travel");
    expect(ringLabel(100, seconds(100))).toBe("100 lunar distances · 2 min 8 s of light travel");
  });

  it("the jet line: a passenger jet at 900 km/h (prototype B's check: 5,478,003 km is about 254 days)", () => {
    expect(PASSENGER_JET_KM_PER_HOUR).toBe(900);
    expect(jetTimePhrase(5_478_003)).toBe("about 254 days");
    expect(jetCaption("(2016 NV)", 18.27, 5_478_003)).toBe(
      "Light takes 18 s to reach (2016 NV). A passenger jet would take about 254 days.",
    );
  });

  it("words short, long and odd jet times", () => {
    expect(jetTimePhrase(30_000)).toBe("about 33 hours");
    expect(jetTimePhrase(115_320)).toBe("about 5 days");
    expect(jetTimePhrase(40_204_396)).toBe("about 5.1 years");
    expect(jetTimePhrase(400_000_000)).toBe("about 51 years");
    expect(jetTimePhrase(500)).toBe("less than an hour");
    expect(jetTimePhrase(Number.NaN)).toBe("less than an hour");
  });

  it("every string is calm, American-spelled and free of the tour's banned words", () => {
    const outputs = [
      arrivalCountdownLine(13.7),
      arrivalStillLine(13.7),
      tourClockLine(1.28, 1),
      jetCaption("(2016 NV)", 18.27, 5_478_003),
      jetCaption("(fixture far 1)", 134.1, 40_204_396),
      ...(Object.values(lightCopy) as unknown[]).filter(
        (value): value is string => typeof value === "string",
      ),
    ];
    for (const text of outputs) expectCalmAmerican(text);
  });
});
