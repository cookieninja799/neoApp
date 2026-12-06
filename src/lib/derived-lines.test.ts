import { describe, expect, it } from "vitest";
import {
  formatDerivedLines,
  formatFarDayLead,
  FAR_DAY_LUNAR_DISTANCES,
} from "@/lib/derived-lines";
import { WORKED_FROM_NOTE } from "@/lib/scene/copy";
import type { Neo } from "@/lib/neo/types";

function makeNeo(overrides: Partial<Neo> = {}): Neo {
  return {
    id: "3576960",
    name: "(2011 QE38)",
    nasaJplUrl: "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=3576960",
    isPotentiallyHazardous: false,
    estimatedDiameterMeters: { min: 96.5, max: 215.8 },
    relativeSpeedKmPerSec: 15.361,
    missDistanceKm: 40_363_524,
    missDistanceLunar: 104.957,
    closeApproachDate: "2026-12-06",
    closeApproachEpochMs: Date.UTC(2026, 11, 6, 20, 29),
    ...overrides,
  };
}

const ALARM_WORDS = /\b(danger|dangerous|threat|most dangerous)\b|hazardous/i;

describe("formatDerivedLines", () => {
  it("gives the exact light time and apparent-size lines for a known Miss distance", () => {
    const lines = formatDerivedLines(40_363_524);
    expect(lines.lightTravelTime.value).toBe(
      "light takes 2 min 15 s to reach it"
    );
    expect(lines.earthApparentSize.value).toBe(
      "From here Earth looks 0.018 degrees across, about 1/29th as wide as the full Moon"
    );
  });

  it("gives about 1.28 s and 1.9 degrees at 1 lunar distance", () => {
    const lines = formatDerivedLines(384_400);
    expect(lines.lightTravelTime.value).toBe("light takes 1.28 s to reach it");
    expect(lines.earthApparentSize.value).toBe(
      "From here Earth looks 1.9 degrees across, about 3.7 times as wide as the full Moon"
    );
  });

  it("stays finite and readable for zero and very large inputs", () => {
    for (const km of [0, Number.NaN, -5, 1e30, Number.POSITIVE_INFINITY]) {
      const lines = formatDerivedLines(km);
      for (const line of [lines.lightTravelTime, lines.earthApparentSize]) {
        expect(line.value).not.toMatch(/NaN|Infinity|undefined/);
        expect(line.value.length).toBeGreaterThan(0);
      }
    }
  });

  it("tags both lines NASA with the worked-from note", () => {
    const lines = formatDerivedLines(40_363_524);
    for (const line of [lines.lightTravelTime, lines.earthApparentSize]) {
      expect(line.tag).toBe("NASA");
      expect(line.note).toBe(WORKED_FROM_NOTE);
    }
    expect(lines.lightTravelTime.label).toBe("Light travel time");
    expect(lines.earthApparentSize.label).toBe("Earth's apparent size");
  });

  it("never uses an alarm word", () => {
    for (const km of [0, 384_400, 40_363_524, 1e12]) {
      const lines = formatDerivedLines(km);
      for (const line of [lines.lightTravelTime, lines.earthApparentSize]) {
        expect(`${line.label} ${line.value} ${line.note}`).not.toMatch(
          ALARM_WORDS
        );
      }
    }
  });
});

describe("formatFarDayLead", () => {
  it("is null when any NEO is within 100 lunar distances, or there are none", () => {
    expect(FAR_DAY_LUNAR_DISTANCES).toBe(100);
    expect(formatFarDayLead([])).toBeNull();
    expect(
      formatFarDayLead([
        makeNeo(),
        makeNeo({
          id: "near",
          missDistanceLunar: 12.3,
          missDistanceKm: 4_700_000,
        }),
      ])
    ).toBeNull();
  });

  it("states the nearest NEO in kilometers, lunar distances and light time when all are beyond 100", () => {
    const lead = formatFarDayLead([
      makeNeo({
        id: "far",
        name: "(2020 FAR)",
        missDistanceLunar: 300,
        missDistanceKm: 115_320_000,
      }),
      makeNeo(),
    ]);
    expect(lead).toBe(
      "Every NEO today is more than 100 lunar distances away. The nearest, (2011 QE38), is 104.96 lunar distances (40,363,524 kilometers) from Earth; light takes 2 min 15 s to reach it."
    );
    expect(lead).not.toMatch(ALARM_WORDS);
  });

  it("falls back on kilometers when the lunar figure is missing", () => {
    const lead = formatFarDayLead([makeNeo({ missDistanceLunar: Number.NaN })]);
    expect(lead).toContain("105.00 lunar distances (40,363,524 kilometers)");
  });
});
