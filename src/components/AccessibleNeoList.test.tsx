import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import AccessibleNeoList from "@/components/AccessibleNeoList";
import type { Neo, NeoDay } from "@/lib/neo/types";
import { TERMS } from "@/lib/terms";

function decodeHtmlEntities(html: string): string {
  return html
    .replaceAll("&#x27;", "'")
    .replaceAll("&apos;", "'")
    .replaceAll("&quot;", '"')
    .replaceAll("&amp;", "&");
}

function makeNeo(overrides: Partial<Neo> = {}): Neo {
  return {
    id: "2000433",
    name: "433 Eros",
    nasaJplUrl: "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=2000433",
    isPotentiallyHazardous: false,
    estimatedDiameterMeters: { min: 120, max: 268 },
    relativeSpeedKmPerSec: 18.42,
    missDistanceKm: 4_743_496,
    missDistanceLunar: 12.34,
    closeApproachDate: "2026-12-05",
    closeApproachEpochMs: Date.UTC(2026, 11, 5, 9, 15),
    ...overrides,
  };
}

describe("AccessibleNeoList rendered output", () => {
  it("renders the Potentially hazardous explanation, NASA link, capital-P summary count, and stored-day notice for a non-live day", () => {
    const day: NeoDay = {
      date: "2026-12-05",
      source: "last-good",
      droppedCount: 0,
      neos: [
        makeNeo({
          id: "99942",
          name: "99942 Apophis",
          isPotentiallyHazardous: true,
        }),
      ],
    };

    const html = decodeHtmlEntities(
      renderToStaticMarkup(<AccessibleNeoList day={day} />)
    );

    expect(html).toContain(
      "Showing 2026-12-05: NASA's feed is not available right now."
    );
    expect(html).toContain("1 Potentially hazardous");
    expect(html).toContain(TERMS.potentiallyHazardous.explanation);
    expect(html).toContain(TERMS.potentiallyHazardous.url);
    expect(html).toContain(TERMS.potentiallyHazardous.linkLabel);
  });

  it("leads the closest Miss distance summary with kilometers alone when the closest NEO has no lunar figure", () => {
    const day: NeoDay = {
      date: "2026-12-06",
      source: "live",
      droppedCount: 0,
      neos: [
        makeNeo({
          id: "missing-lunar",
          name: "(2026 XX1)",
          missDistanceLunar: Number.NaN,
          missDistanceKm: 4_743_496,
        }),
      ],
    };

    const html = decodeHtmlEntities(
      renderToStaticMarkup(<AccessibleNeoList day={day} />)
    );

    expect(html).toContain("Closest Miss distance: 4,743,496 kilometers");
    expect(html).not.toContain(
      "Lunar distance not reported (4,743,496 kilometers)"
    );
  });

  it("omits duplicate stored-day notice and empty-day sentence when the parent overlay already shows them", () => {
    const emptyStoredDay: NeoDay = {
      date: "2026-12-05",
      source: "last-good",
      droppedCount: 0,
      neos: [],
    };

    const html = decodeHtmlEntities(
      renderToStaticMarkup(
        <AccessibleNeoList
          day={emptyStoredDay}
          showSourceNotice={false}
          showEmptySentence={false}
        />
      )
    );

    expect(html).not.toContain(
      "Showing 2026-12-05: NASA's feed is not available right now."
    );
    expect(html).not.toContain("No NEOs have a Close approach on 2026-12-05.");
    expect(html).toContain("Today's NEOs list (2026-12-05 UTC · 0 NEOs)");
  });

  it("renders an Open panel trigger per NEO when onSelectNeo is provided", () => {
    const day: NeoDay = {
      date: "2026-12-06",
      source: "live",
      droppedCount: 0,
      neos: [makeNeo({ id: "2000433", name: "433 Eros" })],
    };

    const html = decodeHtmlEntities(
      renderToStaticMarkup(
        <AccessibleNeoList day={day} onSelectNeo={() => {}} />
      )
    );

    expect(html).toContain("Open panel");
    expect(html).toContain('aria-label="Open panel for 433 Eros"');
    expect(html).not.toContain("aria-pressed");
  });
});
