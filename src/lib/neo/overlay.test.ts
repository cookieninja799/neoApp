import { afterEach, describe, expect, it, vi } from "vitest";
import {
  formatSceneOverlay,
  MOON_ORBIT_LABEL,
  SCENE_LEGEND_DRAWN,
} from "@/lib/neo/overlay";
import type { Neo, NeoDay } from "@/lib/neo/types";

function makeNeo(overrides: Partial<Neo> = {}): Neo {
  return {
    id: "3542519",
    name: "(2010 PK9)",
    nasaJplUrl: "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=3542519",
    isPotentiallyHazardous: false,
    estimatedDiameterMeters: { min: 23, max: 52 },
    relativeSpeedKmPerSec: 14.25,
    missDistanceKm: 4_743_496,
    missDistanceLunar: 12.34,
    closeApproachDate: "2026-12-06",
    closeApproachEpochMs: Date.UTC(2026, 11, 6, 14, 32),
    ...overrides,
  };
}

describe("formatSceneOverlay", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("formats a live day with its date, NEO count, and no stored-day notice or empty sentence", () => {
    const day: NeoDay = {
      date: "2026-12-06",
      source: "live",
      droppedCount: 0,
      neos: [makeNeo({ id: "1" }), makeNeo({ id: "2" }), makeNeo({ id: "3" })],
    };

    const overlay = formatSceneOverlay(day);

    expect(overlay.title).toBe("Today's NEOs");
    expect(overlay.dateLabel).toBe("2026-12-06 UTC");
    expect(overlay.countLabel).toBe("3 NEOs");
    expect(overlay.isStoredDay).toBe(false);
    expect(overlay.sourceNotice).toBeNull();
    expect(overlay.emptyDaySentence).toBeNull();
  });

  it("uses singular NEO for a single-object day", () => {
    const day: NeoDay = {
      date: "2026-12-06",
      source: "live",
      droppedCount: 0,
      neos: [makeNeo()],
    };

    expect(formatSceneOverlay(day).countLabel).toBe("1 NEO");
  });

  it("shows the stored day's date and last-good notice, never today's clock date, for a last-good day", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-06T16:30:00Z"));

    const day: NeoDay = {
      date: "2026-12-04",
      source: "last-good",
      droppedCount: 0,
      neos: [makeNeo({ closeApproachDate: "2026-12-04" })],
    };

    const overlay = formatSceneOverlay(day);

    expect(overlay.dateLabel).toBe("2026-12-04 UTC");
    expect(overlay.dateLabel).not.toContain("2026-12-06");
    expect(overlay.isStoredDay).toBe(true);
    expect(overlay.sourceNotice).toBe(
      "Showing 2026-12-04: NASA's feed is not available right now."
    );
    expect(overlay.sourceNotice).not.toContain("2026-12-06");
    expect(overlay.emptyDaySentence).toBeNull();
  });

  it("shows the stored day's date and notice, never today's clock date, for a snapshot day", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-10T12:00:00Z"));

    const day: NeoDay = {
      date: "2026-12-06",
      source: "snapshot",
      droppedCount: 0,
      neos: [makeNeo()],
    };

    const overlay = formatSceneOverlay(day);

    expect(overlay.dateLabel).toBe("2026-12-06 UTC");
    expect(overlay.dateLabel).not.toContain("2026-12-10");
    expect(overlay.isStoredDay).toBe(true);
    expect(overlay.sourceNotice).toBe(
      "Showing 2026-12-06: NASA's feed is not available right now."
    );
    expect(overlay.sourceNotice).not.toContain("2026-12-10");
    expect(overlay.emptyDaySentence).toBeNull();
  });

  it("returns the plain empty-day sentence for a live day with zero NEOs", () => {
    const day: NeoDay = {
      date: "2026-12-06",
      source: "live",
      droppedCount: 0,
      neos: [],
    };

    const overlay = formatSceneOverlay(day);

    expect(overlay.dateLabel).toBe("2026-12-06 UTC");
    expect(overlay.countLabel).toBe("0 NEOs");
    expect(overlay.isStoredDay).toBe(false);
    expect(overlay.sourceNotice).toBeNull();
    expect(overlay.emptyDaySentence).toBe(
      "No NEOs have a Close approach on 2026-12-06."
    );
  });

  it("uses the stored day's date in both sourceNotice and emptyDaySentence when a stored day has zero NEOs", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-06T16:30:00Z"));

    const day: NeoDay = {
      date: "2026-12-03",
      source: "last-good",
      droppedCount: 0,
      neos: [],
    };

    const overlay = formatSceneOverlay(day);

    expect(overlay.dateLabel).toBe("2026-12-03 UTC");
    expect(overlay.sourceNotice).toBe(
      "Showing 2026-12-03: NASA's feed is not available right now."
    );
    expect(overlay.emptyDaySentence).toBe(
      "No NEOs have a Close approach on 2026-12-03."
    );
  });

  it("exports the spec's plain legend strings", () => {
    expect(SCENE_LEGEND_DRAWN).toBe(
      "Sizes and speeds are relative; distances compressed; shapes and directions invented"
    );
    expect(MOON_ORBIT_LABEL).toBe("Moon's orbit, to scale of nothing else");
  });
});
