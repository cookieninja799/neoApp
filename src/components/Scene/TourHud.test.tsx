import React, { isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { NeoDay } from "@/lib/neo/types";
import { COMPRESSED_LEGEND } from "@/lib/scene/copy";
import { LUNAR_DISTANCE_GLOSS, SHORT_DISTANCE_GLOSS } from "@/lib/scene/copy.tour";
import { MODE_SWITCH_SECONDS } from "@/lib/scene/distanceMode";
import { NEO_VIEW_MOVE_SEC } from "@/lib/scene/neoView";
import {
  createNeoViewControl,
  neoViewControl,
  registerNeos,
} from "@/lib/scene/neoViewControl";
import { createSceneStore, sceneStore } from "@/lib/scene/sceneState";
import { mapNeosToSpace } from "@/lib/scene/space";
import { FAR_DAY } from "@/lib/scene/space.fixtures";
import { createCameraTrack, getTodayStop } from "@/lib/scene/track";
import { toTrackInput } from "@/lib/scene/trackAdapter";
import { createTrackController, sceneController } from "@/lib/scene/trackController";
import {
  createTourController,
  tourController as sharedTourController,
  type TourController,
} from "@/lib/scene/tourController";
import { planTour } from "@/lib/scene/tourPlan";
import NeoPanel from "@/components/NeoPanel";
import { DistanceModeControl } from "@/components/Scene/DistanceModeControl";
import { NeoViewCard } from "@/components/Scene/NeoViewHud";
import { RulerHud } from "@/components/Scene/RulerHud";
import SceneHud from "@/components/Scene/SceneHud";
import ScenePage from "@/components/Scene/SceneLoader";
import {
  TourControls,
  TourHud,
  applyTourTransition,
  bindTourToNeoView,
  createTourDistanceTween,
  tourExitMode,
} from "@/components/Scene/TourHud";

/**
 * The tests have no DOM, so nothing can be clicked on a mounted page. Instead every element's
 * props are recorded as React creates it, by `data-testid`: `press("tour-next")` then calls the
 * very `onClick` the rendered button was given. A handler that `TourHud` (or `NeoPanel`) wires
 * wrongly, or not at all, fails here.
 */
const rendered = vi.hoisted(() => {
  const byTestId = new Map<string, Record<string, unknown>>();
  /** Every component and tag an element was created for in the last render. */
  const types = new Set<unknown>();
  const recording =
    (create: unknown) =>
    (type: unknown, props: unknown, ...rest: unknown[]) => {
      types.add(type);
      const id = (props as Record<string, unknown> | null)?.["data-testid"];
      if (typeof id === "string") byTestId.set(id, props as Record<string, unknown>);
      return (create as (...args: unknown[]) => unknown)(type, props, ...rest);
    };
  return { byTestId, types, recording };
});

vi.mock("react/jsx-runtime", async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    jsx: rendered.recording(actual.jsx),
    jsxs: rendered.recording(actual.jsxs),
  };
});
vi.mock("react/jsx-dev-runtime", async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return { ...actual, jsxDEV: rendered.recording(actual.jsxDEV) };
});

/** Render to markup, and remember each element's props for `press`. */
function render(node: ReactElement): string {
  rendered.byTestId.clear();
  rendered.types.clear();
  return renderToStaticMarkup(node);
}

/** Call the `onClick` of the element last rendered with this `data-testid`. */
function press(testId: string): void {
  const props = rendered.byTestId.get(testId);
  if (!props) throw new Error(`nothing rendered with data-testid="${testId}"`);
  (props.onClick as () => void)();
}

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
    expect(endedHtml).toContain("Start the tour again");
  });

  it("Next, Skip and Start the tour again are wired by TourHud itself: pressing the rendered buttons moves the tour", () => {
    const controller = makeController();
    const show = () =>
      render(<TourHud day={DAY} controller={controller} overlayOpen={false} />);

    show();
    press("tour-next");
    expect(controller.getState().beat?.id).toBe("pullback");
    expect(controller.getState().phase).toBe("playing");

    show();
    press("tour-next");
    expect(controller.getState().beat?.id).toBe("light");

    show();
    press("tour-skip");
    expect(controller.getState().phase).toBe("ended");

    show();
    press("tour-restart");
    expect(controller.getState().beat?.id).toBe("intro");
    expect(controller.getState().phase).toBe("waiting");
  });

  it("puts the focus on the control that replaces a pressed button: Skip, Next at the last beat, Start the tour again", () => {
    const controller = makeController();
    const show = () =>
      render(<TourHud day={DAY} controller={controller} overlayOpen={false} />);
    const focused: string[] = [];
    const withBrowser = (act: () => void) => {
      vi.stubGlobal("window", {
        requestAnimationFrame: (callback: () => void) => callback(),
      });
      vi.stubGlobal("document", {
        querySelector: (selector: string) => ({ focus: () => focused.push(selector) }),
      });
      try {
        act();
      } finally {
        vi.unstubAllGlobals();
      }
    };

    show();
    withBrowser(() => press("tour-next")); // beat 2: Next is still there, the focus stays
    expect(focused).toEqual([]);

    show();
    withBrowser(() => press("tour-skip"));
    expect(focused).toEqual(['[data-testid="tour-restart"]']);

    show();
    withBrowser(() => press("tour-restart"));
    expect(focused).toEqual(['[data-testid="tour-restart"]', '[data-testid="tour-skip"]']);

    for (let i = 0; i < 4; i += 1) controller.stepForward("other"); // beat 5, the last
    show();
    withBrowser(() => press("tour-next")); // ends the tour
    expect(controller.getState().phase).toBe("ended");
    expect(focused[2]).toBe('[data-testid="tour-restart"]');
  });

  it.each([
    ["desktop", false],
    ["phone", true],
  ])("never cuts a row of beat 1's list short on %s: no truncating class, fixed height or style", (_name, phone) => {
    const longSize = {
      ...FAR_DAY[0],
      id: "long",
      name: "(2026 a rather long provisional name)",
      estimatedDiameterMeters: { min: 1234, max: 2759 },
    };
    const neos = [longSize, ...FAR_DAY];
    const html = render(
      <TourHud
        day={{ ...DAY, neos }}
        controller={makeController(neos, phone)}
        overlayOpen={false}
        forcePhone={phone}
      />,
    );
    const list = html.match(/<ol[\s\S]*?<\/ol>/)?.[0] ?? "";
    expect((list.match(/<li\b/g) ?? []).length).toBe(neos.length);
    // Every row carries its whole size, "(estimated)" and the NASA tag in the markup...
    expect((list.match(/\(estimated\)/g) ?? []).length).toBe(neos.length);
    expect((list.match(/>NASA</g) ?? []).length).toBe(neos.length);
    // ...and nothing on a row, or inside it, may clip it or hold it to one line.
    const classes = [...list.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/));
    const cutting = classes.filter((name) =>
      /^(truncate|text-ellipsis|text-clip|overflow-(x-)?(hidden|clip)|whitespace-nowrap|line-clamp-.+|h-\[.+\]|max-h-.+)$/.test(
        name.replace(/^.*:/, ""),
      ),
    );
    expect(cutting).toEqual([]);
    expect(list).not.toMatch(
      /style="[^"]*(text-overflow|overflow\s*:\s*hidden|white-space\s*:\s*nowrap|line-clamp)/,
    );
  });

  it("on a phone, says what LD means while the name pills show it (beat 2), and not before or after", () => {
    const controller = makeController(FAR_DAY, true);
    const show = () =>
      render(<TourHud day={DAY} controller={controller} overlayOpen={false} forcePhone />);
    expect(show()).not.toContain(SHORT_DISTANCE_GLOSS);
    controller.stepForward("other"); // beat 2: the NEO names
    expect(show()).toContain(SHORT_DISTANCE_GLOSS);
    controller.stepForward("other"); // beat 3
    expect(show()).not.toContain(SHORT_DISTANCE_GLOSS);

    const desktop = makeController(FAR_DAY, false);
    desktop.stepForward("other");
    expect(
      render(<TourHud day={DAY} controller={desktop} overlayOpen={false} />),
    ).not.toContain(SHORT_DISTANCE_GLOSS);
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

/** A Scene of its own (store, track, controllers) on a clock the test moves. */
function makeScene(aspect: number) {
  const clock = { ms: 1000 };
  const store = createSceneStore();
  const track = createCameraTrack(toTrackInput(mapNeosToSpace(FAR_DAY), aspect));
  const trackCtrl = createTrackController(store, () => clock.ms);
  const neoCtrl = createNeoViewControl(store, trackCtrl);
  trackCtrl.setTrack(track);
  trackCtrl.open({ reducedMotion: false });
  return { clock, store, track, trackCtrl, neoCtrl };
}

/** Step the tween in 100 ms frames and return `distanceMode` after each. */
function sample(
  tween: ReturnType<typeof createTourDistanceTween>,
  store: ReturnType<typeof createSceneStore>,
  frames: number,
): number[] {
  const seen: number[] = [];
  for (let i = 0; i < frames; i += 1) {
    tween.step(0.1, false);
    seen.push(store.getState().distanceMode);
  }
  return seen;
}

/** The most `distanceMode` may move in one 100 ms frame of an eased switch. */
const MAX_STEP_PER_100MS = 0.1 / MODE_SWITCH_SECONDS + 1e-9;

describe("the layout through a Skip: eased frame by frame, never a jump", () => {
  it("desktop, Skip from compressed beat 3 on a far day: distanceMode eases 1 to 0", () => {
    const { store, trackCtrl, neoCtrl } = makeScene(1.6);
    const tween = createTourDistanceTween(store);
    store.setDistanceMode(1);
    const tourCtrl = makeController(FAR_DAY, false);
    tourCtrl.stepForward();
    tourCtrl.stepForward(); // beat 3
    tourCtrl.skip();
    tween.start(
      applyTourTransition({
        tour: tourCtrl.getState(),
        phone: false,
        reducedMotion: false,
        store,
        trackCtrl,
        neoCtrl,
      }),
    );

    const seen = [1, ...sample(tween, store, 12)];
    for (let i = 1; i < seen.length; i += 1) {
      expect(seen[i]).toBeLessThanOrEqual(seen[i - 1]);
      expect(seen[i - 1] - seen[i]).toBeLessThanOrEqual(MAX_STEP_PER_100MS);
    }
    expect(seen[1]).toBeGreaterThan(0.8); // the first frame after Skip has not jumped
    expect(seen[seen.length - 1]).toBe(0);
    expect(tween.isActive()).toBe(false);
  });

  it("phone, Skip from beat 1 without reduced motion: distanceMode eases 0 to 1", () => {
    const { store, trackCtrl, neoCtrl } = makeScene(390 / 844);
    const tween = createTourDistanceTween(store);
    const tourCtrl = makeController(FAR_DAY, true);
    tourCtrl.skip();
    expect(tourCtrl.getState().exitSettling).toBe(true);
    const plan = applyTourTransition({
      tour: tourCtrl.getState(),
      phone: true,
      reducedMotion: false,
      store,
      trackCtrl,
      neoCtrl,
    });
    expect(plan).toEqual({ targetMode: 1, delaySec: 0, active: true });
    tween.start(plan);

    const seen = [0, ...sample(tween, store, 12)];
    for (let i = 1; i < seen.length; i += 1) {
      expect(seen[i]).toBeGreaterThanOrEqual(seen[i - 1]);
      expect(seen[i] - seen[i - 1]).toBeLessThanOrEqual(MAX_STEP_PER_100MS);
    }
    expect(seen[1]).toBeLessThan(0.2);
    expect(seen[seen.length - 1]).toBe(1);
    expect(tween.isActive()).toBe(false);
  });

  it("phone, Skip from beat 4: the layout waits out the NEO view's leave move, then eases", () => {
    const { store, trackCtrl, neoCtrl } = makeScene(390 / 844);
    const tween = createTourDistanceTween(store);
    neoCtrl.enter(FAR_DAY[0].id);
    const tourCtrl = makeController(FAR_DAY, true);
    tourCtrl.skip();
    tween.start(
      applyTourTransition({
        tour: tourCtrl.getState(),
        phone: true,
        reducedMotion: false,
        store,
        trackCtrl,
        neoCtrl,
      }),
    );
    const waiting = sample(tween, store, Math.floor(NEO_VIEW_MOVE_SEC / 0.1));
    expect(waiting.every((mode) => mode === 0)).toBe(true);
    expect(tween.isActive()).toBe(true);
    const easing = sample(tween, store, 12);
    expect(easing[0]).toBeLessThan(0.25);
    expect(easing[easing.length - 1]).toBe(1);
  });

  it("phone, a step back from beat 4 to 3 also waits for the leave move before compressing", () => {
    const { store, trackCtrl, neoCtrl } = makeScene(390 / 844);
    neoCtrl.enter(FAR_DAY[0].id);
    const tourCtrl = makeController(FAR_DAY, true);
    for (let i = 0; i < 3; i += 1) tourCtrl.stepForward(); // beat 4
    tourCtrl.stepBack(); // beat 3
    const plan = applyTourTransition({
      tour: tourCtrl.getState(),
      phone: true,
      reducedMotion: false,
      store,
      trackCtrl,
      neoCtrl,
    });
    expect(store.getState().neoViewTarget).toBeNull();
    expect(store.getState().distanceMode).toBe(0);
    expect(plan).toEqual({ targetMode: 1, delaySec: NEO_VIEW_MOVE_SEC, active: true });
  });

  it("phone, a swipe back from beat 4 whose drag already left the NEO view still waits for that leave move", () => {
    const { store, trackCtrl, neoCtrl } = makeScene(390 / 844);
    const tween = createTourDistanceTween(store);
    const tourCtrl = makeController(FAR_DAY, true);
    for (let i = 0; i < 3; i += 1) tourCtrl.stepForward(); // beat 4
    neoCtrl.enter(FAR_DAY[0].id);
    sample(tween, store, 3); // frames at the rock
    // The finger's drag reaches the NEO view's own layer first, which leaves the view...
    store.setNeoViewTarget(null);
    sample(tween, store, 2); // ...0.2 s before the swipe is long enough to step the tour back.
    tourCtrl.stepBack();
    const plan = applyTourTransition({
      tour: tourCtrl.getState(),
      phone: true,
      reducedMotion: false,
      store,
      trackCtrl,
      neoCtrl,
      leaveDelayRemainingSec: tween.delayRemainingSec(),
    });
    expect(plan.targetMode).toBe(1);
    expect(plan.delaySec).toBeCloseTo(NEO_VIEW_MOVE_SEC - 0.2, 6);
    tween.start(plan);
    const waiting = sample(tween, store, Math.floor((NEO_VIEW_MOVE_SEC - 0.2) / 0.1) - 1);
    expect(waiting.every((mode) => mode === 0)).toBe(true);
    expect(sample(tween, store, 12).at(-1)).toBe(1);
  });

  it("phone, Skip during beat 5 keeps what is left of beat 5's wait: still no compress while the rock is in view", () => {
    const { store, trackCtrl, neoCtrl } = makeScene(390 / 844);
    const tween = createTourDistanceTween(store);
    neoCtrl.enter(FAR_DAY[0].id);
    const tourCtrl = makeController(FAR_DAY, true);
    for (let i = 0; i < 4; i += 1) tourCtrl.stepForward(); // beat 5
    const apply = () =>
      applyTourTransition({
        tour: tourCtrl.getState(),
        phone: true,
        reducedMotion: false,
        store,
        trackCtrl,
        neoCtrl,
        leaveDelayRemainingSec: tween.delayRemainingSec(),
      });
    tween.start(apply()); // beat 5 leaves the NEO view
    sample(tween, store, 5); // half a second into the leave move
    tourCtrl.skip();
    const plan = apply();
    expect(plan.targetMode).toBe(1);
    expect(plan.delaySec).toBeCloseTo(NEO_VIEW_MOVE_SEC - 0.5, 6);
    tween.start(plan);
    expect(sample(tween, store, 5).every((mode) => mode === 0)).toBe(true);
  });

  it("eases to the visitor's own choice of this session when they made one, not the tier's default", () => {
    const { store, trackCtrl, neoCtrl } = makeScene(1.6);
    const tourCtrl = makeController(FAR_DAY, false);
    tourCtrl.skip();
    const plan = applyTourTransition({
      tour: tourCtrl.getState(),
      phone: false,
      reducedMotion: false,
      store,
      trackCtrl,
      neoCtrl,
      exitMode: 1,
    });
    expect(plan.targetMode).toBe(1);

    expect(tourExitMode(false)).toBe(0);
    expect(tourExitMode(true)).toBe(1);
    vi.stubGlobal("window", { sessionStorage: { getItem: () => "1", setItem: () => {} } });
    try {
      expect(tourExitMode(false)).toBe(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("the Distances control stays out until the exit has landed", () => {
  afterEach(() => {
    sharedTourController.restart();
    sceneController.setTrack(null);
  });

  it("is not in the first render after Skip (it would set the layout at once), and is there once the exit has settled", () => {
    sceneController.setTrack(
      createCameraTrack(toTrackInput(mapNeosToSpace(FAR_DAY), 1.6)),
    );
    sharedTourController.setPlan(
      planTour({
        neos: FAR_DAY,
        phone: false,
        reducedMotion: false,
        viewport: { width: 1280, height: 800 },
      }),
    );
    sharedTourController.restart();
    sharedTourController.stepForward();
    sharedTourController.stepForward(); // beat 3
    expect(render(<SceneHud escapeEnabled />)).toBe(""); // hidden while the tour runs

    // A server render sees an empty Scene state, so the control draws nothing either way:
    // what is asserted is whether `SceneHud` put it in the tree at all (its mount effect is
    // what sets `distanceMode`).
    // (The desktop layout: a server render never takes the phone one. Both read the same flag.)
    sharedTourController.skip();
    expect(sharedTourController.getState().exitSettling).toBe(true);
    expect(render(<SceneHud escapeEnabled />)).toContain('data-testid="scene-hud"');
    expect(rendered.types.has(RulerHud)).toBe(true);
    expect(rendered.types.has(DistanceModeControl)).toBe(false);

    sharedTourController.exitSettled();
    render(<SceneHud escapeEnabled />);
    expect(rendered.types.has(DistanceModeControl)).toBe(true);
  });
});

describe("a view from a NEO the visitor asks for during beats 1 to 3", () => {
  it.each([
    [1, 0],
    [2, 1],
    [3, 2],
  ])("at beat %i: the tour ends, the view and its camera stay, nothing eases to Today", (_beat, steps) => {
    const { clock, store, trackCtrl, neoCtrl } = makeScene(1.6);
    const tourCtrl = makeController(FAR_DAY, false);
    const unbind = bindTourToNeoView(tourCtrl, store);
    const apply = () =>
      applyTourTransition({
        tour: tourCtrl.getState(),
        phone: false,
        reducedMotion: false,
        store,
        trackCtrl,
        neoCtrl,
      });
    for (let i = 0; i < steps; i += 1) {
      tourCtrl.stepForward();
      apply(); // the beat's own camera move (beat 2: the 12 s pull-back)
    }
    clock.ms += 3000;
    trackCtrl.tick();

    // What "View from here" and a double tap both do.
    expect(neoCtrl.enter(FAR_DAY[1].id)).toBe(true);
    expect(tourCtrl.getState().phase).toBe("ended");
    expect(tourCtrl.getState().endedKeepingNeoView).toBe(true);

    const positionAsked = store.getState().trackPosition;
    apply();
    expect(store.getState().neoViewTarget).toBe(FAR_DAY[1].id);
    expect(store.getState().pullbackActive).toBe(false);
    clock.ms += 30_000;
    trackCtrl.tick();
    expect(store.getState().trackPosition).toBe(positionAsked);
    expect(store.getState().neoViewTarget).toBe(FAR_DAY[1].id);
    unbind();
  });

  it("from an open panel during beat 2: the held pull-back is dropped and never resumes under the view", () => {
    const { clock, store, trackCtrl, neoCtrl } = makeScene(1.6);
    const tourCtrl = makeController(FAR_DAY, false);
    const unbind = bindTourToNeoView(tourCtrl, store);
    tourCtrl.stepForward();
    const input = { phone: false, reducedMotion: false, store, trackCtrl, neoCtrl };
    applyTourTransition({ tour: tourCtrl.getState(), ...input });
    clock.ms += 2000;
    trackCtrl.tick();
    tourCtrl.panelOpened();
    trackCtrl.pauseTourMove();

    neoCtrl.enter(FAR_DAY[1].id);
    applyTourTransition({ tour: tourCtrl.getState(), ...input });
    const positionAsked = store.getState().trackPosition;
    trackCtrl.resumeTourMove(); // whatever a closing panel might still ask
    clock.ms += 30_000;
    trackCtrl.tick();
    expect(store.getState().trackPosition).toBe(positionAsked);
    expect(store.getState().neoViewTarget).toBe(FAR_DAY[1].id);
    unbind();
  });

  it("beat 4's own view, which the tour enters itself, does not end the tour", () => {
    const { store, trackCtrl, neoCtrl } = makeScene(1.6);
    const tourCtrl = makeController(FAR_DAY, false);
    const unbind = bindTourToNeoView(tourCtrl, store);
    for (let i = 0; i < 3; i += 1) tourCtrl.stepForward();
    applyTourTransition({
      tour: tourCtrl.getState(),
      phone: false,
      reducedMotion: false,
      store,
      trackCtrl,
      neoCtrl,
    });
    expect(store.getState().neoViewTarget).toBe(FAR_DAY[0].id);
    expect(tourCtrl.getState().beat?.id).toBe("rock");
    expect(tourCtrl.getState().phase).not.toBe("ended");
    unbind();
  });

  it("the NEO panel's real 'View from here' button, pressed during beat 2: the view is kept", () => {
    sceneController.setTrack(
      createCameraTrack(toTrackInput(mapNeosToSpace(FAR_DAY), 1.6)),
    );
    sharedTourController.setPlan(
      planTour({
        neos: FAR_DAY,
        phone: false,
        reducedMotion: false,
        viewport: { width: 1280, height: 800 },
      }),
    );
    sharedTourController.restart();
    sharedTourController.stepForward(); // beat 2
    const unbind = bindTourToNeoView(sharedTourController, sceneStore);
    let closed = 0;
    try {
      render(<NeoPanel neo={FAR_DAY[1]} onClose={() => (closed += 1)} />);
      press("neo-view-from-here");

      expect(closed).toBe(1);
      expect(sceneStore.getState().neoViewTarget).toBe(FAR_DAY[1].id);
      expect(sharedTourController.getState().phase).toBe("ended");
      expect(sharedTourController.getState().endedKeepingNeoView).toBe(true);

      applyTourTransition({
        tour: sharedTourController.getState(),
        phone: false,
        reducedMotion: false,
        store: sceneStore,
        trackCtrl: sceneController,
        neoCtrl: neoViewControl,
      });
      expect(sceneStore.getState().neoViewTarget).toBe(FAR_DAY[1].id);
      expect(sceneStore.getState().pullbackActive).toBe(false);
    } finally {
      unbind();
      sceneStore.setNeoViewTarget(null);
      sharedTourController.restart();
      sceneController.setTrack(null);
    }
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
