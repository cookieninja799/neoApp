import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NeoViewCard } from "@/components/Scene/NeoViewHud";
import { WORKED_FROM_NOTE } from "@/lib/scene/copy";
import { WHAT_IS_DRAWN_LABEL, viewingScaleNote } from "@/lib/scene/copy.view";
import { registerNeos } from "@/lib/scene/neoViewControl";
import { mapNeosToSpace } from "@/lib/scene/space";
import { FAR_DAY } from "@/lib/scene/space.fixtures";
import { createCameraTrack, NEO_VIEW_CARD_BUDGET_PX } from "@/lib/scene/track";
import { toTrackInput } from "@/lib/scene/trackAdapter";

// The card tags a number NASA's only when the day is known; register it before anything renders.
registerNeos(FAR_DAY);

const track = createCameraTrack(toTrackInput(mapNeosToSpace(FAR_DAY), 390 / 844));
const stop = track.neoStops[0];

function render(initialOpen: boolean): string {
  return renderToStaticMarkup(
    <NeoViewCard track={track} stop={stop} initialOpen={initialOpen} />,
  ).replaceAll("&#x27;", "'");
}

const count = (html: string, text: string) => html.split(`>${text}<`).length - 1;

describe("the NEO view card, closed (ticket 18)", () => {
  const html = render(false);

  it("shows the name, Miss distance and speed with their NASA tags", () => {
    expect(html).toContain("Miss distance:");
    expect(html).toContain("Speed:");
    // The caption, the Miss distance and the speed each carry one.
    expect(count(html, "NASA")).toBe(3);
  });

  it("shows every drawn tag: the view's shape and spin, and the rock's size", () => {
    expect(html).toContain("View, shape and spin:");
    expect(count(html, "drawn")).toBe(2);
    expect(html).toContain('data-testid="neo-view-scale"');
  });

  it("has one toggle, a button, saying what opens, closed", () => {
    const toggle = html.match(/<button[^>]*data-testid="neo-view-toggle"[^>]*>[^<]*/);
    expect(toggle).not.toBeNull();
    expect(toggle![0]).toContain('aria-expanded="false"');
    expect(toggle![0]).toContain('type="button"');
    expect(toggle![0]).toContain(WHAT_IS_DRAWN_LABEL);
  });

  it("does not show the Earth sentence or the long prose, and leaves the step buttons", () => {
    expect(html).not.toContain("neo-view-earth-direction");
    expect(html).not.toContain("neo-view-drawn-note");
    expect(html).not.toContain(viewingScaleNote(stop.viewingScale));
    expect(html).not.toContain(WORKED_FROM_NOTE);
    expect(html).toContain('data-testid="neo-view-prev"');
    expect(html).toContain('data-testid="neo-view-next"');
    expect(html).toContain('data-testid="neo-view-back"');
  });

  it("sizes the card from the written budget at each viewport", () => {
    expect(html).toContain(`--neo-card-h-phone:${NEO_VIEW_CARD_BUDGET_PX.phone.cardHeight}px`);
    expect(html).toContain(`--neo-card-h-desktop:${NEO_VIEW_CARD_BUDGET_PX.desktop.cardHeight}px`);
    expect(html).toContain("h-[var(--neo-card-h-phone)]");
    expect(html).toContain("sm:h-[var(--neo-card-h-desktop)]");
  });
});

describe("the NEO view card, open", () => {
  const html = render(true);

  it("sets aria-expanded true and shows the Earth sentence, the prose and the working note", () => {
    expect(html).toMatch(/<button[^>]*data-testid="neo-view-toggle"[^>]*aria-expanded="true"/);
    expect(html).toContain("neo-view-earth-direction");
    expect(html).toContain(viewingScaleNote(stop.viewingScale));
    expect(html).toContain(WORKED_FROM_NOTE);
  });

  it("puts the opened text at the card's top, where it shows without scrolling (fix round 2)", () => {
    const fold = html.indexOf('data-testid="neo-view-fold"');
    expect(fold).toBeGreaterThan(-1);
    expect(fold).toBeLessThan(html.indexOf('data-testid="neo-view-caption"'));
    expect(fold).toBeLessThan(html.indexOf('data-testid="neo-view-buttons"'));
  });

  it("keeps the toggle and the step buttons in view while the open text scrolls (fix round 1)", () => {
    const row = html.match(/<div[^>]*data-testid="neo-view-buttons"[^>]*>/);
    expect(row).not.toBeNull();
    expect(row![0]).toContain("sticky");
    // Down over the card's bottom padding, so no text shows below the buttons.
    expect(row![0]).toContain("-bottom-1.5");
    expect(row![0]).toContain("sm:-bottom-2");
  });

  it("keeps the same drawn tags in the same place", () => {
    expect(count(html, "drawn")).toBeGreaterThanOrEqual(2);
    expect(html).toContain('data-testid="neo-view-scale"');
  });
});
