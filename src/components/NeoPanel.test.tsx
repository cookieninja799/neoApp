import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import AccessibleNeoList from "@/components/AccessibleNeoList";
import NeoPanel, { panelKeyAction, sheetDialogProps } from "@/components/NeoPanel";
import { formatDerivedLines } from "@/lib/derived-lines";
import { formatNeoLines } from "@/lib/neo/format";
import { WORKED_FROM_NOTE } from "@/lib/scene/copy";
import { VIEW_FROM_HERE_LABEL } from "@/lib/scene/copy.view";
import type { Neo, NeoDay } from "@/lib/neo/types";
import { TERMS, type TermId } from "@/lib/terms";
import { FAR_DAY } from "@/lib/scene/space.fixtures";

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
    nasaJplUrl:
      "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=3576960",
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
  it("names its NEO on the panel and on its backdrop (a tap that closes it keeps that NEO's pill)", () => {
    const neo = FAR_DAY[1];
    const html = renderToStaticMarkup(<NeoPanel neo={neo} onClose={() => {}} />);
    const tag = (id: string) => html.match(new RegExp(`<[^>]*data-testid="${id}"[^>]*>`))?.[0] ?? "";
    expect(tag("neo-panel")).toContain(`data-neo-id="${neo.id}"`);
    expect(tag("neo-panel-backdrop")).toContain(`data-neo-id="${neo.id}"`);
  });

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

  it("leads the details with the Potentially hazardous explanation for a hazardous NEO, so a phone sheet shows it first (scene-rebuild 12)", () => {
    const hazardous = makeNeo({ id: "99942", name: "99942 Apophis", isPotentiallyHazardous: true });
    const html = renderToStaticMarkup(<NeoPanel neo={hazardous} onClose={() => {}} />);
    const explanation = html.indexOf('data-testid="potentially-hazardous-explanation"');
    const missDistance = html.indexOf("About Miss distance");
    expect(explanation).toBeGreaterThan(-1);
    expect(missDistance).toBeGreaterThan(-1);
    expect(explanation).toBeLessThan(missDistance);
  });

  it("keeps the classification after the close approach for a NEO that is not hazardous", () => {
    const html = renderToStaticMarkup(<NeoPanel neo={makeNeo()} onClose={() => {}} />);
    expect(html.indexOf("About Close approach")).toBeLessThan(html.indexOf("About Potentially hazardous"));
  });

  it("leaves the top of the Scene in view on a phone: a sheet at most 55% of the screen, over a light backdrop (scene-rebuild 12)", () => {
    const html = renderToStaticMarkup(<NeoPanel neo={makeNeo()} onClose={() => {}} />);
    const tag = (id: string) => html.match(new RegExp(`<[^>]*data-testid="${id}"[^>]*>`))?.[0] ?? "";
    expect(tag("neo-panel")).toContain("max-h-[55dvh]");
    expect(tag("neo-panel")).not.toContain("max-h-[78dvh]");
    expect(tag("neo-panel-backdrop")).not.toContain("bg-slate-950/45");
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

  it("shows the same two derived lines as the list for the same NEO", () => {
    const neo = makeNeo();
    const day: NeoDay = {
      date: "2026-12-06",
      source: "live",
      droppedCount: 0,
      neos: [neo],
    };
    const lines = formatDerivedLines(neo.missDistanceKm);
    const listHtml = decodeHtmlEntities(
      renderToStaticMarkup(<AccessibleNeoList day={day} />)
    );
    const panelHtml = decodeHtmlEntities(
      renderToStaticMarkup(<NeoPanel neo={neo} onClose={() => {}} />)
    );
    for (const line of [lines.lightTravelTime, lines.earthApparentSize]) {
      for (const html of [listHtml, panelHtml]) {
        expect(html).toContain(line.label);
        expect(html).toContain(line.value);
      }
    }
    expect(panelHtml.split(WORKED_FROM_NOTE).length - 1).toBe(2);
  });

  it("explains light travel time in place with the general link first and the expert link small after it", () => {
    const html = decodeHtmlEntities(
      renderToStaticMarkup(
        <NeoPanel
          neo={makeNeo()}
          onClose={() => {}}
          initialExpandedTermId="lightTravelTime"
        />
      )
    );
    const term = TERMS.lightTravelTime;
    expect(html).toContain(term.explanation);
    const first = html.indexOf(`href="${term.url}"`);
    const second = html.indexOf(`href="${term.secondaryUrl}"`);
    expect(first).toBeGreaterThan(-1);
    expect(second).toBeGreaterThan(first);
    expect(html).toContain(term.linkLabel);
    expect(html).toContain(term.secondaryLinkLabel);
  });

  it("offers one \"View from here\" button for every NEO, hazardous or not, and no \"Ride along\"", () => {
    for (const isPotentiallyHazardous of [false, true]) {
      const html = decodeHtmlEntities(
        renderToStaticMarkup(
          <NeoPanel
            neo={makeNeo({ isPotentiallyHazardous })}
            onClose={() => {}}
          />
        )
      );
      expect(html.split('data-testid="neo-view-from-here"').length - 1).toBe(1);
      expect(html).toContain(VIEW_FROM_HERE_LABEL);
      expect(html).not.toMatch(/ride along/i);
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
    expect(withoutApprovedExplanation).not.toMatch(
      /\b(danger|dangerous|threat)\b/i
    );
  });
});

describe("the panel's keys and dialog role: a modal sheet on a phone, a side panel above sm", () => {
  // Three focusables in the panel: 0, 1, 2.
  it("Escape closes it in both layouts", () => {
    expect(panelKeyAction("Escape", false, true, 3, 1)).toEqual({ type: "close" });
    expect(panelKeyAction("Escape", false, false, 3, 1)).toEqual({ type: "close" });
  });

  it("as a sheet, Tab and Shift+Tab wrap inside the panel", () => {
    expect(panelKeyAction("Tab", false, true, 3, 2)).toEqual({ type: "focus", index: 0 });
    expect(panelKeyAction("Tab", true, true, 3, 0)).toEqual({ type: "focus", index: 2 });
    // Between the ends the browser moves focus itself.
    expect(panelKeyAction("Tab", false, true, 3, 1)).toBeNull();
  });

  it("as a side panel, Tab leaves the panel (the Scene beside it stays reachable)", () => {
    expect(panelKeyAction("Tab", false, false, 3, 2)).toBeNull();
    expect(panelKeyAction("Tab", true, false, 3, 0)).toBeNull();
  });

  it("other keys do nothing", () => {
    expect(panelKeyAction("a", false, true, 3, 2)).toBeNull();
  });

  it("is aria-modal as a sheet and not as a side panel", () => {
    expect(sheetDialogProps(true)).toEqual({ "aria-modal": true });
    expect(sheetDialogProps(false)).toEqual({ "aria-modal": false });
  });

  it("renders as the side panel on the server (desktop first), with the dialog props", () => {
    const html = renderToStaticMarkup(<NeoPanel neo={makeNeo()} onClose={() => {}} />);
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="false"');
  });
});
