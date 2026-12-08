import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { NeoDay } from "@/lib/neo/types";
import { COMPRESSED_LEGEND } from "@/lib/scene/copy";
import { registerNeos } from "@/lib/scene/neoViewControl";
import { mapNeosToSpace } from "@/lib/scene/space";
import { FAR_DAY } from "@/lib/scene/space.fixtures";
import { createCameraTrack } from "@/lib/scene/track";
import { toTrackInput } from "@/lib/scene/trackAdapter";
import { createTourController, type TourController } from "@/lib/scene/tourController";
import { planTour } from "@/lib/scene/tourPlan";
import { NeoViewCard } from "@/components/Scene/NeoViewHud";
import {
  TourHud,
  canScrollInDirection,
  classifyTouchSwipe,
  decideTourWheel,
} from "@/components/Scene/TourHud";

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
  it("renders beat 1 with heading, description, real <ol> list (not buttons), sizes, Closest tag, exact glossary hazardous note, NASA link, and live region", () => {
    const controller = makeController();
    const html = renderToStaticMarkup(
      <TourHud day={DAY} controller={controller} overlayOpen={false} />,
    );

    expect(html).toContain("What are NEOs?");
    expect(html).toContain("near-Earth object");

    const listMatch = html.match(/<ol[^>]*>([\s\S]*?)<\/ol>/);
    expect(listMatch).not.toBeNull();
    const listBody = listMatch![1];
    expect((listBody.match(/<li\b/g) ?? []).length).toBe(FAR_DAY.length);
    expect(listBody).not.toContain("<button");
    expect(listBody).toContain("(fixture far 1)");
    expect(listBody).toContain("Closest");
    expect(listBody).toContain("120–270 meters (estimated)");
    expect(listBody).toContain("NASA");

    // Exact glossary wording for Potentially hazardous (B7).
    expect(html).toContain("It is not a danger on the day shown.");
    expect(html).toContain("More about NEOs");
    expect(html).toMatch(/https:\/\/[^"]*nasa\.gov/);

    expect(html).toContain('data-testid="tour-live-region"');
    expect(html).toContain('aria-live="polite"');
    // Beat 1 is true proportion, so no compressed label.
    expect(html).not.toContain('data-testid="tour-compressed-label"');
  });

  it("places Skip and Next buttons first in DOM/tab order before the NASA link; renders compressed label whenever distances are compressed", () => {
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

    // Step to beat 2 (desktop far day is true proportion -> no compressed label).
    controller.stepForward("other");
    const beat2Html = renderToStaticMarkup(
      <TourHud day={DAY} controller={controller} overlayOpen={false} />,
    );
    expect(beat2Html).not.toContain("What are NEOs?");
    expect(beat2Html).not.toContain('data-testid="tour-compressed-label"');

    // Step to beat 3 (desktop far day is compressed -> visible compressed label on screen, B3).
    controller.stepForward("other");
    const beat3Html = renderToStaticMarkup(
      <TourHud day={DAY} controller={controller} overlayOpen={false} />,
    );
    expect(beat3Html).toContain('data-testid="tour-compressed-label"');
    expect(beat3Html).toContain(COMPRESSED_LEGEND);

    // Skip ends tour and shows Start the tour again.
    controller.skip();
    const endedHtml = renderToStaticMarkup(
      <TourHud day={DAY} controller={controller} overlayOpen={false} />,
    );
    expect(endedHtml).not.toContain('data-testid="tour-skip"');
    expect(endedHtml).not.toContain('data-testid="tour-compressed-label"');
    expect(endedHtml).toContain('data-testid="tour-restart"');
    expect(endedHtml).toContain("Start the tour again");
  });

  it("caps beat 1's list at 10 names on a phone, shows 'and N more', and labels compressed view on phone beat 2", () => {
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

    // Phone beat 2 is compressed -> visible compressed label on screen.
    controller.stepForward("other");
    const phoneBeat2 = renderToStaticMarkup(
      <TourHud
        day={{ ...DAY, neos: twelve }}
        controller={controller}
        overlayOpen={false}
        forcePhone
      />,
    );
    expect(phoneBeat2).toContain('data-testid="tour-compressed-label"');
    expect(phoneBeat2).toContain(COMPRESSED_LEGEND);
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

describe("Beat 4 tour-mode NeoViewCard (B6)", () => {
  it("keeps caption, rock name, Closest tag, Miss distance, and drawn lines while hiding only the 4 controls", () => {
    registerNeos(FAR_DAY);
    const track = createCameraTrack(toTrackInput(mapNeosToSpace(FAR_DAY), 1.6));
    const html = renderToStaticMarkup(
      <NeoViewCard track={track} stop={track.neoStops[0]} tourMode />,
    );
    expect(html).toContain('data-testid="neo-view-caption"');
    expect(html).toContain('data-testid="neo-view-pill"');
    expect(html).toContain("(fixture far 1)");
    expect(html).toContain("Closest");
    expect(html).toContain('data-testid="neo-view-scale"');
    expect(html).toContain("drawn");
    expect(html).not.toContain('data-testid="neo-view-toggle"');
    expect(html).not.toContain('data-testid="neo-view-prev"');
    expect(html).not.toContain('data-testid="neo-view-next"');
    expect(html).not.toContain('data-testid="neo-view-back"');
  });
});

describe("Tour wheel & swipe helpers (B5, B9)", () => {
  it("absorbs wheel behind an open panel while held, and allows scrolling inside the overlay (B9)", () => {
    expect(
      decideTourWheel({
        phase: "held",
        ctrlKey: false,
        deltaY: 120,
        overOverlay: false,
        beat1CanScroll: false,
        trailingScroll: false,
      }),
    ).toEqual({ action: "absorb" });

    expect(
      decideTourWheel({
        phase: "held",
        ctrlKey: false,
        deltaY: 120,
        overOverlay: true,
        beat1CanScroll: false,
        trailingScroll: false,
      }),
    ).toEqual({ action: "pass" });
  });

  it("lets wheel scroll an overflowing beat 1 block and steps once at the end (B5)", () => {
    expect(canScrollInDirection({ scrollTop: 0, scrollHeight: 500, clientHeight: 200 }, 80)).toBe(true);
    expect(canScrollInDirection({ scrollTop: 300, scrollHeight: 500, clientHeight: 200 }, 80)).toBe(false);
    expect(canScrollInDirection({ scrollTop: 300, scrollHeight: 500, clientHeight: 200 }, -80)).toBe(true);

    expect(
      decideTourWheel({
        phase: "waiting",
        ctrlKey: false,
        deltaY: 80,
        overOverlay: false,
        beat1CanScroll: true,
        trailingScroll: false,
      }),
    ).toEqual({ action: "pass" });

    expect(
      decideTourWheel({
        phase: "waiting",
        ctrlKey: false,
        deltaY: 80,
        overOverlay: false,
        beat1CanScroll: false,
        trailingScroll: false,
      }),
    ).toEqual({ action: "step-forward" });
  });

  it("absorbs pinch and trailing scroll events after a scroll-ended tour", () => {
    expect(
      decideTourWheel({
        phase: "playing",
        ctrlKey: true,
        deltaY: 10,
        overOverlay: false,
        beat1CanScroll: false,
        trailingScroll: false,
      }),
    ).toEqual({ action: "absorb" });

    expect(
      decideTourWheel({
        phase: "ended",
        ctrlKey: false,
        deltaY: 120,
        overOverlay: false,
        beat1CanScroll: false,
        trailingScroll: true,
      }),
    ).toEqual({ action: "absorb" });

    expect(
      decideTourWheel({
        phase: "ended",
        ctrlKey: false,
        deltaY: 120,
        overOverlay: false,
        beat1CanScroll: false,
        trailingScroll: false,
      }),
    ).toEqual({ action: "pass" });
  });

  it("classifies vertical touch swipes vs horizontal camera drags", () => {
    expect(classifyTouchSwipe(0, -10)).toBe("none");
    expect(classifyTouchSwipe(4, -40)).toBe("forward");
    expect(classifyTouchSwipe(4, 40)).toBe("back");
    expect(classifyTouchSwipe(50, 10)).toBe("drag");
  });
});
