import { describe, expect, it } from "vitest";
import * as trailsCopy from "@/lib/scene/copy.trails";
import { TRAILS_LEGEND } from "@/lib/scene/copy.trails";

const ALARM_WORDS = /\b(danger|dangerous|threat|threats|hazardous|impact)\b/i;
const BRITISH_SPELLING =
  /\b(kilometres?|metres?|centre|centred|colour|neighbour\w*|grey|analyse)\b/i;

describe("copy.trails", () => {
  it("has a non-empty trails legend line", () => {
    expect(TRAILS_LEGEND.trim().length).toBeGreaterThan(0);
  });

  it("says the trail is drawn and its length is stretched", () => {
    expect(TRAILS_LEGEND).toMatch(/\bdrawn\b/i);
    expect(TRAILS_LEGEND).toMatch(/\bstretched\b/i);
  });

  it("does not claim a trail shows a path", () => {
    expect(TRAILS_LEGEND).not.toMatch(/\b(path|orbit|predict\w*|heading|toward)\b/i);
  });

  it("exports only calm, American-spelled strings", () => {
    const constants = Object.values(trailsCopy).filter(
      (value) => typeof value === "string",
    );
    expect(constants.length).toBeGreaterThanOrEqual(1);
    for (const value of constants) {
      expect(value).not.toMatch(ALARM_WORDS);
      expect(value).not.toMatch(BRITISH_SPELLING);
    }
  });
});
