/**
 * The guided tour's input listeners (ticket 01): the keys, the wheel and the touch swipes that
 * step, skip or leave the tour alone, and the pure rules behind them. No React: `TourHud`
 * attaches them to `window` once, and a test attaches them to any `EventTarget`.
 *
 * They are capture listeners that `TourHud` registers before the Scene's own, and an input the
 * tour takes is stopped with `stopImmediatePropagation`: `master`'s scroll, Space, `[`/`]` and
 * arrow meanings are not reached while the tour runs, and a flick's trailing wheel events never
 * cut short the flight they started (`NeoViewLayer` lands a move on any wheel it sees).
 */
import type { TourController, TourState } from "@/lib/scene/tourController";
import { tourInputOwner } from "@/lib/scene/tourInput";
import { MODIFIER_ONLY_KEYS, OWN_SPACE_SELECTOR, isEditable } from "./SceneHud";

export const BEAT1_CARD_SELECTOR = '[data-testid="tour-beat1"]';
export const BEAT1_SCROLL_SELECTOR = '[data-testid="tour-beat1-scroll"]';
const OVERLAY_SELECTOR = "[data-tour-overlay]";

export const SWIPE_THRESHOLD_PX = 24;
export const SWIPE_VERTICAL_RATIO = 1.2;

const WHEEL_LINE_PX = 16;

interface ScrollMetrics {
  readonly scrollTop: number;
  readonly scrollHeight: number;
  readonly clientHeight: number;
}

/** True when a scrollable container has room to scroll in `deltaY`'s direction. */
export function canScrollInDirection(metrics: ScrollMetrics, deltaY: number): boolean {
  if (metrics.scrollHeight <= metrics.clientHeight + 1) return false;
  if (deltaY > 0) {
    return metrics.scrollTop + metrics.clientHeight < metrics.scrollHeight - 1;
  }
  if (deltaY < 0) {
    return metrics.scrollTop > 1;
  }
  return false;
}

/** Classify a one-finger touch delta as a vertical tour swipe or a camera drag. */
export function classifyTouchSwipe(
  dx: number,
  dy: number,
): "forward" | "back" | "drag" | "none" {
  if (Math.hypot(dx, dy) < SWIPE_THRESHOLD_PX) return "none";
  if (Math.abs(dy) > Math.abs(dx) * SWIPE_VERTICAL_RATIO) {
    return dy < 0 ? "forward" : "back";
  }
  return "drag";
}

export interface WheelDecision {
  readonly action: "pass" | "absorb" | "step-forward" | "step-back" | "scroll-list";
}

/**
 * What a wheel event does:
 * - `ended`: absorbed only as the trailing part of the flick that ended the tour, else passed on
 *   to the track.
 * - `held`: passed when over `[data-tour-overlay]` (the open panel or list scrolls), else
 *   absorbed so the track behind the panel never moves.
 * - running: a pinch (ctrl+wheel) is absorbed. Over beat 1's card while its list can still
 *   scroll that way, the list scrolls: by itself when the wheel is over the list (`pass`), by
 *   the listener when it is over the heading or description above it (`scroll-list`).
 *   Otherwise the wheel steps the tour.
 */
export function decideTourWheel(input: {
  readonly phase: TourState["phase"];
  readonly ctrlKey: boolean;
  readonly deltaY: number;
  readonly overOverlay: boolean;
  readonly beat1CanScroll: boolean;
  /** The wheel is over the list's own scroll box, which the browser scrolls. */
  readonly overBeat1List: boolean;
  readonly trailingScroll: boolean;
}): WheelDecision {
  if (input.phase === "ended") {
    return { action: input.trailingScroll ? "absorb" : "pass" };
  }
  if (input.ctrlKey) {
    return { action: input.overOverlay ? "pass" : "absorb" };
  }
  if (input.phase === "held") {
    return { action: input.overOverlay ? "pass" : "absorb" };
  }
  if (input.beat1CanScroll) {
    return { action: input.overBeat1List ? "pass" : "scroll-list" };
  }
  if (tourInputOwner(input.phase, "wheel") === "tour") {
    if (input.deltaY > 0) return { action: "step-forward" };
    if (input.deltaY < 0) return { action: "step-back" };
  }
  return { action: "absorb" };
}

function elementOf(target: EventTarget | null): Element | null {
  return typeof Element !== "undefined" && target instanceof Element ? target : null;
}

/** Beat 1's list for an event target: the list itself, or the list of the card the target is in. */
function beat1ListFor(target: Element | null): { box: HTMLElement | null; own: boolean } {
  const own = target?.closest<HTMLElement>(BEAT1_SCROLL_SELECTOR) ?? null;
  if (own) return { box: own, own: true };
  const box =
    target
      ?.closest(BEAT1_CARD_SELECTOR)
      ?.querySelector<HTMLElement>(BEAT1_SCROLL_SELECTOR) ?? null;
  return { box, own: false };
}

function wheelPixels(event: WheelEvent, box: HTMLElement): number {
  if (event.deltaMode === 1) return event.deltaY * WHEEL_LINE_PX;
  if (event.deltaMode === 2) return event.deltaY * box.clientHeight;
  return event.deltaY;
}

export interface TourListenerDeps {
  readonly controller: TourController;
  /** True while a NEO panel or the list drawer is open over the tour. */
  readonly isOverlayOpen: () => boolean;
  /** The focused element (`document.activeElement`). */
  readonly activeElement: () => Element | null;
}

export type TourListenerTarget = Pick<Window, "addEventListener" | "removeEventListener">;

/**
 * Attach the tour's capture listeners to `target` (the window). Returns the function that
 * removes them all.
 */
export function attachTourListeners(
  target: TourListenerTarget,
  deps: TourListenerDeps,
): () => void {
  const { controller } = deps;
  const touches = new Map<
    number,
    { startX: number; startY: number; x: number; y: number }
  >();
  let activeSwipePointer: number | null = null;
  let swipeConsumed = false;

  const take = (event: Event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (MODIFIER_ONLY_KEYS.has(event.key)) return;

    const phase = controller.getState().phase;
    if (phase === "ended") return;

    controller.visitorInput();

    if (event.key === "Tab") return;

    if (event.key === "Escape") {
      if (
        tourInputOwner(phase, "key-escape", { overlayOpen: deps.isOverlayOpen() }) === "tour"
      ) {
        take(event);
        controller.skip();
      }
      return;
    }

    if (isEditable(event.target)) return;

    // Beat 1's list, while it has the focus, takes the keys that scroll it until it is at its end.
    const scrollBox =
      deps.activeElement()?.closest<HTMLElement>(BEAT1_SCROLL_SELECTOR) ?? null;
    if (scrollBox) {
      const down = event.key === "ArrowDown" || event.key === "PageDown" || event.key === " ";
      const up = event.key === "ArrowUp" || event.key === "PageUp";
      if (
        (down && canScrollInDirection(scrollBox, 1)) ||
        (up && canScrollInDirection(scrollBox, -1))
      ) {
        return;
      }
    }

    switch (event.key) {
      case "[":
      case "]":
        if (tourInputOwner(phase, "key-bracket") === "none") event.stopImmediatePropagation();
        return;
      case "Home":
      case "End":
        if (tourInputOwner(phase, "key-home-end") === "none") event.stopImmediatePropagation();
        return;
      case " ": {
        // A focused control keeps Space for itself (Skip, Next, a link).
        if (elementOf(event.target)?.closest(OWN_SPACE_SELECTOR)) return;
        if (tourInputOwner(phase, "key-space") === "tour") {
          take(event);
          controller.stepForward("other");
        }
        return;
      }
      case "ArrowDown":
      case "ArrowRight":
      case "ArrowUp":
      case "ArrowLeft": {
        if (tourInputOwner(phase, "key-arrow") !== "tour") return;
        take(event);
        if (event.key === "ArrowDown" || event.key === "ArrowRight") {
          controller.stepForward("other");
        } else {
          controller.stepBack("other");
        }
        return;
      }
      case "PageDown":
      case "PageUp": {
        if (tourInputOwner(phase, "key-page") !== "tour") return;
        take(event);
        if (event.key === "PageDown") controller.stepForward("other");
        else controller.stepBack("other");
        return;
      }
    }
  };

  const onWheel = (event: WheelEvent) => {
    const phase = controller.getState().phase;
    const over = elementOf(event.target);
    const overOverlay = Boolean(over?.closest(OVERLAY_SELECTOR));
    const list = beat1ListFor(over);
    const beat1CanScroll = list.box ? canScrollInDirection(list.box, event.deltaY) : false;
    const trailingScroll = phase === "ended" ? controller.consumeTrailingScroll(event.timeStamp) : false;

    if (phase !== "ended") controller.visitorInput();

    const decision = decideTourWheel({
      phase,
      ctrlKey: event.ctrlKey,
      deltaY: event.deltaY,
      overOverlay,
      beat1CanScroll,
      overBeat1List: list.own,
      trailingScroll,
    });

    if (decision.action === "pass") {
      // A flick's momentum that reaches the end of the list must not then step the tour.
      if (beat1CanScroll) controller.noteScrollActivity(event.timeStamp);
      return;
    }

    take(event);
    if (decision.action === "scroll-list" && list.box) {
      list.box.scrollTop += wheelPixels(event, list.box);
      controller.noteScrollActivity(event.timeStamp);
    } else if (decision.action === "step-forward") {
      controller.stepForward("scroll", event.timeStamp);
    } else if (decision.action === "step-back") {
      controller.stepBack("scroll", event.timeStamp);
    }
  };

  const onPointerDown = (event: PointerEvent) => {
    const phase = controller.getState().phase;
    if (phase === "ended") return;
    controller.visitorInput();
    if (event.pointerType !== "touch") return;

    touches.set(event.pointerId, {
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
    });
    if (touches.size >= 2) {
      // A pinch does nothing during the tour: the camera's own layers never see it.
      activeSwipePointer = null;
      swipeConsumed = false;
      event.stopImmediatePropagation();
      return;
    }
    if (phase === "held") return;
    // A finger on beat 1's list, when it overflows, scrolls the list and is not a swipe.
    const { box } = beat1ListFor(elementOf(event.target));
    const listOverflows = box !== null && box.scrollHeight > box.clientHeight + 1;
    if (!listOverflows) {
      activeSwipePointer = event.pointerId;
      swipeConsumed = false;
    }
  };

  const onPointerMove = (event: PointerEvent) => {
    const phase = controller.getState().phase;
    if (phase === "ended") return;
    if (event.pointerType !== "touch") return;
    const entry = touches.get(event.pointerId);
    if (!entry) return;
    entry.x = event.clientX;
    entry.y = event.clientY;

    if (touches.size >= 2) {
      event.stopImmediatePropagation();
      return;
    }

    if (activeSwipePointer !== event.pointerId) return;
    const kind = classifyTouchSwipe(entry.x - entry.startX, entry.y - entry.startY);
    if (kind === "none") return;
    if (kind === "drag") {
      // Mostly sideways: the camera's (a drag turns it).
      activeSwipePointer = null;
      return;
    }
    event.stopImmediatePropagation();
    if (!swipeConsumed && tourInputOwner(phase, "swipe") === "tour") {
      swipeConsumed = true;
      if (kind === "forward") controller.stepForward("scroll", event.timeStamp);
      else controller.stepBack("scroll", event.timeStamp);
    }
  };

  const onPointerEnd = (event: PointerEvent) => {
    if (event.pointerType !== "touch") return;
    touches.delete(event.pointerId);
    if (activeSwipePointer === event.pointerId) {
      activeSwipePointer = null;
      swipeConsumed = false;
    }
  };

  // The options object, not `true`: Node's `EventTarget` (the tests) matches a removal only on it.
  const capture = { capture: true };
  target.addEventListener("keydown", onKeyDown, capture);
  target.addEventListener("wheel", onWheel, { capture: true, passive: false });
  target.addEventListener("pointerdown", onPointerDown, capture);
  target.addEventListener("pointermove", onPointerMove, capture);
  target.addEventListener("pointerup", onPointerEnd, capture);
  target.addEventListener("pointercancel", onPointerEnd, capture);
  return () => {
    target.removeEventListener("keydown", onKeyDown, capture);
    target.removeEventListener("wheel", onWheel, capture);
    target.removeEventListener("pointerdown", onPointerDown, capture);
    target.removeEventListener("pointermove", onPointerMove, capture);
    target.removeEventListener("pointerup", onPointerEnd, capture);
    target.removeEventListener("pointercancel", onPointerEnd, capture);
  };
}
