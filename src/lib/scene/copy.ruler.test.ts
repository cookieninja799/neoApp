import { describe, expect, it } from "vitest";
import * as ruler from "@/lib/scene/copy.ruler";
import {
  PAUSE_LABEL,
  PLAY_LABEL,
  RATE_GROUP_LABEL,
  RULER_REGION_LABEL,
  arrivalLine,
  clockLine,
  nextArrivalLine,
  rateLabel,
  ringLabel,
} from "@/lib/scene/copy.ruler";

// A standalone alarm word breaks the calm-tone rule; "potentially hazardous"
// is NASA's own term and is the one allowed use.
const ALARM_WORDS = /\b(danger|dangerous|most dangerous|threat|threats|hazardous)\b/i;
const BRITISH =
  /\b(kilometres?|metres?|centre|centred|colour|neighbour\w*|grey|analyse)\b/i;

function everyString(): string[] {
  const strings: string[] = [];
  for (const value of Object.values(ruler)) {
    if (typeof value === "string") strings.push(value);
  }
  strings.push(
    rateLabel(1),
    rateLabel(20),
    rateLabel(1500),
    clockLine(1, 0),
    clockLine(1, 128.2),
    clockLine(20, 3600),
    clockLine(1e300, 1e300),
    arrivalLine(0),
    arrivalLine(128),
    nextArrivalLine("(2016 NV)", "13.7 s"),
    ringLabel(1, 1.28),
    ringLabel(10, 12.8),
    ringLabel(100, 128.2),
  );
  return strings;
}

describe("copy.ruler", () => {
  it("every string is non-empty", () => {
    for (const text of everyString()) {
      expect(text.trim().length).toBeGreaterThan(0);
    }
  });

  it("uses no alarm words and American spelling", () => {
    for (const text of everyString()) {
      expect(text.replace(/potentially hazardous/gi, "")).not.toMatch(ALARM_WORDS);
      expect(text).not.toMatch(BRITISH);
    }
  });

  it("the rate label names the multiple, including 1x", () => {
    expect(rateLabel(1)).toBe("1x light speed");
    expect(rateLabel(20)).toBe("20x light speed");
    expect(rateLabel(1500)).toBe("1,500x light speed");
  });

  it("the clock names the multiple at every rate and the light time traveled", () => {
    for (const multiple of [1, 20, 200, 1500, 0.5]) {
      expect(clockLine(multiple, 128.2)).toContain(rateLabel(multiple));
    }
    expect(clockLine(1, 128.2)).toContain("1x light speed");
    expect(clockLine(1, 128.2)).toContain("2 min 8 s");
  });

  it("a rate that is not real time never says real time", () => {
    expect(clockLine(20, 60)).not.toMatch(/real[- ]time/i);
  });

  it("the arrival line is the light time and the ring label says lunar distance", () => {
    expect(arrivalLine(128)).toBe("light takes 2 min 8 s to reach it");
    expect(ringLabel(1, 1.28)).toContain("1 lunar distance");
    expect(ringLabel(1, 1.28)).not.toContain("1 lunar distances");
    expect(ringLabel(10, 12.8)).toContain("10 lunar distances");
    expect(ringLabel(100, 128.2)).toContain("2 min 8 s");
  });

  it("the next-arrival line names the NEO and the time left", () => {
    expect(nextArrivalLine("(2016 NV)", "13.7 s")).toBe("Next to be reached: (2016 NV), in 13.7 s");
  });

  it("has the NASA tag and the worked-from note", () => {
    expect(ruler.NASA_TAG).toBe("NASA");
    expect(ruler.WORKED_FROM_NOTE).toBe("worked from NASA's Miss distance");
  });

  it("the controls have labels", () => {
    for (const text of [PLAY_LABEL, PAUSE_LABEL, RATE_GROUP_LABEL, RULER_REGION_LABEL]) {
      expect(text.length).toBeGreaterThan(0);
    }
  });
});
