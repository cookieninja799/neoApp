import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { NeoDay } from "@/lib/neo/types";
import { FAR_DAY } from "@/lib/scene/space.fixtures";
import { createTourController, type TourController } from "@/lib/scene/tourController";
import { planTour } from "@/lib/scene/tourPlan";
import { TourHud, createTourButtonHandlers } from "@/components/Scene/TourHud";

const DAY: NeoDay = {
  date: "2026-12-06",
  source: "live",
  droppedCount: 0,
  neos: [...FAR_DAY],
};

function makeController(neos = FAR_DAY, phone = false): TourController {
  return createTourController(
    planTour({
      neos,
      phone,
      reducedMotion: false,
      viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 },
    }),
    () => 1000,
  );
}

describe("TourHud", () => {
  it("renders beat 1 with heading, description, real <ol> list of NEOs nearest first (not buttons), sizes, Closest tag, hazardous note, NASA link, and polite live region", () => {
    const controller = makeController();
    const html = renderToStaticMarkup(
      <TourHud day={DAY} controller={controller} overlayOpen={false} />,
    );

    expect(html).toContain("What are NEOs?");
    expect(html).toContain("near-Earth object");

    // Real ordered list with 4 items and no buttons inside the list.
    const listMatch = html.match(/<ol[^>]*>([\s\S]*?)<\/ol>/);
    expect(listMatch).not.toBeNull();
    const listBody = listMatch![1];
    expect((listBody.match(/<li\b/g) ?? []).length).toBe(FAR_DAY.length);
    expect(listBody).not.toContain("<button");
    expect(listBody).toContain("(fixture far 1)");
    expect(listBody).toContain("Closest");
    expect(listBody).toContain("120–270 meters (estimated)");
    expect(listBody).toContain("NASA");

    // Potentially hazardous classification note appears once.
    expect(html).toContain("Potentially hazardous is NASA&#x27;s classification");
    expect(html).toContain("More about NEOs");
    expect(html).toMatch(/https:\/\/[^"]*nasa\.gov/);

    // Polite live region contains beat 1 text.
    expect(html).toContain('data-testid="tour-live-region"');
    expect(html).toContain('aria-live="polite"');
  });

  it("places Skip and Next buttons first in DOM/tab order before the NASA link; Next steps and Skip ends", () => {
    const controller = makeController();
    const html = renderToStaticMarkup(
      <TourHud day={DAY} controller={controller} overlayOpen={false} />,
    );

    const skipIdx = html.indexOf('data-testid="tour-skip"');
    const nextIdx = html.indexOf('data-testid="tour-next"');
    const linkIdx = html.indexOf("More about NEOs");
    expect(skipIdx).toBeGreaterThan(-1);
    expect(nextIdx).toBeGreaterThan(skipIdx);
    expect(linkIdx).toBeGreaterThan(nextIdx);
    expect(html).toContain("Scroll or press Next");

    const handlers = createTourButtonHandlers(controller);
    handlers.onNext();
    expect(controller.getState().beat?.id).toBe("pullback");
    const beat2Html = renderToStaticMarkup(
      <TourHud day={DAY} controller={controller} overlayOpen={false} />,
    );
    expect(beat2Html).not.toContain("What are NEOs?");
    expect(beat2Html).toContain('data-testid="tour-skip"');

    handlers.onSkip();
    expect(controller.getState().phase).toBe("ended");
    const endedHtml = renderToStaticMarkup(
      <TourHud day={DAY} controller={controller} overlayOpen={false} />,
    );
    expect(endedHtml).not.toContain('data-testid="tour-skip"');
    expect(endedHtml).toContain('data-testid="tour-restart"');
    expect(endedHtml).toContain("Start the tour again");
  });

  it("caps beat 1's list at 10 names on a phone and shows 'and N more' with phone Next cue", () => {
    const twelve = Array.from({ length: 12 }, (_, i) => ({
      ...FAR_DAY[0],
      id: `neo-${i + 1}`,
      name: `(2026 T${i + 1})`,
      missDistanceLunar: 10 + i,
    }));
    const controller = makeController(twelve, true);
    const html = renderToStaticMarkup(
      <TourHud
        day={{ ...DAY, neos: twelve }}
        controller={controller}
        overlayOpen={false}
        forcePhone
      />,
    );

    const listMatch = html.match(/<ol[^>]*>([\s\S]*?)<\/ol>/);
    expect(listMatch).not.toBeNull();
    expect((listMatch![1].match(/<li\b/g) ?? []).length).toBe(10);
    expect(html).toContain("and 2 more");
    expect(html).toContain("Swipe up or tap Next");
  });

  it("shows empty-day wording in place of the list on a zero-NEO day", () => {
    const controller = makeController([]);
    const html = renderToStaticMarkup(
      <TourHud
        day={{ ...DAY, neos: [] }}
        controller={controller}
        overlayOpen={false}
      />,
    );

    expect(html).not.toContain("<ol");
    expect(html).toContain("No NEOs have a Close approach on 2026-12-06.");
  });
});
