import { describe, expect, it } from "vitest";
import { EARTH_UNDER_PIXEL_LABEL } from "@/lib/scene/copy";
import * as labels from "@/lib/scene/copy.labels";
import {
  CLOSEST_TAG,
  EARTH_LABEL,
  HAZARDOUS_NOTE,
  moonLabel,
  nearbyLine,
  neoLabelAccessibleName,
  neoLabelDistance,
} from "@/lib/scene/copy.labels";

// A standalone alarm word breaks the calm-tone rule; "potentially hazardous"
// is NASA's own term and is the one allowed use.
const ALARM_WORDS = /\b(danger|dangerous|most dangerous|threat|threats|hazardous)\b/i;
const BRITISH =
  /\b(kilometres?|metres?|centre|centred|colour|neighbour\w*|grey|analyse)\b/i;

function everyString(): string[] {
  const strings: string[] = [];
  for (const value of Object.values(labels)) {
    if (typeof value === "string") strings.push(value);
  }
  strings.push(
    moonLabel(false),
    moonLabel(true),
    nearbyLine(1),
    nearbyLine(12),
    neoLabelDistance(0.34, false),
    neoLabelDistance(1, false),
    neoLabelDistance(1.8, true),
    neoLabelDistance(Number.NaN, false),
    neoLabelAccessibleName({
      name: "(2024 AB)",
      lunarDistances: 1.8,
      closest: true,
      hazardous: true,
      nearby: 3,
    }),
    neoLabelAccessibleName({
      name: "433 Eros",
      lunarDistances: 120.4,
      closest: false,
      hazardous: false,
      nearby: 0,
    }),
    EARTH_UNDER_PIXEL_LABEL,
  );
  return strings;
}

describe("copy.labels", () => {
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

  it("names Earth without 'pip', near or far", () => {
    expect(EARTH_LABEL).toBe("Earth");
    expect(EARTH_UNDER_PIXEL_LABEL).not.toMatch(/\bpip\b/i);
    expect(EARTH_LABEL).not.toMatch(/\bpip\b/i);
  });

  it("names the Moon at one lunar distance, spelled out unless short", () => {
    expect(moonLabel(false)).toBe("Moon · 1 lunar distance");
    expect(moonLabel(true)).toBe("Moon · 1 LD");
  });

  it("spells out lunar distances, with the singular at exactly one", () => {
    expect(neoLabelDistance(1.8, false)).toBe("1.8 lunar distances");
    expect(neoLabelDistance(1, false)).toBe("1 lunar distance");
    expect(neoLabelDistance(0.342, false)).toBe("0.34 lunar distances");
    expect(neoLabelDistance(1.8, true)).toBe("1.8 LD");
    expect(neoLabelDistance(123.4, false)).toBe("123 lunar distances");
  });

  it("the accessible name holds the name, the distance spelled out, Closest and the explanation", () => {
    const text = neoLabelAccessibleName({
      name: "(2024 AB)",
      lunarDistances: 1.8,
      closest: true,
      hazardous: true,
      nearby: 2,
    });
    expect(text).toContain("(2024 AB)");
    expect(text).toContain("1.8 lunar distances");
    expect(text).toContain(CLOSEST_TAG);
    expect(text).toContain("Potentially hazardous (NASA's classification)");
    expect(text).toContain("2");
    expect(text).not.toMatch(/\bLD\b/);
    const plain = neoLabelAccessibleName({
      name: "433 Eros",
      lunarDistances: 120.4,
      closest: false,
      hazardous: false,
      nearby: 0,
    });
    expect(plain).not.toContain(CLOSEST_TAG);
    expect(plain).not.toMatch(/hazardous/i);
    expect(plain).not.toMatch(/nearby/i);
  });

  it("explains Potentially hazardous as NASA's classification", () => {
    expect(HAZARDOUS_NOTE).toBe("Potentially hazardous (NASA's classification)");
  });

  it("counts the hidden labels nearby", () => {
    expect(nearbyLine(1)).toBe("+1 nearby");
    expect(nearbyLine(4)).toBe("+4 nearby");
  });
});
