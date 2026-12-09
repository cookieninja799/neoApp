import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { FAR_DAY } from "@/lib/scene/space.fixtures";
import {
  SCROLL_DEBOUNCE_SEC,
  createTourController,
  type TourController,
} from "@/lib/scene/tourController";
import { planTour } from "@/lib/scene/tourPlan";
import {
  BEAT1_CARD_SELECTOR,
  BEAT1_SCROLL_SELECTOR,
  attachTourListeners,
  canScrollInDirection,
  classifyTouchSwipe,
  decideTourWheel,
} from "@/components/Scene/tourListeners";

/**
 * The listeners run here as they do in the page: attached to an `EventTarget` standing in for
 * `window`, driven by dispatched events. Node has no DOM, so an element is a small stand-in
 * that answers `closest` and `querySelector`.
 */
class FakeElement {
  scrollTop = 0;
  scrollHeight = 0;
  clientHeight = 0;
  private readonly ancestors = new Map<string, FakeElement>();
  private readonly descendants = new Map<string, FakeElement>();

  within(selector: string, element: FakeElement = this): this {
    this.ancestors.set(selector, element);
    return this;
  }
  holding(selector: string, element: FakeElement): this {
    this.descendants.set(selector, element);
    return this;
  }
  closest(selector: string): FakeElement | null {
    return this.ancestors.get(selector) ?? null;
  }
  querySelector(selector: string): FakeElement | null {
    return this.descendants.get(selector) ?? null;
  }
}

const OWN_SPACE =
  'button, a[href], summary, select, textarea, input:not([type="range"]), [role="button"], [contenteditable="true"]';

beforeAll(() => {
  vi.stubGlobal("Element", FakeElement);
  vi.stubGlobal("HTMLElement", class {});
  vi.stubGlobal("HTMLTextAreaElement", class {});
  vi.stubGlobal("HTMLInputElement", class {});
});
afterAll(() => {
  vi.unstubAllGlobals();
});

let clockMs = 1000;
let controller: TourController;
let win: EventTarget;
let detach: () => void;
let overlayOpen = false;
let focused: FakeElement | null = null;
/** What a listener registered after the tour's (the Scene's own) still receives. */
let reachedScene: string[] = [];
const canvas = new FakeElement();

function fire(type: string, props: Record<string, unknown> = {}, target: FakeElement = canvas): Event {
  const event = new Event(type, { cancelable: true });
  const { timeStamp: _at, ...rest } = props;
  Object.assign(event, rest);
  Object.defineProperty(event, "target", { value: target });
  // An event carries the time it happened: here, the test's clock (overridable in `props`).
  Object.defineProperty(event, "timeStamp", { value: props.timeStamp ?? clockMs });
  win.dispatchEvent(event);
  return event;
}

const key = (name: string, target: FakeElement = canvas) => fire("keydown", { key: name }, target);
const wheel = (deltaY: number, target: FakeElement = canvas, extra: Record<string, unknown> = {}) =>
  fire("wheel", { deltaY, deltaMode: 0, ...extra }, target);
const beat = () => controller.getState().beat?.id ?? "ended";

function touch(type: string, pointerId: number, clientX: number, clientY: number, target = canvas) {
  return fire(type, { pointerType: "touch", pointerId, clientX, clientY }, target);
}

/** One finger down, moved by (dx, dy) in steps, and lifted. */
function swipe(dx: number, dy: number, target: FakeElement = canvas): void {
  touch("pointerdown", 1, 200, 400, target);
  for (let i = 1; i <= 4; i += 1) {
    touch("pointermove", 1, 200 + (dx * i) / 4, 400 + (dy * i) / 4, target);
  }
  touch("pointerup", 1, 200 + dx, 400 + dy, target);
}

function goTo(index: number): void {
  controller.restart();
  for (let i = 0; i < index; i += 1) controller.stepForward("other");
}

/** Beat 1's card with a list that overflows: a heading above the list's own scroll box. */
function beat1Card(scroll: { top: number; height: number; client: number }) {
  const box = new FakeElement();
  box.scrollTop = scroll.top;
  box.scrollHeight = scroll.height;
  box.clientHeight = scroll.client;
  const card = new FakeElement().holding(BEAT1_SCROLL_SELECTOR, box);
  box.within(BEAT1_SCROLL_SELECTOR).within(BEAT1_CARD_SELECTOR, card);
  const heading = new FakeElement().within(BEAT1_CARD_SELECTOR, card);
  const row = new FakeElement()
    .within(BEAT1_SCROLL_SELECTOR, box)
    .within(BEAT1_CARD_SELECTOR, card);
  return { box, card, heading, row };
}

beforeEach(() => {
  clockMs = 1000;
  overlayOpen = false;
  focused = null;
  reachedScene = [];
  controller = createTourController(
    planTour({
      neos: FAR_DAY,
      phone: false,
      reducedMotion: false,
      viewport: { width: 1280, height: 800 },
    }),
    () => clockMs,
  );
  win = new EventTarget();
  detach = attachTourListeners(win as unknown as Window, {
    controller,
    isOverlayOpen: () => overlayOpen,
    activeElement: () => focused as unknown as Element | null,
  });
  // Registered after the tour's, as the Scene's own listeners are.
  for (const type of ["keydown", "wheel", "pointerdown", "pointermove"]) {
    win.addEventListener(type, () => reachedScene.push(type), true);
  }
});

describe("the wiring", () => {
  it("registers the six capture listeners (wheel not passive) and removes every one", () => {
    const added: [string, unknown][] = [];
    const removed: [string, unknown][] = [];
    const target = {
      addEventListener: (type: string, _l: unknown, options: unknown) => added.push([type, options]),
      removeEventListener: (type: string, _l: unknown, options: unknown) =>
        removed.push([type, options]),
    };
    const off = attachTourListeners(target as unknown as Window, {
      controller,
      isOverlayOpen: () => false,
      activeElement: () => null,
    });
    expect(added.map(([type]) => type).sort()).toEqual(
      ["keydown", "pointercancel", "pointerdown", "pointermove", "pointerup", "wheel"],
    );
    expect(added.find(([type]) => type === "wheel")![1]).toEqual({ capture: true, passive: false });
    for (const [type, options] of added) {
      if (type !== "wheel") expect(options).toEqual({ capture: true });
    }
    off();
    expect(removed.map(([type]) => type).sort()).toEqual(added.map(([type]) => type).sort());
    for (const [, options] of removed) expect(options).toEqual({ capture: true });
  });

  it("does nothing once removed", () => {
    detach();
    key("ArrowDown");
    wheel(120);
    expect(beat()).toBe("intro");
  });
});

describe("the wheel", () => {
  it("one flick is one step, and none of it reaches the Scene (the flight to beat 4 is not cut short)", () => {
    goTo(2); // beat 3
    for (let i = 0; i < 14; i += 1) {
      const event = wheel(90 - i * 5);
      expect(event.defaultPrevented).toBe(true);
      clockMs += 16;
    }
    expect(beat()).toBe("rock");
    expect(reachedScene).toEqual([]);

    // Still for the debounce, then a second flick is a second step.
    clockMs += SCROLL_DEBOUNCE_SEC * 1000 + 20;
    wheel(80);
    expect(controller.getState().beat?.id ?? controller.getState().phase).not.toBe("rock");
  });

  it("a flick whose tail the page handles 4 s late (a stalled frame) is still one step", () => {
    goTo(2); // beat 3
    const startedAt = clockMs;
    wheel(90);
    expect(beat()).toBe("rock");
    clockMs += 4000; // the page stalls; the flick's other events wait in the queue
    for (let i = 1; i < 30; i += 1) {
      const event = wheel(60, canvas, { timeStamp: startedAt + i * 16 });
      expect(event.defaultPrevented).toBe(true);
    }
    expect(beat()).toBe("rock");
    expect(reachedScene).toEqual([]);
  });

  it("back steps back one beat, and does nothing at beat 1", () => {
    goTo(1);
    wheel(-100);
    expect(beat()).toBe("intro");
    clockMs += 1000;
    wheel(-100);
    expect(beat()).toBe("intro");
    expect(reachedScene).toEqual([]);
  });

  it("over beat 1's list that can still scroll: the browser scrolls it and the tour stays", () => {
    const { row, box } = beat1Card({ top: 0, height: 500, client: 200 });
    const event = wheel(100, row);
    expect(event.defaultPrevented).toBe(false);
    expect(beat()).toBe("intro");

    // The same flick reaching the end of the list does not then step the tour.
    box.scrollTop = 300;
    clockMs += 50;
    wheel(100, row);
    expect(beat()).toBe("intro");

    // A new gesture, after the wheel has been still, does.
    clockMs += SCROLL_DEBOUNCE_SEC * 1000 + 20;
    wheel(100, row);
    expect(beat()).toBe("pullback");
  });

  it("over the heading above an overflowing list: scrolls the list itself, then steps at its end", () => {
    const { heading, box } = beat1Card({ top: 0, height: 500, client: 200 });
    const first = wheel(120, heading);
    expect(first.defaultPrevented).toBe(true);
    expect(box.scrollTop).toBe(120);
    expect(beat()).toBe("intro");

    wheel(3, heading, { deltaMode: 1 }); // three lines
    expect(box.scrollTop).toBe(120 + 48);

    wheel(-60, heading);
    expect(box.scrollTop).toBe(108);
    expect(beat()).toBe("intro");

    box.scrollTop = 300; // at its end
    clockMs += SCROLL_DEBOUNCE_SEC * 1000 + 20;
    wheel(120, heading);
    expect(beat()).toBe("pullback");
  });

  it("a pinch (ctrl+wheel) is absorbed and steps nothing", () => {
    const event = wheel(40, canvas, { ctrlKey: true });
    expect(event.defaultPrevented).toBe(true);
    expect(beat()).toBe("intro");
    expect(reachedScene).toEqual([]);
  });

  it("behind an open panel is absorbed; over the panel it scrolls the panel", () => {
    goTo(1);
    controller.panelOpened();
    overlayOpen = true;
    const behind = wheel(120);
    expect(behind.defaultPrevented).toBe(true);
    expect(reachedScene).toEqual([]);
    const overPanel = wheel(120, new FakeElement().within("[data-tour-overlay]"));
    expect(overPanel.defaultPrevented).toBe(false);
    expect(beat()).toBe("pullback");
    expect(controller.getState().phase).toBe("held");
  });

  it("once the tour has ended the wheel is the track's again, after the ending flick's tail", () => {
    goTo(4); // beat 5, the last
    wheel(100); // ends the tour
    expect(controller.getState().phase).toBe("ended");
    clockMs += 30;
    const tail = wheel(60);
    expect(tail.defaultPrevented).toBe(true);
    expect(reachedScene).toEqual([]);

    clockMs += SCROLL_DEBOUNCE_SEC * 1000 + 20;
    const next = wheel(60);
    expect(next.defaultPrevented).toBe(false);
    expect(reachedScene).toEqual(["wheel"]);
  });
});

describe("the keys", () => {
  it.each([
    ["ArrowDown", "pullback"],
    ["ArrowRight", "pullback"],
    [" ", "pullback"],
    ["PageDown", "pullback"],
  ])("%j steps forward and is not the track's", (name, landed) => {
    const event = key(name);
    expect(beat()).toBe(landed);
    expect(event.defaultPrevented).toBe(true);
    expect(reachedScene).toEqual([]);
  });

  it.each([["ArrowUp"], ["ArrowLeft"], ["PageUp"]])(
    "%j steps back one beat and does nothing at beat 1",
    (name) => {
      goTo(2);
      key(name);
      expect(beat()).toBe("pullback");
      key(name);
      expect(beat()).toBe("intro");
      key(name);
      expect(beat()).toBe("intro");
      expect(reachedScene).toEqual([]);
    },
  );

  it("Esc skips; with a panel or the list open it is left to close that", () => {
    overlayOpen = true;
    key("Escape");
    expect(controller.getState().phase).not.toBe("ended");
    expect(reachedScene).toEqual(["keydown"]);
    overlayOpen = false;
    key("Escape");
    expect(controller.getState().phase).toBe("ended");
  });

  it("Tab never steps or ends the tour, and cancels the first step by itself", () => {
    expect(controller.getState().autoStepArmed).toBe(true);
    key("Tab");
    expect(beat()).toBe("intro");
    expect(controller.getState().autoStepArmed).toBe(false);
    controller.tick(30);
    expect(beat()).toBe("intro");
  });

  it("[ ] Home and End do nothing during the tour and never reach the track", () => {
    goTo(1);
    for (const name of ["[", "]", "Home", "End"]) key(name);
    expect(beat()).toBe("pullback");
    expect(reachedScene).toEqual([]);
  });

  it("Space on a focused button is that button's own", () => {
    const skipButton = new FakeElement().within(OWN_SPACE);
    const event = key(" ", skipButton);
    expect(event.defaultPrevented).toBe(false);
    expect(beat()).toBe("intro");
  });

  it("with beat 1's list focused, the scroll keys scroll it until its end, then step", () => {
    const { box } = beat1Card({ top: 0, height: 500, client: 200 });
    focused = box;
    for (const name of ["ArrowDown", "PageDown", " "]) {
      const event = key(name, box);
      expect(event.defaultPrevented).toBe(false); // the browser's own scroll
      expect(beat()).toBe("intro");
    }
    // At the top, the keys that scroll up have nowhere to go: back does nothing at beat 1.
    expect(key("ArrowUp", box).defaultPrevented).toBe(true);

    box.scrollTop = 300; // at its end
    expect(key("ArrowUp", box).defaultPrevented).toBe(false);
    const event = key("ArrowDown", box);
    expect(event.defaultPrevented).toBe(true);
    expect(beat()).toBe("pullback");
  });

  it("once ended, the keys are the track's", () => {
    controller.skip();
    const event = key("ArrowDown");
    expect(event.defaultPrevented).toBe(false);
    expect(reachedScene).toEqual(["keydown"]);
  });
});

describe("touch", () => {
  it("a swipe up steps forward once, however far the finger goes", () => {
    swipe(6, -160);
    expect(beat()).toBe("pullback");
  });

  it("a swipe down steps back one beat", () => {
    goTo(2);
    swipe(-4, 150);
    expect(beat()).toBe("pullback");
  });

  it("a mostly sideways drag turns the camera: it reaches the Scene and steps nothing", () => {
    swipe(160, 10);
    expect(beat()).toBe("intro");
    expect(reachedScene.filter((type) => type === "pointermove").length).toBe(4);
  });

  it("a two-finger pinch does nothing: no step, and its moves never reach the Scene", () => {
    goTo(1);
    touch("pointerdown", 1, 150, 400);
    touch("pointerdown", 2, 250, 400);
    reachedScene = [];
    for (let i = 1; i <= 5; i += 1) {
      touch("pointermove", 1, 150 - i * 12, 400 - i * 12);
      touch("pointermove", 2, 250 + i * 12, 400 + i * 12);
    }
    touch("pointerup", 1, 90, 340);
    touch("pointerup", 2, 310, 460);
    expect(reachedScene).toEqual([]);
    expect(beat()).toBe("pullback");
  });

  it("a finger on beat 1's overflowing list scrolls the list, and is not a swipe", () => {
    const { row } = beat1Card({ top: 0, height: 500, client: 132 });
    swipe(0, -140, row);
    expect(beat()).toBe("intro");
  });

  it("a finger on beat 1's list that fits is a swipe", () => {
    const { row } = beat1Card({ top: 0, height: 132, client: 132 });
    swipe(0, -140, row);
    expect(beat()).toBe("pullback");
  });

  it("a mouse press steps nothing but counts as input", () => {
    fire("pointerdown", { pointerType: "mouse", pointerId: 9, clientX: 5, clientY: 5 });
    expect(beat()).toBe("intro");
    expect(controller.getState().autoStepArmed).toBe(false);
  });
});

describe("decideTourWheel, canScrollInDirection, classifyTouchSwipe", () => {
  const base = {
    phase: "waiting",
    ctrlKey: false,
    deltaY: 80,
    overOverlay: false,
    beat1CanScroll: false,
    overBeat1List: false,
    trailingScroll: false,
  } as const;

  it("absorbs wheel behind an open panel while held, and allows scrolling inside the overlay", () => {
    expect(decideTourWheel({ ...base, phase: "held" })).toEqual({ action: "absorb" });
    expect(decideTourWheel({ ...base, phase: "held", overOverlay: true })).toEqual({
      action: "pass",
    });
  });

  it("lets a wheel scroll an overflowing beat 1 list, from the list or from above it, and steps at its end", () => {
    expect(canScrollInDirection({ scrollTop: 0, scrollHeight: 500, clientHeight: 200 }, 80)).toBe(true);
    expect(canScrollInDirection({ scrollTop: 300, scrollHeight: 500, clientHeight: 200 }, 80)).toBe(false);
    expect(canScrollInDirection({ scrollTop: 300, scrollHeight: 500, clientHeight: 200 }, -80)).toBe(true);

    expect(decideTourWheel({ ...base, beat1CanScroll: true, overBeat1List: true })).toEqual({
      action: "pass",
    });
    expect(decideTourWheel({ ...base, beat1CanScroll: true })).toEqual({ action: "scroll-list" });
    expect(decideTourWheel(base)).toEqual({ action: "step-forward" });
    expect(decideTourWheel({ ...base, deltaY: -80 })).toEqual({ action: "step-back" });
  });

  it("absorbs a pinch over the canvas, passes ctrl+wheel over an overlay, and absorbs the trailing scroll after ended", () => {
    expect(decideTourWheel({ ...base, phase: "playing", ctrlKey: true })).toEqual({
      action: "absorb",
    });
    expect(
      decideTourWheel({ ...base, phase: "held", ctrlKey: true, overOverlay: true }),
    ).toEqual({ action: "pass" });
    expect(decideTourWheel({ ...base, phase: "ended", trailingScroll: true })).toEqual({
      action: "absorb",
    });
    expect(decideTourWheel({ ...base, phase: "ended" })).toEqual({ action: "pass" });
  });

  it("classifies vertical touch swipes and sideways camera drags", () => {
    expect(classifyTouchSwipe(0, -10)).toBe("none");
    expect(classifyTouchSwipe(4, -40)).toBe("forward");
    expect(classifyTouchSwipe(4, 40)).toBe("back");
    expect(classifyTouchSwipe(50, 10)).toBe("drag");
  });
});
