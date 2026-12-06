import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import AccessibleNeoList from "@/components/AccessibleNeoList";
import NeoPanel from "@/components/NeoPanel";
import { formatNeoLines } from "@/lib/neo/format";
import type { Neo, NeoDay } from "@/lib/neo/types";
import { TERMS, type TermId } from "@/lib/terms";

function decodeHtmlEntities(html: string): string {
  return html
    .replaceAll("&#x27;", "'")
    .replaceAll("&apos;", "'")
    .replaceAll("&quot;", '"')
    .replaceAll("&amp;", "&");
}

function makeNeo(overrides: Partial<Neo> = {}): Neo {
  return {
    id: "3576960",
    name: "(2011 QE38)",
    nasaJplUrl: "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=3576960",
    isPotentiallyHazardous: false,
    estimatedDiameterMeters: { min: 96.506, max: 215.794 },
    relativeSpeedKmPerSec: 15.361,
    missDistanceKm: 40_363_524,
    missDistanceLunar: 104.957,
    closeApproachDate: "2026-12-06",
    closeApproachEpochMs: Date.UTC(2026, 11, 6, 20, 29),
    ...overrides,
  };
}

describe("NeoPanel", () => {
  it("renders the exact same formatted lines as AccessibleNeoList for the same NEO", () => {
    const neo = makeNeo();
    const day: NeoDay = {
      date: "2026-12-06",
      source: "live",
      droppedCount: 0,
      neos: [neo],
    };

    const expected = formatNeoLines(neo);
    const listHtml = decodeHtmlEntities(
      renderToStaticMarkup(<AccessibleNeoList day={day} />)
    );
    const panelHtml = decodeHtmlEntities(
      renderToStaticMarkup(<NeoPanel neo={neo} onClose={() => {}} />)
    );

    const sharedStrings = [
      expected.name,
      expected.missDistance.label,
      expected.missDistance.value,
      expected.missDistance.secondaryValue!,
      expected.estimatedDiameter.label,
      expected.estimatedDiameter.value,
      expected.speed.label,
      expected.speed.value,
      expected.closeApproach.label,
      expected.closeApproach.value,
      expected.classification.statusLabel,
      expected.jplLink!.href,
      expected.jplLink!.label,
    ];

    for (const text of sharedStrings) {
      expect(listHtml).toContain(text);
      expect(panelHtml).toContain(text);
    }

    expect(panelHtml).toContain("NASA");
    expect(panelHtml).not.toContain("drawn");
  });

  it("shows the Potentially hazardous explanation and NASA CNEOS link in place for a hazardous NEO", () => {
    const hazardous = makeNeo({
      id: "99942",
      name: "99942 Apophis",
      isPotentiallyHazardous: true,
    });

    const html = decodeHtmlEntities(
      renderToStaticMarkup(<NeoPanel neo={hazardous} onClose={() => {}} />)
    );

    expect(html).toContain(TERMS.potentiallyHazardous.label);
    expect(html).toContain(TERMS.potentiallyHazardous.explanation);
    expect(html).toContain(TERMS.potentiallyHazardous.url);
    expect(html).toContain(TERMS.potentiallyHazardous.linkLabel);
  });

  it("renders inline expandable term notes with ticket 08 wording and one NASA link per term", () => {
    const neo = makeNeo();
    const termIds: readonly TermId[] = [
      "neo",
      "missDistance",
      "lunarDistance",
      "closeApproach",
      "potentiallyHazardous",
    ];

    for (const termId of termIds) {
      const html = decodeHtmlEntities(
        renderToStaticMarkup(
          <NeoPanel
            neo={neo}
            onClose={() => {}}
            initialExpandedTermId={termId}
          />
        )
      );

      const term = TERMS[termId];
      expect(html).toContain(`aria-expanded="true"`);
      expect(html).toContain(term.explanation);
      expect(html).toContain(term.url);
      expect(html).toContain(term.linkLabel);
    }
  });

  it("uses a calm tone with no red styling, pulsing, warning symbols, or alarmist wording", () => {
    const hazardous = makeNeo({
      id: "99942",
      name: "99942 Apophis",
      isPotentiallyHazardous: true,
    });

    const html = decodeHtmlEntities(
      renderToStaticMarkup(<NeoPanel neo={hazardous} onClose={() => {}} />)
    );

    // Strip ticket 08's approved "not a danger on the day shown" phrase before checking for alarmist words.
    const withoutApprovedExplanation = html.replace(
      TERMS.potentiallyHazardous.explanation,
      ""
    );

    expect(html).not.toMatch(/\b(bg|text|border|ring)-red-/i);
    expect(html).not.toMatch(/\b(bg|text|border|ring)-rose-/i);
    expect(html).not.toMatch(/\banimate-(pulse|ping|bounce)\b/i);
    expect(html).not.toMatch(/[⚠🚨❗]/);
    expect(withoutApprovedExplanation).not.toMatch(/\b(danger|dangerous|threat)\b/i);
  });
});
