import { beforeEach, describe, expect, it } from "vitest";
import { FAR_DAY } from "@/lib/scene/space.fixtures";
import { createTourController, type TourController } from "@/lib/scene/tourController";
import { planTour } from "@/lib/scene/tourPlan";
import {
  BEAT1_BLOCK_SELECTOR,
  BEAT1_SCROLL_SELECTOR,
  attachTourInput,
  createTourInputHandlers,
  type ElementLike,
  type PointerEventLike,
  type TourInputDeps,
  type WheelEventLike,
} from "@/components/Scene/tourInputListeners";

let clockMs = 1000;
let controller: TourController;
let overlayOpen = false;
let active: unknown = null;

function deps(): TourInputDeps {
  return { controller, isOverlayOpen: () => overlayOpen, activeElement: () => active };
}

beforeEach(() => {
  clockMs = 1000;
  overlayOpen = false;
  active = null;
  controller = createTourController(
    planTour({ neos: FAR_DAY, phone: false, reducedMotion: false, viewport: { width: 1280, height: 800 } }),
    () => clockMs,
  );
});

/** A DOM-like event: a real `Event` (so `dispatchEvent` runs the real listener) with fields set. */
function domEvent(type: string, fields: Record<string, unknown>): Event {
  const event = new Event(type, { cancelable: true });
  for (const [key, value] of Object.entries(fields)) {
    Object.defineProperty(event, key, { value });
  }
  return event;
}
const key = (k: string) => domEvent("keydown", { key: k, metaKey: false, ctrlKey: false, altKey: false });
/** A wheel event made now, on the test's clock (a browser stamps `timeStamp` when it makes it). */
const wheelEvent = (deltaY: number) =>
  domEvent("wheel", { deltaY, deltaMode: 0, ctrlKey: false, timeStamp: clockMs });

/** A plain event object for calling a handler directly, with an element as its target. */
function plainWheel(deltaY: number, target: unknown): WheelEventLike & { prevented: boolean } {
  return {
    deltaY,
    deltaMode: 0,
    ctrlKey: false,
    target,
    prevented: false,
    preventDefault() {
      this.prevented = true;
    },
    stopImmediatePropagation() {},
  };
}
function touch(pointerId: number, x: number, y: number, target: unknown = null) {
  const event: PointerEventLike & { stopped: boolean } = {
    pointerId,
    pointerType: "touch",
    clientX: x,
    clientY: y,
    target,
    stopped: false,
    stopImmediatePropagation() {
      this.stopped = true;
    },
  };
  return event;
}

/** Beat 1's list (a scroll box) inside its block, and the block's heading. */
function beat1Card(metrics: { scrollTop: number; scrollHeight: number; clientHeight: number }) {
  const list: ElementLike = {
    ...metrics,
    closest: (selector) => (selector === BEAT1_SCROLL_SELECTOR ? list : selector === BEAT1_BLOCK_SELECTOR ? block : null),
  };
  const block: ElementLike = {
    scrollTop: 0,
    scrollHeight: 0,
    clientHeight: 0,
    closest: (selector) => (selector === BEAT1_BLOCK_SELECTOR ? block : null),
    querySelector: (selector) => (selector === BEAT1_SCROLL_SELECTOR ? list : null),
  };
  const heading: ElementLike = {
    scrollTop: 0,
    scrollHeight: 0,
    clientHeight: 0,
    closest: (selector) => (selector === BEAT1_BLOCK_SELECTOR ? block : null),
  };
  return { list, block, heading };
}

describe("the tour's window listeners, wired (attachTourInput)", () => {
  it("keys reach the tour through the attached listener; Tab never steps; detaching removes them", () => {
    const win = new EventTarget();
    const detach = attachTourInput(win, deps());

    win.dispatchEvent(key("Tab"));
    expect(controller.getState().beat?.id).toBe("intro");
    expect(controller.getState().autoStepArmed).toBe(false); // Tab is input: it cancels the first step by itself

    const down = key("ArrowDown");
    win.dispatchEvent(down);
    expect(down.defaultPrevented).toBe(true);
    expect(controller.getState().beat?.id).toBe("pullback");

    win.dispatchEvent(key("ArrowUp"));
    expect(controller.getState().beat?.id).toBe("intro");

    detach();
    win.dispatchEvent(key("ArrowDown"));
    win.dispatchEvent(wheelEvent(120));
    expect(controller.getState().beat?.id).toBe("intro");
  });

  it("one trackpad flick (a decaying burst of wheel events) is one step, through the real listener", () => {
    const win = new EventTarget();
    attachTourInput(win, deps());
    let delta = 140;
    const events: Event[] = [];
    for (let i = 0; i < 60; i += 1) {
      const e = wheelEvent(Math.max(1, Math.round(delta)));
      events.push(e);
      win.dispatchEvent(e);
      clockMs += 16;
      delta *= 0.93;
    }
    expect(controller.getState().beat?.id).toBe("pullback");
    expect(events.every((e) => e.defaultPrevented)).toBe(true); // none reaches the camera

    clockMs += 1000; // still for a second: the next flick is the next step
    win.dispatchEvent(wheelEvent(120));
    expect(controller.getState().beat?.id).toBe("light");
  });

  it("a flick into beat 4 lands on beat 4, not beat 5", () => {
    const win = new EventTarget();
    attachTourInput(win, deps());
    controller.stepForward();
    controller.stepForward();
    expect(controller.getState().beat?.id).toBe("light");
    for (let i = 0; i < 50; i += 1) {
      win.dispatchEvent(wheelEvent(100 - i * 2));
      clockMs += 16;
    }
    expect(controller.getState().beat?.id).toBe("rock");
  });

  it("a flick stays one step when a slow frame delays its handling: each wheel event is timed by when it was made", () => {
    const win = new EventTarget();
    attachTourInput(win, deps());
    controller.stepForward();
    controller.stepForward();
    expect(controller.getState().beat?.id).toBe("light");
    // The flick's events are made every 16 ms; beat 4's first frame stalls the page for 600 ms,
    // so the events made meanwhile are handled late, back to back.
    const madeAt = (i: number) => 5000 + i * 16;
    clockMs = madeAt(0);
    win.dispatchEvent(domEvent("wheel", { deltaY: 100, deltaMode: 0, ctrlKey: false, timeStamp: madeAt(0) }));
    expect(controller.getState().beat?.id).toBe("rock");
    clockMs = madeAt(0) + 600;
    for (let i = 1; i < 40; i += 1) {
      win.dispatchEvent(domEvent("wheel", { deltaY: 100 - i * 2, deltaMode: 0, ctrlKey: false, timeStamp: madeAt(i) }));
      clockMs += 1;
    }
    expect(controller.getState().beat?.id).toBe("rock");
  });

  it("Esc skips only when nothing is open over the Scene", () => {
    const win = new EventTarget();
    attachTourInput(win, deps());
    overlayOpen = true;
    win.dispatchEvent(key("Escape"));
    expect(controller.getState().phase).not.toBe("ended");
    overlayOpen = false;
    win.dispatchEvent(key("Escape"));
    expect(controller.getState().phase).toBe("ended");
  });
});

describe("beat 1's list and the keys and wheel", () => {
  it("with the list focused, ArrowDown scrolls it (left to the browser) until it reaches its end, then steps", () => {
    const handlers = createTourInputHandlers(deps());
    const { list } = beat1Card({ scrollTop: 0, scrollHeight: 500, clientHeight: 200 });
    active = list;
    const first = { key: "ArrowDown", metaKey: false, ctrlKey: false, altKey: false, target: list, prevented: false,
      preventDefault() { this.prevented = true; }, stopImmediatePropagation() {} };
    handlers.keydown(first);
    expect(first.prevented).toBe(false);
    expect(controller.getState().beat?.id).toBe("intro");

    list.scrollTop = 300; // at the end
    const atEnd = { ...first, prevented: false, preventDefault() { this.prevented = true; } };
    handlers.keydown(atEnd);
    expect(atEnd.prevented).toBe(true);
    expect(controller.getState().beat?.id).toBe("pullback");
  });

  it("a wheel over the card's heading scrolls the list instead of doing nothing (standards 3)", () => {
    const handlers = createTourInputHandlers(deps());
    const { list, heading } = beat1Card({ scrollTop: 0, scrollHeight: 500, clientHeight: 200 });
    const event = plainWheel(80, heading);
    handlers.wheel(event);
    expect(event.prevented).toBe(true);
    expect(list.scrollTop).toBe(80);
    expect(controller.getState().beat?.id).toBe("intro");
  });

  it("a wheel over the list itself is left to the browser while the list can scroll", () => {
    const handlers = createTourInputHandlers(deps());
    const { list } = beat1Card({ scrollTop: 0, scrollHeight: 500, clientHeight: 200 });
    const event = plainWheel(80, list);
    handlers.wheel(event);
    expect(event.prevented).toBe(false);
    expect(list.scrollTop).toBe(0);
    expect(controller.getState().beat?.id).toBe("intro");
  });
});

describe("touch", () => {
  it("one finger moving up is a swipe forward, once per gesture; down steps back", () => {
    const handlers = createTourInputHandlers(deps());
    handlers.pointerdown(touch(1, 200, 600));
    for (let y = 590; y >= 400; y -= 10) handlers.pointermove(touch(1, 202, y));
    handlers.pointerend(touch(1, 202, 400));
    expect(controller.getState().beat?.id).toBe("pullback");

    clockMs += 1000;
    handlers.pointerdown(touch(2, 200, 300));
    for (let y = 310; y <= 500; y += 10) handlers.pointermove(touch(2, 199, y));
    handlers.pointerend(touch(2, 199, 500));
    expect(controller.getState().beat?.id).toBe("intro");
  });

  it("a mostly sideways drag turns the camera and does not step", () => {
    const handlers = createTourInputHandlers(deps());
    handlers.pointerdown(touch(1, 100, 400));
    const move = touch(1, 260, 420);
    handlers.pointermove(move);
    expect(move.stopped).toBe(false);
    expect(controller.getState().beat?.id).toBe("intro");
  });

  it("a two-finger pinch does nothing during the tour and never reaches the camera", () => {
    const handlers = createTourInputHandlers(deps());
    const down2 = touch(2, 220, 500);
    handlers.pointerdown(touch(1, 180, 500));
    handlers.pointerdown(down2);
    expect(down2.stopped).toBe(true);
    for (let d = 0; d < 120; d += 10) {
      const a = touch(1, 180 - d, 500 - d);
      const b = touch(2, 220 + d, 500 + d);
      handlers.pointermove(a);
      handlers.pointermove(b);
      expect(a.stopped && b.stopped).toBe(true);
    }
    expect(controller.getState().beat?.id).toBe("intro");
    expect(controller.getState().phase).toBe("waiting");
  });

  it("a finger on beat 1's list when it overflows scrolls the list, not the tour", () => {
    const handlers = createTourInputHandlers(deps());
    const { list } = beat1Card({ scrollTop: 0, scrollHeight: 500, clientHeight: 200 });
    handlers.pointerdown(touch(1, 200, 700, list));
    for (let y = 690; y >= 500; y -= 10) handlers.pointermove(touch(1, 200, y, list));
    expect(controller.getState().beat?.id).toBe("intro");
  });
});
