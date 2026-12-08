/**
 * The tour's window listeners (ticket 01): keys, wheel and touch go to the tour while it runs,
 * through `tourInputOwner`. Kept out of `TourHud` so a test drives the real listeners with its
 * own clock and event objects; `TourHud` attaches them to `window` once, in the capture phase,
 * before the Scene's own listeners, and they stop what they use with `stopImmediatePropagation`.
 */
import type { TourController, TourState } from "@/lib/scene/tourController";
import { tourInputOwner } from "@/lib/scene/tourInput";
import { MODIFIER_ONLY_KEYS, OWN_SPACE_SELECTOR, isEditable } from "./SceneHud";

export const SWIPE_THRESHOLD_PX = 24;
export const SWIPE_VERTICAL_RATIO = 1.2;

/** Beat 1's scrollable list, and the block it sits in. */
export const BEAT1_SCROLL_SELECTOR = '[data-testid="tour-beat1-scroll"]';
export const BEAT1_BLOCK_SELECTOR = '[data-testid="tour-beat1"]';
/** A panel or list open over the Scene: its own wheel and keys. */
export const TOUR_OVERLAY_SELECTOR = "[data-tour-overlay]";

/** Pixels per line and the page fraction for a wheel event's `deltaMode` 1 and 2. */
const WHEEL_LINE_PX = 16;

export interface ScrollMetrics {
  readonly scrollTop: number;
  readonly scrollHeight: number;
  readonly clientHeight: number;
}

/** Pure helper: true when a scrollable container has room to scroll in `deltaY`'s direction. */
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

/** Pure helper: classify a one-finger touch delta as a vertical tour swipe or camera drag. */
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
  readonly action: "pass" | "absorb" | "scroll-list" | "step-forward" | "step-back";
}

/**
 * Pure wheel decision for the tour's capture listener:
 * - In `ended`: absorb only trailing flick events right after a scroll-ended tour, else pass to Track.
 * - In `held`: pass when over `[data-tour-overlay]` (so open panels/lists scroll), else absorb so
 *   the Track behind the panel never moves.
 * - While running: absorb pinch (ctrl+wheel). When beat 1's list can still scroll in `deltaY`'s
 *   direction: pass over the list itself (the browser scrolls it), and over the rest of its block
 *   (heading, description) scroll the list for the visitor (`scroll-list`). Otherwise step the tour.
 */
export function decideTourWheel(input: {
  readonly phase: TourState["phase"];
  readonly ctrlKey: boolean;
  readonly deltaY: number;
  readonly overOverlay: boolean;
  readonly beat1CanScroll: boolean;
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
    return { action: "absorb" };
  }
  return { action: "absorb" };
}

/** The parts of a DOM element the listeners read (a test passes a plain object). */
export interface ElementLike extends ScrollMetrics {
  closest(selector: string): ElementLike | null;
  querySelector?(selector: string): ElementLike | null;
  scrollTop: number;
}

/** An element, or null for anything else (the window, a text node, a test's plain target). */
function asElement(target: unknown): ElementLike | null {
  return target !== null &&
    typeof target === "object" &&
    typeof (target as { closest?: unknown }).closest === "function"
    ? (target as ElementLike)
    : null;
}

/** Beat 1's list when `target` is in its block (desktop: the whole card; phone: the list card). */
function beat1ScrollBoxFor(target: ElementLike | null): ElementLike | null {
  if (!target) return null;
  return (
    target.closest(BEAT1_SCROLL_SELECTOR) ??
    target.closest(BEAT1_BLOCK_SELECTOR)?.querySelector?.(BEAT1_SCROLL_SELECTOR) ??
    null
  );
}

export interface TourInputDeps {
  readonly controller: TourController;
  /** True while a NEO panel or the list is open over the Scene. */
  readonly isOverlayOpen: () => boolean;
  /** The focused element (`document.activeElement`). */
  readonly activeElement: () => unknown;
}

export interface KeyEventLike {
  readonly key: string;
  readonly metaKey: boolean;
  readonly ctrlKey: boolean;
  readonly altKey: boolean;
  readonly target: unknown;
  preventDefault(): void;
  stopImmediatePropagation(): void;
}

export interface WheelEventLike {
  readonly deltaY: number;
  readonly deltaMode?: number;
  readonly ctrlKey: boolean;
  /** When the event was made (`Event.timeStamp`, on `performance.now()`'s clock). */
  readonly timeStamp?: number;
  readonly target: unknown;
  preventDefault(): void;
  stopImmediatePropagation(): void;
}

export interface PointerEventLike {
  readonly pointerId: number;
  readonly pointerType: string;
  readonly clientX: number;
  readonly clientY: number;
  /** When the event was made (`Event.timeStamp`). */
  readonly timeStamp?: number;
  readonly target: unknown;
  stopImmediatePropagation(): void;
}

export interface TourInputHandlers {
  readonly keydown: (event: KeyEventLike) => void;
  readonly wheel: (event: WheelEventLike) => void;
  readonly pointerdown: (event: PointerEventLike) => void;
  readonly pointermove: (event: PointerEventLike) => void;
  readonly pointerend: (event: PointerEventLike) => void;
}

function wheelPixels(event: WheelEventLike, pageHeight: number): number {
  if (event.deltaMode === 1) return event.deltaY * WHEEL_LINE_PX;
  if (event.deltaMode === 2) return event.deltaY * pageHeight;
  return event.deltaY;
}

/** The tour's listeners, as plain functions over event-like objects. */
export function createTourInputHandlers(deps: TourInputDeps): TourInputHandlers {
  const { controller } = deps;
  const touches = new Map<number, { startX: number; startY: number; x: number; y: number }>();
  let activeSwipePointer: number | null = null;
  let swipeConsumed = false;

  const keydown = (event: KeyEventLike) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (MODIFIER_ONLY_KEYS.has(event.key)) return;

    const phase = controller.getState().phase;
    if (phase === "ended") return;

    controller.visitorInput();

    if (event.key === "Tab") return;

    if (event.key === "Escape") {
      if (tourInputOwner(phase, "key-escape", { overlayOpen: deps.isOverlayOpen() }) === "tour") {
        event.preventDefault();
        event.stopImmediatePropagation();
        controller.skip();
      }
      return;
    }

    if (isEditable(event.target)) return;

    // Keys scroll beat 1's list while it has focus and room to scroll (Standards 4).
    const scrollBox = asElement(deps.activeElement())?.closest(BEAT1_SCROLL_SELECTOR) ?? null;
    if (scrollBox) {
      if (
        (event.key === "ArrowDown" || event.key === "PageDown" || event.key === " ") &&
        canScrollInDirection(scrollBox, 1)
      ) {
        return;
      }
      if ((event.key === "ArrowUp" || event.key === "PageUp") && canScrollInDirection(scrollBox, -1)) {
        return;
      }
    }

    if (event.key === "[" || event.key === "]") {
      if (tourInputOwner(phase, "key-bracket") === "none") event.stopImmediatePropagation();
      return;
    }

    if (event.key === "Home" || event.key === "End") {
      if (tourInputOwner(phase, "key-home-end") === "none") event.stopImmediatePropagation();
      return;
    }

    if (event.key === " ") {
      if (asElement(event.target)?.closest(OWN_SPACE_SELECTOR)) return;
      if (tourInputOwner(phase, "key-space") === "tour") {
        event.preventDefault();
        event.stopImmediatePropagation();
        controller.stepForward("other");
      }
      return;
    }

    const forward = event.key === "ArrowDown" || event.key === "ArrowRight";
    const back = event.key === "ArrowUp" || event.key === "ArrowLeft";
    if (forward || back) {
      if (tourInputOwner(phase, "key-arrow") === "tour") {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (forward) controller.stepForward("other");
        else controller.stepBack("other");
      }
      return;
    }

    if (event.key === "PageDown" || event.key === "PageUp") {
      if (tourInputOwner(phase, "key-page") === "tour") {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (event.key === "PageDown") controller.stepForward("other");
        else controller.stepBack("other");
      }
    }
  };

  const wheel = (event: WheelEventLike) => {
    const phase = controller.getState().phase;
    const target = asElement(event.target);
    const overOverlay = Boolean(target?.closest(TOUR_OVERLAY_SELECTOR));
    const scrollBox = beat1ScrollBoxFor(target);
    const beat1CanScroll = scrollBox ? canScrollInDirection(scrollBox, event.deltaY) : false;
    const overBeat1List = Boolean(target?.closest(BEAT1_SCROLL_SELECTOR));
    const trailingScroll = phase === "ended" ? controller.consumeTrailingScroll() : false;

    if (phase !== "ended") controller.visitorInput();

    const decision = decideTourWheel({
      phase,
      ctrlKey: event.ctrlKey,
      deltaY: event.deltaY,
      overOverlay,
      beat1CanScroll,
      overBeat1List,
      trailingScroll,
    });

    if (decision.action === "pass") {
      // Momentum reaching the end of beat 1's list must not step the tour (Standards 3).
      if (beat1CanScroll) controller.noteScrollActivity();
      return;
    }

    event.preventDefault();
    event.stopImmediatePropagation();
    if (decision.action === "scroll-list" && scrollBox) {
      scrollBox.scrollTop += wheelPixels(event, scrollBox.clientHeight);
      controller.noteScrollActivity();
    } else if (decision.action === "step-forward") {
      controller.stepForward("scroll", event.timeStamp);
    } else if (decision.action === "step-back") {
      controller.stepBack("scroll", event.timeStamp);
    }
  };

  const pointerdown = (event: PointerEventLike) => {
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
      // A second finger: a pinch, which does nothing during the tour.
      activeSwipePointer = null;
      swipeConsumed = false;
      event.stopImmediatePropagation();
      return;
    }
    if (phase === "held") return;
    // A finger on beat 1's list scrolls the list (the browser's own touch scroll), not the tour.
    const scrollBox = beat1ScrollBoxFor(asElement(event.target));
    const beat1Overflows = scrollBox !== null && scrollBox.scrollHeight > scrollBox.clientHeight + 1;
    if (!beat1Overflows) {
      activeSwipePointer = event.pointerId;
      swipeConsumed = false;
    }
  };

  const pointermove = (event: PointerEventLike) => {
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

  const pointerend = (event: PointerEventLike) => {
    if (event.pointerType !== "touch") return;
    touches.delete(event.pointerId);
    if (activeSwipePointer === event.pointerId) {
      activeSwipePointer = null;
      swipeConsumed = false;
    }
  };

  return { keydown, wheel, pointerdown, pointermove, pointerend };
}

/**
 * Attach the tour's listeners to `target` (the window) in the capture phase. Returns the detach.
 * The wheel listener is not passive: it cancels the wheel it uses.
 */
export function attachTourInput(target: EventTarget, deps: TourInputDeps): () => void {
  const handlers = createTourInputHandlers(deps);
  const pairs: Array<[string, EventListener, AddEventListenerOptions]> = [
    ["keydown", handlers.keydown as unknown as EventListener, { capture: true }],
    ["wheel", handlers.wheel as unknown as EventListener, { capture: true, passive: false }],
    ["pointerdown", handlers.pointerdown as unknown as EventListener, { capture: true }],
    ["pointermove", handlers.pointermove as unknown as EventListener, { capture: true }],
    ["pointerup", handlers.pointerend as unknown as EventListener, { capture: true }],
    ["pointercancel", handlers.pointerend as unknown as EventListener, { capture: true }],
  ];
  for (const [type, listener, options] of pairs) target.addEventListener(type, listener, options);
  return () => {
    for (const [type, listener, options] of pairs) {
      target.removeEventListener(type, listener, options);
    }
  };
}
