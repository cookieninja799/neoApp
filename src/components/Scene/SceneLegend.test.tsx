import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import SceneLegend from "@/components/Scene/SceneLegend";
import { MOON_ORBIT_LABEL } from "@/lib/neo/overlay";
import { COMPRESSED_LEGEND, TRUE_LEGEND } from "@/lib/scene/copy";
import { TRAILS_LEGEND } from "@/lib/scene/copy.trails";
import { TERMS } from "@/lib/terms";

function render(): string {
  return renderToStaticMarkup(<SceneLegend />).replaceAll("&#x27;", "'");
}

describe("SceneLegend", () => {
  it("stays reachable by its test id and its label", () => {
    const html = render();
    expect(html).toContain('data-testid="scene-legend"');
    expect(html).toContain('aria-label="Scene legend"');
  });

  it("says distances are in true proportion and tags the line drawn", () => {
    const html = render();
    expect(html).toContain(TRUE_LEGEND);
    const afterLine = html.slice(html.indexOf(TRUE_LEGEND) + TRUE_LEGEND.length);
    expect(afterLine.slice(0, 400)).toContain(">drawn<");
  });

  it("says distances are compressed, tagged drawn, and not true proportion, when the picture is compressed", () => {
    const html = renderToStaticMarkup(<SceneLegend layout={1} />).replaceAll(
      "&#x27;",
      "'",
    );
    expect(html).toContain(COMPRESSED_LEGEND);
    expect(html).not.toContain(TRUE_LEGEND);
    const afterLine = html.slice(
      html.indexOf(COMPRESSED_LEGEND) + COMPRESSED_LEGEND.length,
    );
    expect(afterLine.slice(0, 400)).toContain(">drawn<");
    // The trails line from ticket 09 stays in both modes.
    expect(html).toContain(TRAILS_LEGEND);
  });

  it("labels a half-way picture compressed too", () => {
    const html = renderToStaticMarkup(<SceneLegend layout={0.4} />);
    expect(html).toContain(COMPRESSED_LEGEND);
  });

  it("keeps the Moon's orbit and Potentially hazardous entries", () => {
    const html = render();
    expect(html).toContain(MOON_ORBIT_LABEL);
    expect(html).toContain(TERMS.potentiallyHazardous.label);
  });

  it("has a trails line that says the length is stretched, tagged drawn", () => {
    const html = render();
    expect(html).toContain(TRAILS_LEGEND);
    const afterLine = html.slice(
      html.indexOf(TRAILS_LEGEND) + TRAILS_LEGEND.length,
    );
    expect(afterLine.slice(0, 400)).toContain(">drawn<");
  });

  it("uses no alarm words", () => {
    const html = render().toLowerCase();
    for (const word of ["danger", "threat"]) {
      expect(html).not.toContain(word);
    }
  });
});

describe("SceneLegend's phone fold (ticket 16)", () => {
  const keyButton = (html: string) =>
    html.match(/<button[^>]*data-testid="legend-key"[^>]*>/)?.[0] ?? null;
  const renderPhone = (initialKeyOpen = false) =>
    renderToStaticMarkup(
      <SceneLegend phone initialKeyOpen={initialKeyOpen} />,
    ).replaceAll("&#x27;", "'");

  it("on a phone, shows the first line and a Key button, folded", () => {
    const html = renderPhone();
    expect(html).toContain(TRUE_LEGEND);
    const key = keyButton(html);
    expect(key).not.toBeNull();
    expect(key).toContain('type="button"');
    expect(key).toContain('aria-expanded="false"');
    expect(html).toContain(">Key<");
    expect(html).not.toContain(TRAILS_LEGEND);
    expect(html).not.toContain(MOON_ORBIT_LABEL);
    expect(html).not.toContain(TERMS.potentiallyHazardous.label);
  });

  it("on a phone, the Key open shows the other lines and sets aria-expanded true", () => {
    const html = renderPhone(true);
    expect(keyButton(html)).toContain('aria-expanded="true"');
    expect(html).toContain(TRUE_LEGEND);
    expect(html).toContain(TRAILS_LEGEND);
    expect(html).toContain(MOON_ORBIT_LABEL);
    expect(html).toContain(TERMS.potentiallyHazardous.label);
  });

  it("on desktop shows every line and no Key button", () => {
    const html = renderToStaticMarkup(<SceneLegend phone={false} />).replaceAll(
      "&#x27;",
      "'",
    );
    expect(keyButton(html)).toBeNull();
    expect(html).not.toContain(">Key<");
    for (const line of [
      TRUE_LEGEND,
      TRAILS_LEGEND,
      MOON_ORBIT_LABEL,
      TERMS.potentiallyHazardous.label,
    ]) {
      expect(html).toContain(line);
    }
  });
});
