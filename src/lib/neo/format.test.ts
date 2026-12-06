import { describe, expect, it } from "vitest";
import {
  formatDaySourceNotice,
  formatNeoDayList,
  formatNeoLines,
  formatNeoPanel,
  type FormattableNeo,
} from "@/lib/neo/format";
import type { Neo, NeoDay } from "@/lib/neo/types";
import { TERMS } from "@/lib/terms";

function makeNeo(overrides: Partial<FormattableNeo> = {}): FormattableNeo {
  return {
    id: "3542519",
    name: "(2010 PK9)",
    nasaJplUrl: "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=3542519",
    isPotentiallyHazardous: false,
    estimatedDiameterMeters: {
      min: 23.4,
      max: 52.3,
    },
    relativeSpeedKmPerSec: 14.256,
    missDistanceKm: 4_743_496.4,
    missDistanceLunar: 12.34,
    closeApproachDate: "2026-12-06",
    closeApproachEpochMs: Date.UTC(2026, 11, 6, 14, 32),
    ...overrides,
  };
}

describe("formatNeoLines", () => {
  it("formats Miss distance leading with lunar distances and kilometers below, tagged NASA", () => {
    const formatted = formatNeoLines(makeNeo());

    expect(formatted.missDistance.label).toBe(TERMS.missDistance.label);
    expect(formatted.missDistance.value).toBe("12.34 lunar distances");
    expect(formatted.missDistance.secondaryValue).toBe("4,743,496 kilometers");
    expect(formatted.missDistance.tag).toBe("NASA");
  });

  it("uses singular lunar distance for 1.00 LD", () => {
    const formatted = formatNeoLines(
      makeNeo({
        missDistanceLunar: 1,
        missDistanceKm: 384_400,
      })
    );

    expect(formatted.missDistance.value).toBe("1.00 lunar distance");
    expect(formatted.missDistance.secondaryValue).toBe("384,400 kilometers");
  });

  it("handles a missing lunar figure without NaN while still showing kilometers", () => {
    const withNull = formatNeoLines(makeNeo({ missDistanceLunar: null }));
    expect(withNull.missDistance.value).toBe("Lunar distance not reported");
    expect(withNull.missDistance.value).not.toContain("NaN");
    expect(withNull.missDistance.secondaryValue).toBe("4,743,496 kilometers");
    expect(withNull.missDistance.tag).toBe("NASA");

    const withNaN = formatNeoLines(makeNeo({ missDistanceLunar: Number.NaN }));
    expect(withNaN.missDistance.value).toBe("Lunar distance not reported");
    expect(withNaN.missDistance.value).not.toContain("NaN");
  });

  it("formats estimated diameter as an estimated range in American spelling, tagged NASA", () => {
    const formatted = formatNeoLines(
      makeNeo({
        estimatedDiameterMeters: { min: 23.4, max: 52.3 },
      })
    );

    expect(formatted.estimatedDiameter.label).toBe("Estimated diameter");
    expect(formatted.estimatedDiameter.value).toBe("23–52 meters (estimated)");
    expect(formatted.estimatedDiameter.tag).toBe("NASA");
  });

  it("formats small diameters with one decimal place", () => {
    const formatted = formatNeoLines(
      makeNeo({
        estimatedDiameterMeters: { min: 2.34, max: 5.26 },
      })
    );

    expect(formatted.estimatedDiameter.value).toBe(
      "2.3–5.3 meters (estimated)"
    );
  });

  it("formats relative speed in km/s, tagged NASA", () => {
    const formatted = formatNeoLines(
      makeNeo({ relativeSpeedKmPerSec: 14.256 })
    );

    expect(formatted.speed.label).toBe("Relative speed");
    expect(formatted.speed.value).toBe("14.26 km/s");
    expect(formatted.speed.tag).toBe("NASA");
  });

  it("formats Close approach with UTC time when present and handles null time cleanly", () => {
    const withTime = formatNeoLines(
      makeNeo({
        closeApproachDate: "2026-12-06",
        closeApproachEpochMs: Date.UTC(2026, 11, 6, 8, 5),
      })
    );

    expect(withTime.closeApproach.label).toBe(TERMS.closeApproach.label);
    expect(withTime.closeApproach.value).toBe("2026-12-06 at 08:05 UTC");
    expect(withTime.closeApproach.tag).toBe("NASA");

    const withoutTime = formatNeoLines(
      makeNeo({
        closeApproachDate: "2026-12-06",
        closeApproachEpochMs: null,
      })
    );

    expect(withoutTime.closeApproach.value).toBe(
      "2026-12-06 (exact time not reported)"
    );
    expect(withoutTime.closeApproach.tag).toBe("NASA");
  });

  it("states Potentially hazardous with ticket 08's in-place explanation and NASA tag", () => {
    const hazardous = formatNeoLines(
      makeNeo({ isPotentiallyHazardous: true })
    );

    expect(hazardous.classification.isPotentiallyHazardous).toBe(true);
    expect(hazardous.classification.statusLabel).toBe(
      TERMS.potentiallyHazardous.label
    );
    expect(hazardous.classification.explanation).toBe(
      TERMS.potentiallyHazardous.explanation
    );
    expect(hazardous.classification.linkUrl).toBe(
      TERMS.potentiallyHazardous.url
    );
    expect(hazardous.classification.linkLabel).toBe(
      TERMS.potentiallyHazardous.linkLabel
    );
    expect(hazardous.classification.tag).toBe("NASA");
  });

  it("uses three decimal places for very small positive lunar distances", () => {
    const formatted = formatNeoLines(
      makeNeo({
        missDistanceLunar: 0.005,
        missDistanceKm: 1_922,
      })
    );

    expect(formatted.missDistance.value).toBe("0.005 lunar distances");
    expect(formatted.missDistance.secondaryValue).toBe("1,922 kilometers");
  });

  it("handles invalid kilometers, diameter, and speed without NaN", () => {
    const formatted = formatNeoLines(
      makeNeo({
        missDistanceKm: Number.NaN,
        estimatedDiameterMeters: { min: Number.NaN, max: 20 },
        relativeSpeedKmPerSec: -5,
      })
    );

    expect(formatted.missDistance.secondaryValue).toBe(
      "Kilometers not reported"
    );
    expect(formatted.estimatedDiameter.value).toBe("Diameter not reported");
    expect(formatted.speed.value).toBe("Speed not reported");
  });

  it("uses calm NASA classification wording for a non-potentially-hazardous NEO", () => {
    const nonHazardous = formatNeoLines(
      makeNeo({ isPotentiallyHazardous: false })
    );

    expect(nonHazardous.classification.isPotentiallyHazardous).toBe(false);
    expect(nonHazardous.classification.statusLabel).toBe(
      "Not classified by NASA as Potentially hazardous"
    );
    expect(nonHazardous.classification.explanation).toBeNull();
    expect(nonHazardous.classification.tag).toBe("NASA");
  });

  it("produces a safe NASA JPL link when nasaJplUrl is valid", () => {
    const formatted = formatNeoLines(makeNeo());
    expect(formatted.jplLink).toEqual({
      href: "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=3542519",
      label: "View (2010 PK9) on NASA JPL",
      target: "_blank",
      rel: "noopener noreferrer",
    });
  });
});

describe("formatNeoDayList", () => {
  it("orders NEOs from closest to farthest Miss distance with deterministic id tie-breaking", () => {
    const far = makeNeo({ id: "b", name: "Far", missDistanceLunar: 20, missDistanceKm: 7_688_000 }) as Neo;
    const closeB = makeNeo({ id: "2", name: "Close B", missDistanceLunar: 2, missDistanceKm: 768_800 }) as Neo;
    const closeA = makeNeo({ id: "1", name: "Close A", missDistanceLunar: 2, missDistanceKm: 768_800 }) as Neo;

    const list = formatNeoDayList([far, closeB, closeA]);

    expect(list.map((item) => item.id)).toEqual(["1", "2", "b"]);
  });

  it("places NEOs with missing lunar figures after valid ones and sorts them by kilometers then id", () => {
    const valid = makeNeo({ id: "v", missDistanceLunar: 10, missDistanceKm: 3_844_000 });
    const missingFar = makeNeo({ id: "mf", missDistanceLunar: null, missDistanceKm: 9_000_000 });
    const missingNearB = makeNeo({ id: "m2", missDistanceLunar: Number.NaN, missDistanceKm: 2_000_000 });
    const missingNearA = makeNeo({ id: "m1", missDistanceLunar: undefined, missDistanceKm: 2_000_000 });

    const list = formatNeoDayList([missingFar, missingNearB, valid, missingNearA]);

    expect(list.map((item) => item.id)).toEqual(["v", "m1", "m2", "mf"]);
  });
});

describe("formatDaySourceNotice", () => {
  it("returns null for a live day and the calm stored-day label for last-good and snapshot days", () => {
    const liveDay: NeoDay = {
      date: "2026-12-06",
      neos: [],
      droppedCount: 0,
      source: "live",
    };
    const lastGoodDay: NeoDay = {
      date: "2026-12-05",
      neos: [],
      droppedCount: 0,
      source: "last-good",
    };
    const snapshotDay: NeoDay = {
      date: "2026-12-06",
      neos: [],
      droppedCount: 0,
      source: "snapshot",
    };

    expect(formatDaySourceNotice(liveDay)).toBeNull();
    expect(formatDaySourceNotice(lastGoodDay)).toBe(
      "Showing 2026-12-05: NASA's feed is not available right now."
    );
    expect(formatDaySourceNotice(snapshotDay)).toBe(
      "Showing 2026-12-06: NASA's feed is not available right now."
    );
  });
});

describe("formatNeoPanel", () => {
  it("produces panel lines strictly equal to the list lines for the same NEO", () => {
    const standardNeo = makeNeo({ id: "101", isPotentiallyHazardous: false });
    const hazardousNeo = makeNeo({
      id: "202",
      name: "99942 Apophis",
      isPotentiallyHazardous: true,
      missDistanceLunar: 0.098,
      missDistanceKm: 37_671,
    });

    const listLines = formatNeoDayList([standardNeo, hazardousNeo]);
    const listById = new Map(listLines.map((item) => [item.id, item]));

    expect(formatNeoPanel(standardNeo).lines).toEqual(listById.get("101"));
    expect(formatNeoPanel(hazardousNeo).lines).toEqual(listById.get("202"));
  });

  it("includes ticket 08 term definitions and a calm drawn Scene note", () => {
    const panel = formatNeoPanel(makeNeo());

    expect(panel.terms.neo).toBe(TERMS.neo);
    expect(panel.terms.missDistance).toBe(TERMS.missDistance);
    expect(panel.terms.lunarDistance).toBe(TERMS.lunarDistance);
    expect(panel.terms.closeApproach).toBe(TERMS.closeApproach);
    expect(panel.terms.potentiallyHazardous).toBe(TERMS.potentiallyHazardous);

    expect(panel.sceneNote.tag).toBe("drawn");
    expect(panel.sceneNote.text.trim().length).toBeGreaterThan(0);
  });
});
