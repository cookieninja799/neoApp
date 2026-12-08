import React, { isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { NeoDay } from "@/lib/neo/types";
import { COMPRESSED_LEGEND } from "@/lib/scene/copy";
import { LUNAR_DISTANCE_GLOSS } from "@/lib/scene/copy.tour";
import { NEO_VIEW_MOVE_SEC } from "@/lib/scene/neoView";
import { createNeoViewControl, registerNeos } from "@/lib/scene/neoViewControl";
import { createSceneStore } from "@/lib/scene/sceneState";
import { mapNeosToSpace } from "@/lib/scene/space";
import { FAR_DAY } from "@/lib/scene/space.fixtures";
import { createCameraTrack, getTodayStop } from "@/lib/scene/track";
import { toTrackInput } from "@/lib/scene/trackAdapter";
import { createTrackController } from "@/lib/scene/trackController";
import { createTourController, type TourController } from "@/lib/scene/tourController";
import { planTour } from "@/lib/scene/tourPlan";
import { NeoViewCard } from "@/components/Scene/NeoViewHud";
import ScenePage from "@/components/Scene/SceneLoader";
import {
  TourControls,
  TourHud,
  applyTourTransition,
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

/** Recursively find a React element with a matching `data-testid` prop. */
function findByTestId(
  node: ReactNode,
  testId: string,
): ReactElement<Record<string, unknown>> | null {
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findByTestId(child, testId);
      if (found) return found;
    }
    return null;
  }
  if (!isValidElement(node)) return null;
  const props = node.props as Record<string, unknown>;
  if (props["data-testid"] === testId) {
    return node as ReactElement<Record<string, unknown>>;
  }
  return findByTestId(props.children as ReactNode, testId);
}

describe("TourHud", () => {
  it("renders beat 1 with heading, description, lunar-distance gloss, real <ol> list, sizes, Closest tag, glossary hazardous note, NASA link, and live region", () => {
    const controller = makeController();
    const html = renderToStaticMarkup(
      <TourHud day={DAY} controller={controller} overlayOpen={false} />,
    );

    expect(html).toContain("What are NEOs?");
    expect(html).toContain("near-Earth object");
    expect(html).toContain(LUNAR_DISTANCE_GLOSS);

    const listMatch = html.match(/<ol[^>]*>([\s\S]*?)<\/ol>/);
    expect(listMatch).not.toBeNull();
    const listBody = listMatch![1];
    expect((listBody.match(/<li\b/g) ?? []).length).toBe(FAR_DAY.length);
    expect(listBody).not.toContain("<button");
    expect(listBody).toContain("(fixture far 1)");
    expect(listBody).toContain("Closest");
    expect(listBody).toContain("120–270 meters (estimated)");
    expect(listBody).toContain("NASA");

    expect(html).toContain("It is not a danger on the day shown.");
    expect(html).toContain("More about NEOs");
    expect(html).toMatch(/https:\/\/[^"]*nasa\.gov/);

    // Next has accessible name "Next" (not "Next Scroll or press Next").
    expect(html).toContain('aria-label="Next"');
    expect(html).toContain('data-testid="tour-live-region"');
    expect(html).toContain('aria-live="polite"');
    expect(html).not.toContain('data-testid="tour-compressed-label"');
  });

  it("wires real onClick handlers on Next, Skip, and Start the tour again buttons (B8)", () => {
    const controller = makeController();

    const activeTree = TourControls({
      showTourControls: true,
      showRestartButton: false,
      nextBright: true,
      nextCue: "Scroll or press Next",
      nextCueId: "cue-1",
      onSkip: () => controller.skip(),
      onNext: () => controller.stepForward("other"),
      onRestart: () => controller.restart(),
    });

    const nextBtn = findByTestId(activeTree, "tour-next");
    const skipBtn = findByTestId(activeTree, "tour-skip");
    expect(nextBtn).not.toBeNull();
    expect(skipBtn).not.toBeNull();
    expect(typeof nextBtn!.props.onClick).toBe("function");
    expect(typeof skipBtn!.props.onClick).toBe("function");

    (nextBtn!.props.onClick as () => void)();
    expect(controller.getState().beat?.id).toBe("pullback");
    expect(controller.getState().phase).toBe("playing");

    (skipBtn!.props.onClick as () => void)();
    expect(controller.getState().phase).toBe("ended");

    const endedTree = TourControls({
      showTourControls: false,
      showRestartButton: true,
      nextBright: false,
      nextCue: "Scroll or press Next",
      nextCueId: "cue-1",
      onSkip: () => controller.skip(),
      onNext: () => controller.stepForward("other"),
      onRestart: () => controller.restart(),
    });
    const restartBtn = findByTestId(endedTree, "tour-restart");
    expect(restartBtn).not.toBeNull();
    expect(typeof restartBtn!.props.onClick).toBe("function");

    (restartBtn!.props.onClick as () => void)();
    expect(controller.getState().beat?.id).toBe("intro");
    expect(controller.getState().phase).toBe("waiting");
  });

  it("places Skip and Next buttons first in DOM/tab order before the NASA link and shows compressed label when compressed", () => {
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

    controller.stepForward("other"); // beat 2 (desktop far day -> true proportion)
    const beat2Html = renderToStaticMarkup(
      <TourHud day={DAY} controller={controller} overlayOpen={false} />,
    );
    expect(beat2Html).not.toContain("What are NEOs?");
    expect(beat2Html).not.toContain('data-testid="tour-compressed-label"');

    controller.stepForward("other"); // beat 3 (desktop far day -> compressed)
    const beat3Html = renderToStaticMarkup(
      <TourHud day={DAY} controller={controller} overlayOpen={false} />,
    );
    expect(beat3Html).toContain('data-testid="tour-compressed-label"');
    expect(beat3Html).toContain(COMPRESSED_LEGEND);

    controller.skip();
    const endedHtml = renderToStaticMarkup(
      <TourHud day={DAY} controller={controller} overlayOpen={false} />,
    );
    expect(endedHtml).not.toContain('data-testid="tour-skip"');
    expect(endedHtml).not.toContain('data-testid="tour-compressed-label"');
    expect(endedHtml).toContain('data-testid="tour-restart"');
  });

  it("caps beat 1's list at 10 names on a phone, shows gloss above Earth and 'and N more' below, and labels compressed view on phone beat 2", () => {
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

    expect(html).toContain('data-testid="tour-beat1-intro"');
    expect(html).toContain(LUNAR_DISTANCE_GLOSS);
    const listMatch = html.match(/<ol[^>]*>([\s\S]*?)<\/ol>/);
    expect(listMatch).not.toBeNull();
    expect((listMatch![1].match(/<li\b/g) ?? []).length).toBe(10);
    expect(html).toContain("and 2 more");
    expect(html).toContain("Swipe up or tap Next");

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

describe("applyTourTransition: Skip lands on free exploration without snapping layout (B1, B4, B8)", () => {
  it("desktop Skip from compressed beat 3 eases distanceMode back to 0 and eases camera to Today", () => {
    let clock = 1000;
    const store = createSceneStore();
    const track = createCameraTrack(toTrackInput(mapNeosToSpace(FAR_DAY), 1.6));
    const trackCtrl = createTrackController(store, () => clock);
    const neoCtrl = createNeoViewControl(store, trackCtrl);
    trackCtrl.setTrack(track);
    trackCtrl.open({ reducedMotion: false });
    store.setDistanceMode(1); // compressed during beat 3

    const tourCtrl = makeController(FAR_DAY, false);
    tourCtrl.stepForward(); // beat 2
    tourCtrl.stepForward(); // beat 3
    tourCtrl.skip();

    const plan = applyTourTransition({
      tour: tourCtrl.getState(),
      phone: false,
      reducedMotion: false,
      store,
      trackCtrl,
      neoCtrl,
    });

    // Does NOT snap distanceMode to 0 on the same frame (B4).
    expect(store.getState().distanceMode).toBe(1);
    expect(plan).toEqual({ targetMode: 0, delaySec: 0, active: true });

    clock += 10_000;
    trackCtrl.tick();
    expect(store.getState().trackPosition).toBeCloseTo(getTodayStop(track).trackPosition, 9);
    expect(store.getState().neoViewTarget).toBeNull();
  });

  it("phone Skip from beat 4 clears neoViewTarget, eases to Today, and delays compression until NeoViewLayer finishes (B1, B4)", () => {
    let clock = 1000;
    const store = createSceneStore();
    const track = createCameraTrack(toTrackInput(mapNeosToSpace(FAR_DAY), 390 / 844));
    const trackCtrl = createTrackController(store, () => clock);
    const neoCtrl = createNeoViewControl(store, trackCtrl);
    trackCtrl.setTrack(track);
    trackCtrl.open({ reducedMotion: false });
    neoCtrl.enter(FAR_DAY[0].id);
    store.setDistanceMode(0);

    const tourCtrl = makeController(FAR_DAY, true);
    tourCtrl.skip();

    const plan = applyTourTransition({
      tour: tourCtrl.getState(),
      phone: true,
      reducedMotion: false,
      store,
      trackCtrl,
      neoCtrl,
    });

    expect(store.getState().neoViewTarget).toBeNull();
    // Must NOT snap distanceMode to 1 while NeoViewLayer is flying back from the rock (B1).
    expect(store.getState().distanceMode).toBe(0);
    expect(plan).toEqual({ targetMode: 1, delaySec: NEO_VIEW_MOVE_SEC, active: true });

    clock += 10_000;
    trackCtrl.tick();
    expect(store.getState().trackPosition).toBeCloseTo(getTodayStop(track).trackPosition, 9);
  });

  it("reduced motion Skip cuts immediately to Today and free exploration's distanceMode", () => {
    const store = createSceneStore();
    const track = createCameraTrack(toTrackInput(mapNeosToSpace(FAR_DAY), 390 / 844));
    const trackCtrl = createTrackController(store, () => 1000);
    const neoCtrl = createNeoViewControl(store, trackCtrl);
    trackCtrl.setTrack(track);
    trackCtrl.setReducedMotion(true);
    trackCtrl.open({ reducedMotion: true });

    const tourCtrl = makeController(FAR_DAY, true);
    tourCtrl.skip();

    const plan = applyTourTransition({
      tour: tourCtrl.getState(),
      phone: true,
      reducedMotion: true,
      store,
      trackCtrl,
      neoCtrl,
    });

    expect(plan).toEqual({ targetMode: 1, delaySec: 0, active: false });
    expect(store.getState().distanceMode).toBe(1);
    expect(store.getState().trackPosition).toBeCloseTo(getTodayStop(track).trackPosition, 9);
    expect(store.getState().neoViewTarget).toBeNull();
  });
});

describe("SceneLoader CSS visibility selectors (B3, Standards 5)", () => {
  it("hides EarthPip and ruler ring labels with !invisible (visibility: hidden), never !hidden (display: none)", () => {
    const html = renderToStaticMarkup(<ScenePage result={{ ok: true, day: DAY }} />);
    expect(html).toContain('[&amp;_[data-testid=&quot;earth-pip-label&quot;]]:!invisible');
    expect(html).toContain('[&amp;_[data-testid^=&quot;ruler-ring-label-&quot;]]:!invisible');
    expect(html).not.toContain('earth-pip-label&quot;]]:!hidden');
    expect(html).not.toContain('ruler-ring-label-&quot;]]:!hidden');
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

  it("absorbs pinch over canvas, passes ctrl+wheel over overlay, and absorbs trailing scroll after ended", () => {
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
        phase: "held",
        ctrlKey: true,
        deltaY: 10,
        overOverlay: true,
        beat1CanScroll: false,
        trailingScroll: false,
      }),
    ).toEqual({ action: "pass" });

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
