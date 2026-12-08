import React, { isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Neo, NeoDay } from "@/lib/neo/types";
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
import { TourControls } from "@/components/Scene/TourControls";
import {
  IDLE_LAYOUT_TWEEN,
  TourHud,
  advanceLayoutTween,
  earthDiscTopPx,
  placeLunarGloss,
  applyTourTransition,
  retargetLayoutTween,
} from "@/components/Scene/TourHud";
import {
  canScrollInDirection,
  classifyTouchSwipe,
  decideTourWheel,
} from "@/components/Scene/tourInputListeners";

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
    // Guided-tour 03: "Start the tour again" moved to the dim line (`DimLine.test.tsx`).
    expect(endedHtml).not.toContain('data-testid="tour-restart"');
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
      exitMode: 0,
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
      exitMode: 1,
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
      exitMode: 1,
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
        overBeat1List: false,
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
        overBeat1List: false,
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
        overBeat1List: true,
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
        overBeat1List: false,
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
        overBeat1List: false,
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
        overBeat1List: false,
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
        overBeat1List: false,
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
        overBeat1List: false,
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

  it("a wheel over beat 1's heading or description scrolls the list when it can scroll, and passes over the list itself", () => {
    const base = {
      phase: "waiting" as const,
      ctrlKey: false,
      deltaY: 80,
      overOverlay: false,
      beat1CanScroll: true,
      trailingScroll: false,
    };
    expect(decideTourWheel({ ...base, overBeat1List: false })).toEqual({ action: "scroll-list" });
    expect(decideTourWheel({ ...base, overBeat1List: true })).toEqual({ action: "pass" });
  });
});

/** Every class and style attribute inside beat 1's `<ol>`. */
function listStyling(html: string): string {
  const list = html.match(/<ol[^>]*>([\s\S]*?)<\/ol>/);
  expect(list).not.toBeNull();
  return [...list![1].matchAll(/(?:class|style)="([^"]*)"/g)].map((m) => m[1]).join(" ");
}

/** Classes and styles that cut a line of text short instead of letting it wrap. */
const CUTS_A_LINE =
  /(^|\s)(truncate|text-ellipsis|text-clip|whitespace-nowrap|line-clamp-\d+|overflow-hidden|h-\[[^\]]*\]|max-h-[^\s]*)(\s|$)|text-overflow|white-space:\s*nowrap|-webkit-line-clamp/;

describe("beat 1's rows show each size whole (B3 spec, B1 standards)", () => {
  const longSize = {
    ...FAR_DAY[0],
    id: "long",
    name: "(2026 AB123 with a long provisional name)",
    estimatedDiameterMeters: { min: 1234, max: 2760 },
  } satisfies Neo;

  it("desktop: no row is truncated by class or style, and the size and its NASA tag are in the row", () => {
    const html = renderToStaticMarkup(
      <TourHud day={{ ...DAY, neos: [...FAR_DAY, longSize] }} controller={makeController()} overlayOpen={false} />,
    );
    expect(listStyling(html)).not.toMatch(CUTS_A_LINE);
    expect(html).toMatch(/120–270 meters \(estimated\)<!-- -->?<span[^>]*>NASA<\/span>|120–270 meters \(estimated\)<span[^>]*>NASA<\/span>/);
  });

  it("phone: no row is truncated by class or style either (a longer size or a narrower phone wraps)", () => {
    const html = renderToStaticMarkup(
      <TourHud
        day={{ ...DAY, neos: [...FAR_DAY, longSize] }}
        controller={makeController(FAR_DAY, true)}
        overlayOpen={false}
        forcePhone
      />,
    );
    expect(listStyling(html)).not.toMatch(CUTS_A_LINE);
    expect(html).toMatch(/1\.2–2\.8 kilometers \(estimated\)|1,234–2,760 meters \(estimated\)/);
  });
});

/** A Scene store with today's track, opened at the Earth stop, and its controllers. */
function sceneAt(aspect: number) {
  const clock = { ms: 1000 };
  const store = createSceneStore();
  const track = createCameraTrack(toTrackInput(mapNeosToSpace(FAR_DAY), aspect));
  const trackCtrl = createTrackController(store, () => clock.ms);
  const neoCtrl = createNeoViewControl(store, trackCtrl);
  trackCtrl.setTrack(track);
  trackCtrl.open({ reducedMotion: false });
  return { clock, store, track, trackCtrl, neoCtrl };
}

describe("'View from here' or a double tap during beats 1 to 3 keeps the view the visitor asked for (B4 spec, B2 standards)", () => {
  for (const steps of [0, 1, 2]) {
    it(`at beat ${steps + 1}: the tour ends, the view and its camera stay, nothing eases to Today`, () => {
      const { clock, store, trackCtrl, neoCtrl } = sceneAt(1.6);
      const tourCtrl = makeController();
      for (let i = 0; i < steps; i += 1) {
        tourCtrl.stepForward();
        applyTourTransition({
          tour: tourCtrl.getState(),
          phone: false,
          reducedMotion: false,
          exitMode: 0,
          store,
          trackCtrl,
          neoCtrl,
        });
      }
      clock.ms += 500; // beat 2's pull-back is under way

      // The panel's "View from here" (or a double tap) sets the target; TourHud ends the tour.
      expect(neoCtrl.enter(FAR_DAY[2].id)).toBe(true);
      tourCtrl.skip({ keepNeoView: true });
      const before = store.getState().trackPosition;
      applyTourTransition({
        tour: tourCtrl.getState(),
        phone: false,
        reducedMotion: false,
        exitMode: 0,
        store,
        trackCtrl,
        neoCtrl,
      });

      expect(tourCtrl.getState().phase).toBe("ended");
      expect(store.getState().neoViewTarget).toBe(FAR_DAY[2].id);
      clock.ms += 20_000;
      trackCtrl.tick();
      expect(store.getState().trackPosition).toBe(before);
      expect(store.getState().pullbackActive).toBe(false);
    });
  }
});

describe("the layout on every path into free exploration and out of a NEO view", () => {
  it("Skip lands on the layout the visitor chose this session, not only the tier's default", () => {
    const { store, trackCtrl, neoCtrl } = sceneAt(1.6);
    const tourCtrl = makeController();
    tourCtrl.skip();
    const plan = applyTourTransition({
      tour: tourCtrl.getState(),
      phone: false,
      reducedMotion: false,
      exitMode: 1,
      store,
      trackCtrl,
      neoCtrl,
    });
    expect(plan).toEqual({ targetMode: 1, delaySec: 0, active: true });
    expect(store.getState().distanceMode).toBe(0);
  });

  it("phone Skip from beat 1, without reduced motion, eases to compressed and does not snap", () => {
    const { store, trackCtrl, neoCtrl } = sceneAt(390 / 844);
    const tourCtrl = makeController(FAR_DAY, true);
    tourCtrl.skip();
    expect(tourCtrl.getState().layoutSettling).toBe(true);
    const plan = applyTourTransition({
      tour: tourCtrl.getState(),
      phone: true,
      reducedMotion: false,
      exitMode: 1,
      store,
      trackCtrl,
      neoCtrl,
    });
    expect(plan).toEqual({ targetMode: 1, delaySec: 0, active: true });
    expect(store.getState().distanceMode).toBe(0);
  });

  it("phone step back from beat 4 to a compressed beat 3 waits for the leave move before compressing (spec 9)", () => {
    const { store, trackCtrl, neoCtrl } = sceneAt(390 / 844);
    const tourCtrl = makeController(FAR_DAY, true);
    for (let i = 0; i < 3; i += 1) tourCtrl.stepForward();
    expect(tourCtrl.getState().beat?.id).toBe("rock");
    neoCtrl.enter(FAR_DAY[0].id);
    tourCtrl.stepBack();
    expect(tourCtrl.getState().beat?.layout).toBe("compressed");
    const plan = applyTourTransition({
      tour: tourCtrl.getState(),
      phone: true,
      reducedMotion: false,
      exitMode: 1,
      store,
      trackCtrl,
      neoCtrl,
    });
    expect(store.getState().neoViewTarget).toBeNull();
    expect(plan).toEqual({ targetMode: 1, delaySec: NEO_VIEW_MOVE_SEC, active: true });
  });

  it("Skip during beat 5's wait keeps what is left of the wait (spec 9)", () => {
    const beat5: ReturnType<typeof retargetLayoutTween> = retargetLayoutTween(IDLE_LAYOUT_TWEEN, {
      targetMode: 1,
      delaySec: NEO_VIEW_MOVE_SEC,
      active: true,
    });
    const after300ms = advanceLayoutTween(beat5, 0, 0.3, false);
    expect(after300ms.mode).toBe(0);
    // Skip: the view was already left at beat 5, so the plan itself asks for no wait.
    const skipped = retargetLayoutTween(after300ms.tween, { targetMode: 1, delaySec: 0, active: true });
    expect(skipped.delayRemainingSec).toBeCloseTo(NEO_VIEW_MOVE_SEC - 0.3, 9);
    // A step toward the true layout needs no wait.
    expect(
      retargetLayoutTween(after300ms.tween, { targetMode: 0, delaySec: 0, active: true }).delayRemainingSec,
    ).toBe(0);
  });

  it("the tween loop: sampled every 100 ms it never jumps, waits out its delay, and ends idle on the target", () => {
    let tween = retargetLayoutTween(IDLE_LAYOUT_TWEEN, { targetMode: 1, delaySec: 0.5, active: true });
    let mode = 0;
    const samples: number[] = [mode];
    for (let frame = 0; frame < 30 && tween.targetMode !== null; frame += 1) {
      const next = advanceLayoutTween(tween, mode, 0.1, false);
      tween = next.tween;
      mode = next.mode;
      samples.push(mode);
    }
    expect(samples.slice(0, 6).every((m) => m === 0)).toBe(true); // the 0.5 s wait
    for (let i = 1; i < samples.length; i += 1) {
      expect(Math.abs(samples[i] - samples[i - 1])).toBeLessThanOrEqual(0.1 / 0.9 + 1e-9);
    }
    expect(mode).toBe(1);
    expect(tween).toEqual(IDLE_LAYOUT_TWEEN);
  });

  it("under reduced motion the tween cuts in one frame", () => {
    const next = advanceLayoutTween({ targetMode: 0, delayRemainingSec: 0 }, 1, 0.016, true);
    expect(next.mode).toBe(0);
    expect(next.tween).toEqual(IDLE_LAYOUT_TWEEN);
  });
});

describe("phone beat 1: the lunar-distance gloss never pushes the intro over Earth's disc", () => {
  it("finds the top of Earth's drawn disc at the Earth stop (the sphere's outline, not r / d)", () => {
    const track = createCameraTrack(
      toTrackInput(mapNeosToSpace(FAR_DAY), 390 / 844),
    );
    const earth = track.trackStops.find((stop) => stop.id === "earth")!;
    const d = Math.exp(track.logMin + (track.logMax - track.logMin) * earth.trackPosition);
    const half = (track.fovDeg * Math.PI) / 360;
    const radius = 422 * (Math.tan(Math.asin(track.earthRadius / d)) / Math.tan(half));
    expect(earthDiscTopPx(track, 844)).toBeCloseTo(422 - radius, 6);
    // The far day's phone runtime check measured the disc's top at 264.1 px.
    expect(earthDiscTopPx(track, 844)).toBeGreaterThan(240);
    expect(earthDiscTopPx(track, 844)).toBeLessThan(290);
  });

  it("keeps the gloss in the intro when the intro clears the disc, and moves it to the list when not", () => {
    // Today's day on a 390 x 844 phone: the intro ends at 219.6 px, the disc starts at 264.1 px.
    expect(placeLunarGloss({ introBottomPx: 219.6, earthTopPx: 264.1 })).toBe("intro");
    // The stored day: the title card's notice pushes the intro's bottom to 285.6 px.
    expect(placeLunarGloss({ introBottomPx: 285.6, earthTopPx: 264.1 })).toBe("list");
    // A touch is still over it.
    expect(placeLunarGloss({ introBottomPx: 262, earthTopPx: 264.1 })).toBe("list");
  });
});
