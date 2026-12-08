import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { NeoDay } from "@/lib/neo/types";
import { FAR_DAY } from "@/lib/scene/space.fixtures";
import { createTourController, type TourController } from "@/lib/scene/tourController";
import { planTour } from "@/lib/scene/tourPlan";
import type { TourControlsProps } from "@/components/Scene/TourControls";
import { TourHud } from "@/components/Scene/TourHud";

// The real TourControls draws the buttons with these props as their `onClick`s (its own test in
// TourHud.test.tsx presses them). Here it records the props TourHud passes, so pressing them
// runs TourHud's own handlers: a TourHud whose Next or Skip does nothing fails here.
const rendered: TourControlsProps[] = [];
vi.mock("@/components/Scene/TourControls", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/components/Scene/TourControls")>();
  return {
    TourControls: (props: TourControlsProps) => {
      rendered.push(props);
      return actual.TourControls(props);
    },
  };
});

const DAY: NeoDay = { date: "2026-12-06", source: "live", droppedCount: 0, neos: [...FAR_DAY] };

function makeController(phone = false): TourController {
  return createTourController(
    planTour({
      neos: FAR_DAY,
      phone,
      reducedMotion: false,
      viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 },
    }),
    () => 1000,
  );
}

/** Render TourHud and return the props it gave its controls on that render. */
function renderControls(controller: TourController, phone = false): TourControlsProps {
  rendered.length = 0;
  renderToStaticMarkup(
    <TourHud day={DAY} controller={controller} overlayOpen={false} forcePhone={phone} />,
  );
  expect(rendered.length).toBeGreaterThan(0);
  return rendered[rendered.length - 1];
}

// Focus moves in a frame after the button removes itself: a window and a document that run the
// frame at once and record what was focused.
let focused: string[] = [];
beforeEach(() => {
  focused = [];
  vi.stubGlobal("window", { requestAnimationFrame: (cb: FrameRequestCallback) => cb(0) });
  vi.stubGlobal("document", {
    querySelector: (selector: string) => ({ focus: () => focused.push(selector) }),
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("TourHud's own Next, Skip and Start the tour again", () => {
  it("Next steps one beat", () => {
    const controller = makeController();
    renderControls(controller).onNext();
    expect(controller.getState().beat?.id).toBe("pullback");
    expect(controller.getState().phase).toBe("playing");
    renderControls(controller).onNext();
    expect(controller.getState().beat?.id).toBe("light");
  });

  it("Skip ends the tour and moves focus to Start the tour again", () => {
    const controller = makeController();
    const controls = renderControls(controller);
    expect(controls.showTourControls).toBe(true);
    controls.onSkip();
    expect(controller.getState().phase).toBe("ended");
    expect(focused).toEqual(['[data-testid="tour-restart"]']);

    // Guided-tour 03: "Start the tour again" is now in the dim line (`DimLine`, same test id),
    // not a separate button of the tour's; `DimLine.test.tsx` presses it.
    const ended = renderControls(controller);
    expect(ended.showTourControls).toBe(false);
    expect(ended.showRestartButton).toBe(false);
  });

  it("Start the tour again returns to beat 1, waiting, and moves focus to Skip", () => {
    const controller = makeController();
    controller.skip();
    renderControls(controller).onRestart();
    expect(controller.getState().beat?.id).toBe("intro");
    expect(controller.getState().phase).toBe("waiting");
    expect(focused).toEqual(['[data-testid="tour-skip"]']);
  });

  it("on a phone, Skip from beat 1 (no reduced motion) ends the tour with the layout still to settle", () => {
    const controller = makeController(true);
    const controls = renderControls(controller, true);
    expect(controls.nextCue).toBe("Swipe up or tap Next");
    controls.onSkip();
    expect(controller.getState().phase).toBe("ended");
    expect(controller.getState().layoutSettling).toBe(true);
  });
});
