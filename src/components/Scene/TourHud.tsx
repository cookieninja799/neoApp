"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { formatEmptyDaySentence } from "@/lib/neo/format";
import type { NeoDay } from "@/lib/neo/types";
import { COMPRESSED_LEGEND } from "@/lib/scene/copy";
import {
  BEAT1_DESCRIPTION,
  BEAT1_HEADING,
  BEAT1_LIST_LABEL,
  BEAT1_SCROLL_MORE_CUE,
  MORE_ABOUT_NEOS_LABEL,
  MORE_ABOUT_NEOS_URL,
  NEXT_CUE_DESKTOP,
  NEXT_CUE_PHONE,
  NEXT_LABEL,
  POTENTIALLY_HAZARDOUS_NOTE,
  RESTART_TOUR_LABEL,
  SKIP_LABEL,
  TOUR_CONTROLS_LABEL,
  TOUR_REGION_LABEL,
  formatBeat1NeoLine,
  formatMoreNeosLine,
} from "@/lib/scene/copy.tour";
import { stepDistanceMode } from "@/lib/scene/distanceMode";
import { neoViewControl } from "@/lib/scene/neoViewControl";
import { sceneStore } from "@/lib/scene/sceneState";
import { compareNeosByMissDistanceThenId } from "@/lib/scene/space";
import {
  tourController as sharedTourController,
  type TourController,
  type TourState,
} from "@/lib/scene/tourController";
import { tourInputOwner } from "@/lib/scene/tourInput";
import { planTour } from "@/lib/scene/tourPlan";
import { tourVisibility } from "@/lib/scene/tourVisibility";
import { sceneController } from "@/lib/scene/trackController";
import { useSceneState } from "@/lib/scene/useSceneState";
import { useSceneTier } from "@/lib/scene/useSceneTier";
import { SCENE_COLORS } from "./constants";
import { NeoViewHud } from "./NeoViewHud";
import {
  OWN_SPACE_SELECTOR,
  isEditable,
  usePhoneLayout as useSharedPhoneLayout,
  useTitleCardBottom,
} from "./SceneHud";
import { TourCaptions } from "./TourCaptions";

const PHONE_BEAT1_MAX_NEOS = 10;
export const SWIPE_THRESHOLD_PX = 24;
export const SWIPE_VERTICAL_RATIO = 1.2;
const MODIFIER_ONLY_KEYS = new Set(["Shift", "Control", "Alt", "Meta"]);

/** Pure helper: true when a scrollable container has room to scroll in `deltaY`'s direction. */
export function canScrollInDirection(
  metrics: {
    readonly scrollTop: number;
    readonly scrollHeight: number;
    readonly clientHeight: number;
  },
  deltaY: number,
): boolean {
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
  readonly action: "pass" | "absorb" | "step-forward" | "step-back";
}

/**
 * Pure wheel decision for the tour's capture listener:
 * - In `ended`: absorb only trailing flick events right after a scroll-ended tour, else pass to Track.
 * - In `held`: pass when over `[data-tour-overlay]` (so open panels/lists scroll), else absorb so
 *   the Track behind the panel never moves.
 * - While running: absorb pinch (ctrl+wheel); pass when over an overflowing beat-1 block that can
 *   still scroll in `deltaY`'s direction; otherwise step the tour.
 */
export function decideTourWheel(input: {
  readonly phase: TourState["phase"];
  readonly ctrlKey: boolean;
  readonly deltaY: number;
  readonly overOverlay: boolean;
  readonly beat1CanScroll: boolean;
  readonly trailingScroll: boolean;
}): WheelDecision {
  if (input.phase === "ended") {
    return { action: input.trailingScroll ? "absorb" : "pass" };
  }
  if (input.ctrlKey) {
    return { action: "absorb" };
  }
  if (input.phase === "held") {
    return { action: input.overOverlay ? "pass" : "absorb" };
  }
  if (input.beat1CanScroll) {
    return { action: "pass" };
  }
  if (tourInputOwner(input.phase, "wheel") === "tour") {
    if (input.deltaY > 0) return { action: "step-forward" };
    if (input.deltaY < 0) return { action: "step-back" };
    return { action: "absorb" };
  }
  return { action: "absorb" };
}

export function useTourState(
  controller: TourController = sharedTourController,
): TourState {
  return useSyncExternalStore(
    (listener) => controller.subscribe(listener),
    () => controller.getState(),
    () => controller.getState(),
  );
}

export interface TourHudProps {
  day: NeoDay;
  /** True when a NEO panel or the accessible list drawer is open. */
  overlayOpen: boolean;
  /** Optional controller override for tests. */
  controller?: TourController;
  /** Optional phone-layout override for tests. */
  forcePhone?: boolean;
}

/**
 * The guided tour's host (ticket 01):
 * - keeps the tour plan in sync with today's NEOs, tier, reduced motion, and viewport;
 * - drives the tour clock (timed beats, 5-second auto-step once Earth is ready, and smooth
 *   distance-mode tweening between true and compressed layouts);
 * - owns scroll, vertical touch swipe, Space, arrows, Page Up/Down, and Esc while running;
 * - renders Skip and Next on the bottom edge (first in tab order after the title card),
 *   a visible compressed-view label whenever distances are compressed, beat 1's "What are NEOs?"
 *   block beside Earth (under Earth on a phone, scrollable with a visible cue), the polite live
 *   region, `TourCaptions` (ticket 02), beat 4's tour-mode NEO card, and "Start the tour again"
 *   once the tour has ended.
 */
export function TourHud({
  day,
  overlayOpen,
  controller = sharedTourController,
  forcePhone,
}: TourHudProps) {
  const tier = useSceneTier();
  const matchedPhone = useSharedPhoneLayout();
  const phone = forcePhone ?? matchedPhone;
  const titleBottom = useTitleCardBottom();
  const tour = useTourState(controller);
  const { track } = useSceneState();
  const trackReadyRef = useRef(track !== null);
  useEffect(() => {
    trackReadyRef.current = track !== null;
  }, [track]);

  const overlayOpenRef = useRef(overlayOpen);
  useEffect(() => {
    overlayOpenRef.current = overlayOpen;
  }, [overlayOpen]);

  const reducedMotionRef = useRef(tier.reducedMotion);
  useEffect(() => {
    reducedMotionRef.current = tier.reducedMotion;
  }, [tier.reducedMotion]);

  // Target distanceMode (0 true, 1 compressed) tweened smoothly in the rAF loop so beats never snap.
  const targetDistanceModeRef = useRef<0 | 1 | null>(null);

  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== "undefined" ? window.innerWidth : 1280,
    height: typeof window !== "undefined" ? window.innerHeight : 800,
  }));

  useEffect(() => {
    const onResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Keep the controller's plan in sync with today's NEOs, tier, reduced motion, and viewport.
  useEffect(() => {
    const plan = planTour({
      neos: day.neos,
      phone: phone || tier.phone,
      reducedMotion: tier.reducedMotion,
      viewport,
    });
    controller.setPlan(plan);
  }, [controller, day.neos, phone, tier.phone, tier.reducedMotion, viewport]);

  // Hold the tour whenever a NEO panel or the list drawer opens over it, and resume on close.
  const prevOverlayRef = useRef(overlayOpen);
  useEffect(() => {
    if (overlayOpen && !prevOverlayRef.current) {
      controller.panelOpened();
      sceneController.pauseTourMove();
    } else if (!overlayOpen && prevOverlayRef.current) {
      controller.panelClosed();
      sceneController.resumeTourMove();
    }
    prevOverlayRef.current = overlayOpen;
  }, [controller, overlayOpen]);

  // Announce beat 1 via a live-region mutation after mount so screen readers speak it once.
  const [liveMessage, setLiveMessage] = useState("");
  useEffect(() => {
    if (tour.beat?.id === "intro") {
      const id = window.setTimeout(() => {
        setLiveMessage(`${BEAT1_HEADING} ${BEAT1_DESCRIPTION}`);
      }, 0);
      return () => window.clearTimeout(id);
    }
    const id = window.setTimeout(() => setLiveMessage(""), 0);
    return () => window.clearTimeout(id);
  }, [tour.beat?.id]);

  // Track whether beat 1's block has overflowing content below the fold so we show a clear cue.
  const beat1Ref = useRef<HTMLElement>(null);
  const [beat1CanScrollDown, setBeat1CanScrollDown] = useState(false);
  const showingBeat1 = tour.phase !== "ended" && tour.beat?.id === "intro";
  useEffect(() => {
    const el = beat1Ref.current;
    if (!showingBeat1 || !el) return;
    const check = () => {
      setBeat1CanScrollDown(canScrollInDirection(el, 1));
    };
    check();
    const observer = new ResizeObserver(check);
    observer.observe(el);
    el.addEventListener("scroll", check, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", check);
    };
  }, [showingBeat1, day.neos.length, phone, viewport.height]);

  // Drive the tour's clock (timed beats, 5s auto-step once Earth is ready, and distanceMode tween).
  useEffect(() => {
    if (tour.phase === "ended" || tour.phase === "held") return;
    let frame = 0;
    let last: number | null = null;
    const onVisibility = () => {
      if (document.visibilityState !== "visible") last = null;
    };
    const step = (now: number) => {
      if (document.visibilityState !== "visible") {
        last = null;
      } else {
        if (last !== null) {
          const deltaSec = (now - last) / 1000;
          if (trackReadyRef.current) {
            controller.tick(deltaSec, { pageVisible: true });
          }
          const targetMode = targetDistanceModeRef.current;
          if (targetMode !== null) {
            const currentMode = sceneStore.getState().distanceMode;
            if (currentMode !== targetMode) {
              const nextMode = stepDistanceMode(currentMode, targetMode, deltaSec, {
                reducedMotion: reducedMotionRef.current,
              });
              sceneStore.setDistanceMode(nextMode);
            }
          }
        }
        last = now;
      }
      frame = requestAnimationFrame(step);
    };
    document.addEventListener("visibilitychange", onVisibility);
    frame = requestAnimationFrame(step);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      cancelAnimationFrame(frame);
    };
  }, [controller, tour.phase]);

  // Apply each beat transition to the existing track, distance-mode, and NEO-view controllers.
  const appliedSeqRef = useRef(-1);
  useEffect(() => {
    if (!track) return;
    if (tour.stepSeq === appliedSeqRef.current) return;
    if (tour.stepSeq === 0 && tour.beat?.id === "intro") {
      appliedSeqRef.current = 0;
      targetDistanceModeRef.current = 0;
      return;
    }
    appliedSeqRef.current = tour.stepSeq;

    const defaultMode: 0 | 1 = phone || tier.phone ? 1 : 0;
    const overviewStopId = tour.hasNeos ? "today" : "moon";
    const setTargetMode = (mode: 0 | 1) => {
      targetDistanceModeRef.current = mode;
      if (reducedMotionRef.current) {
        sceneStore.setDistanceMode(mode);
      }
    };

    if (tour.phase === "ended") {
      if (sceneStore.getState().neoViewTarget !== null) {
        sceneStore.setNeoViewTarget(null);
      }
      targetDistanceModeRef.current = null;
      sceneStore.setDistanceMode(defaultMode);
      sceneController.easeToStop(overviewStopId);
      return;
    }

    const beat = tour.beat;
    if (!beat) return;

    switch (beat.id) {
      case "intro": {
        if (sceneStore.getState().neoViewTarget !== null) {
          sceneStore.setNeoViewTarget(null);
        }
        setTargetMode(0);
        sceneController.easeToStop("earth", { tourOwned: true });
        break;
      }
      case "pullback": {
        if (sceneStore.getState().neoViewTarget !== null) {
          sceneStore.setNeoViewTarget(null);
        }
        setTargetMode(beat.layout === "compressed" ? 1 : 0);
        sceneController.pullback({
          durationSec: beat.durationSec > 0 ? beat.durationSec : undefined,
          stopId:
            beat.cameraTarget.kind === "stop"
              ? beat.cameraTarget.stopKind
              : overviewStopId,
          tourOwned: true,
          fromEarth: true,
        });
        break;
      }
      case "light": {
        if (sceneStore.getState().neoViewTarget !== null) {
          sceneStore.setNeoViewTarget(null);
        }
        setTargetMode(beat.layout === "compressed" ? 1 : 0);
        sceneController.easeToStop(
          beat.cameraTarget.kind === "stop"
            ? beat.cameraTarget.stopKind
            : overviewStopId,
          { tourOwned: true },
        );
        break;
      }
      case "rock": {
        setTargetMode(0);
        if (beat.cameraTarget.kind === "neo") {
          neoViewControl.enter(beat.cameraTarget.neoId);
        }
        break;
      }
      case "handover": {
        if (sceneStore.getState().neoViewTarget !== null) {
          sceneStore.setNeoViewTarget(null);
        }
        setTargetMode(defaultMode);
        sceneController.easeToStop(overviewStopId, { tourOwned: true });
        break;
      }
    }
  }, [controller, phone, tier.phone, tour.beat, tour.hasNeos, tour.phase, tour.stepSeq, track]);

  // Register window capture listeners ONCE on mount (strictly before dynamic SceneCanvas/NeoViewLayer),
  // using stopImmediatePropagation so trailing flick events never cut NeoViewLayer's flight to beat 4.
  useEffect(() => {
    const touches = new Map<number, { startX: number; startY: number; x: number; y: number }>();
    let activeSwipePointer: number | null = null;
    let swipeConsumed = false;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (MODIFIER_ONLY_KEYS.has(event.key)) return;

      const phase = controller.getState().phase;
      if (phase === "ended") return;

      controller.visitorInput();

      if (event.key === "Tab") return;

      if (event.key === "Escape") {
        if (
          tourInputOwner(phase, "key-escape", {
            overlayOpen: overlayOpenRef.current,
          }) === "tour"
        ) {
          event.preventDefault();
          event.stopImmediatePropagation();
          controller.skip();
        }
        return;
      }

      if (isEditable(event.target)) return;

      if (event.key === "[" || event.key === "]") {
        if (tourInputOwner(phase, "key-bracket") === "none") {
          event.stopImmediatePropagation();
        }
        return;
      }

      if (event.key === "Home" || event.key === "End") {
        if (tourInputOwner(phase, "key-home-end") === "none") {
          event.stopImmediatePropagation();
        }
        return;
      }

      if (event.key === " ") {
        if (
          event.target instanceof Element &&
          event.target.closest(OWN_SPACE_SELECTOR)
        ) {
          return;
        }
        if (tourInputOwner(phase, "key-space") === "tour") {
          event.preventDefault();
          event.stopImmediatePropagation();
          controller.stepForward("other");
        }
        return;
      }

      if (event.key === "ArrowDown" || event.key === "ArrowRight") {
        if (tourInputOwner(phase, "key-arrow") === "tour") {
          event.preventDefault();
          event.stopImmediatePropagation();
          controller.stepForward("other");
        }
        return;
      }

      if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
        if (tourInputOwner(phase, "key-arrow") === "tour") {
          event.preventDefault();
          event.stopImmediatePropagation();
          controller.stepBack("other");
        }
        return;
      }

      if (event.key === "PageDown") {
        if (tourInputOwner(phase, "key-page") === "tour") {
          event.preventDefault();
          event.stopImmediatePropagation();
          controller.stepForward("other");
        }
        return;
      }

      if (event.key === "PageUp") {
        if (tourInputOwner(phase, "key-page") === "tour") {
          event.preventDefault();
          event.stopImmediatePropagation();
          controller.stepBack("other");
        }
      }
    };

    const onWheel = (event: WheelEvent) => {
      const phase = controller.getState().phase;
      const target = event.target instanceof Element ? event.target : null;
      const overOverlay = target?.closest("[data-tour-overlay]") !== null;
      const beat1El = target?.closest('[data-testid="tour-beat1"]') as HTMLElement | null;
      const beat1CanScroll = beat1El ? canScrollInDirection(beat1El, event.deltaY) : false;
      const trailingScroll =
        phase === "ended" ? controller.consumeTrailingScroll() : false;

      if (phase !== "ended") {
        controller.visitorInput();
      }

      const decision = decideTourWheel({
        phase,
        ctrlKey: event.ctrlKey,
        deltaY: event.deltaY,
        overOverlay,
        beat1CanScroll,
        trailingScroll,
      });

      if (decision.action === "pass") return;

      event.preventDefault();
      event.stopImmediatePropagation();
      if (decision.action === "step-forward") {
        controller.stepForward("scroll");
      } else if (decision.action === "step-back") {
        controller.stepBack("scroll");
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      const phase = controller.getState().phase;
      if (phase === "ended") return;
      controller.visitorInput();

      if (event.pointerType === "touch") {
        touches.set(event.pointerId, {
          startX: event.clientX,
          startY: event.clientY,
          x: event.clientX,
          y: event.clientY,
        });
        if (touches.size >= 2) {
          activeSwipePointer = null;
          swipeConsumed = false;
          event.stopImmediatePropagation();
        } else if (phase !== "held") {
          // Let native touch scrolling work inside an overflowing beat 1 block.
          const target = event.target instanceof Element ? event.target : null;
          const beat1El = target?.closest('[data-testid="tour-beat1"]') as HTMLElement | null;
          const beat1Overflows =
            beat1El !== null && beat1El.scrollHeight > beat1El.clientHeight + 1;
          if (!beat1Overflows) {
            activeSwipePointer = event.pointerId;
            swipeConsumed = false;
          }
        }
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      const phase = controller.getState().phase;
      if (phase === "ended") return;
      if (event.pointerType !== "touch" || !touches.has(event.pointerId)) return;

      const entry = touches.get(event.pointerId)!;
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
        if (kind === "forward") {
          controller.stepForward("scroll");
        } else {
          controller.stepBack("scroll");
        }
      }
    };

    const onPointerEnd = (event: PointerEvent) => {
      if (event.pointerType === "touch") {
        touches.delete(event.pointerId);
        if (activeSwipePointer === event.pointerId) {
          activeSwipePointer = null;
          swipeConsumed = false;
        }
      }
    };

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("wheel", onWheel, { capture: true, passive: false });
    window.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("pointermove", onPointerMove, true);
    window.addEventListener("pointerup", onPointerEnd, true);
    window.addEventListener("pointercancel", onPointerEnd, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("wheel", onWheel, true);
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("pointermove", onPointerMove, true);
      window.removeEventListener("pointerup", onPointerEnd, true);
      window.removeEventListener("pointercancel", onPointerEnd, true);
    };
  }, [controller]);

  const visibility = tourVisibility({
    phase: tour.phase,
    beatId: tour.beat?.id ?? null,
    labelException: tour.beat?.labelException ?? "none",
    layout: tour.beat?.layout,
    layoutLabeled: tour.beat?.layoutLabeled,
  });

  const sortedNeos = useMemo(
    () => [...day.neos].sort(compareNeosByMissDistanceThenId),
    [day.neos],
  );
  const beat1Lines = useMemo(
    () =>
      sortedNeos.map((neo, index) =>
        formatBeat1NeoLine(neo, { closest: index === 0 }),
      ),
    [sortedNeos],
  );
  const visibleLines = phone
    ? beat1Lines.slice(0, PHONE_BEAT1_MAX_NEOS)
    : beat1Lines;
  const remainingCount = beat1Lines.length - visibleLines.length;
  const hasHazardous = sortedNeos.some((neo) => neo.isPotentiallyHazardous);
  const nextCue = phone ? NEXT_CUE_PHONE : NEXT_CUE_DESKTOP;
  const nextBright = tour.phase === "waiting";

  return (
    <div
      data-testid="tour-hud"
      data-tour-phase={tour.phase}
      data-tour-beat={tour.beat?.id ?? "ended"}
      aria-label={TOUR_REGION_LABEL}
    >
      {/* Polite live region: mutates after mount so screen readers announce beat 1 once. */}
      <div
        role="status"
        aria-live="polite"
        data-testid="tour-live-region"
        className="sr-only"
      >
        {liveMessage}
      </div>

      {/* Skip and Next come FIRST in DOM order so Tab reaches them right after the title card. */}
      {visibility.showTourControls && (
        <div
          role="group"
          aria-label={TOUR_CONTROLS_LABEL}
          data-testid="tour-controls"
          className="pointer-events-none fixed inset-x-3 bottom-3 z-20 flex items-center justify-center gap-2 sm:inset-x-4 sm:bottom-4"
        >
          <button
            type="button"
            data-testid="tour-skip"
            data-skip=""
            onClick={() => controller.skip()}
            className="pointer-events-auto inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-slate-600/80 bg-slate-950/85 px-4 py-2 text-xs font-medium text-slate-200 backdrop-blur-md transition-colors hover:border-slate-400 hover:bg-slate-900 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 sm:text-sm"
          >
            {SKIP_LABEL}
          </button>
          <button
            type="button"
            data-testid="tour-next"
            data-next-state={nextBright ? "ready" : "playing"}
            onClick={() => controller.stepForward("other")}
            className={`pointer-events-auto inline-flex min-h-11 min-w-11 items-center gap-2 rounded-lg border px-4 py-2 text-xs font-medium backdrop-blur-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 sm:text-sm ${
              nextBright
                ? "border-sky-400/85 bg-sky-950/90 text-sky-50 hover:border-sky-300 hover:bg-sky-900/90"
                : "border-slate-700/80 bg-slate-950/75 text-slate-300 hover:border-slate-500 hover:text-slate-100"
            }`}
          >
            <span>{NEXT_LABEL}</span>
            <span className="text-[11px] font-normal opacity-80">
              {nextCue}
            </span>
          </button>
        </div>
      )}

      {/* Visible compressed-view label whenever distances are compressed during the tour (Vision principle 2). */}
      {visibility.showCompressedLabel && (
        <p
          role="status"
          data-testid="tour-compressed-label"
          style={{ top: `${titleBottom + 8}px` }}
          className="pointer-events-none fixed left-3 z-20 inline-flex items-center gap-1.5 rounded-md border border-slate-700/80 bg-slate-950/85 px-2.5 py-1 text-xs font-medium text-slate-200 backdrop-blur-md sm:left-4"
        >
          <span>{COMPRESSED_LEGEND}</span>
          <span className="rounded border border-slate-600 bg-slate-900 px-1 py-px text-[10px] font-medium uppercase tracking-wide text-slate-200">
            drawn
          </span>
        </p>
      )}

      {/* Beat 1: "What are NEOs?" beside Earth on desktop, under Earth's disc on a phone. */}
      {visibility.showIntroBlock && (
        <section
          ref={beat1Ref}
          aria-labelledby="tour-beat1-heading"
          data-testid="tour-beat1"
          style={phone ? undefined : { top: `${titleBottom + 12}px` }}
          className={
            phone
              ? "pointer-events-auto fixed inset-x-3 bottom-[4.25rem] z-10 max-h-[12.25rem] overflow-y-auto overscroll-contain rounded-lg border border-slate-700/80 bg-slate-950/88 px-3 py-2 text-slate-100 backdrop-blur-md"
              : "pointer-events-auto fixed left-4 z-10 max-h-[calc(100dvh-10rem)] w-[16.5rem] overflow-y-auto overscroll-contain rounded-lg border border-slate-700/80 bg-slate-950/88 px-3.5 py-3 text-slate-100 backdrop-blur-md"
          }
        >
          <h2
            id="tour-beat1-heading"
            className="text-sm font-semibold tracking-tight text-slate-50 sm:text-base"
          >
            {BEAT1_HEADING}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-200">
            {BEAT1_DESCRIPTION}
          </p>

          {visibleLines.length === 0 ? (
            <p className="mt-2 border-t border-slate-800 pt-2 text-xs text-slate-200">
              {formatEmptyDaySentence(day.date)}
            </p>
          ) : (
            <div className="mt-2 border-t border-slate-800 pt-2">
              <ol
                aria-label={BEAT1_LIST_LABEL}
                className="space-y-1.5 text-xs leading-snug text-slate-100"
              >
                {visibleLines.map((line) => (
                  <li key={line.id} className="flex items-start gap-1.5">
                    {line.isPotentiallyHazardous ? (
                      <span
                        aria-hidden="true"
                        className="mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full"
                        style={{
                          backgroundColor: SCENE_COLORS.neoHazardousHalo,
                        }}
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400"
                      />
                    )}
                    <div className="min-w-0">
                      <span className="font-medium text-slate-50">
                        {line.name}
                      </span>
                      {line.closestTag && (
                        <span className="ml-1.5 inline-block rounded bg-sky-500/20 px-1 py-px text-[10px] font-medium uppercase tracking-wider text-sky-200">
                          {line.closestTag}
                        </span>
                      )}
                      <span className="block text-[11px] text-slate-300">
                        {line.distanceText} · {line.sizeText}
                        <span className="ml-1 inline-block rounded border border-sky-700 bg-sky-950 px-1 py-px text-[9px] font-medium uppercase tracking-wide text-sky-200">
                          {line.sizeTag}
                        </span>
                      </span>
                    </div>
                  </li>
                ))}
              </ol>

              {remainingCount > 0 && (
                <p
                  data-testid="tour-beat1-more"
                  className="mt-1.5 text-[11px] text-slate-300"
                >
                  {formatMoreNeosLine(remainingCount)}
                </p>
              )}

              {hasHazardous && (
                <p
                  data-testid="tour-beat1-hazardous-note"
                  className="mt-2 flex items-start gap-1.5 border-t border-slate-800/80 pt-2 text-[11px] leading-snug text-slate-300"
                >
                  <span
                    aria-hidden="true"
                    className="mt-1 inline-block h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: SCENE_COLORS.neoHazardousHalo }}
                  />
                  <span>{POTENTIALLY_HAZARDOUS_NOTE}</span>
                </p>
              )}
            </div>
          )}

          <div className="mt-2 border-t border-slate-800 pt-2">
            <a
              href={MORE_ABOUT_NEOS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block rounded text-xs font-medium text-sky-300 underline underline-offset-2 hover:text-sky-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
            >
              {MORE_ABOUT_NEOS_LABEL}
            </a>
          </div>

          {beat1CanScrollDown && (
            <div
              aria-hidden="true"
              data-testid="tour-beat1-scroll-cue"
              className="sticky -bottom-2 -mx-3 mt-1 border-t border-slate-800/80 bg-slate-950/95 px-3 py-1 text-center text-[11px] font-medium text-sky-200 sm:-bottom-3 sm:-mx-3.5"
            >
              {BEAT1_SCROLL_MORE_CUE} ↓
            </div>
          )}
        </section>
      )}

      {/* Beat 4's tour-mode NEO card (keeps caption, rock name/closest, and drawn lines; hides the 4 controls). */}
      {visibility.neoViewCardMode === "tour" && (
        <div className="pointer-events-none fixed inset-x-3 bottom-[4.5rem] z-10 flex justify-center sm:inset-x-4 sm:bottom-[5rem]">
          <NeoViewHud tourMode />
        </div>
      )}

      {/* Ticket 02 fills TourCaptions; mounted here. */}
      <TourCaptions />

      {/* Quiet "Start the tour again" button once the tour has ended (ticket 03 moves it into the dim line). */}
      {visibility.showRestartButton && (
        <div className="pointer-events-none fixed right-3 top-[6.75rem] z-20 sm:bottom-4 sm:right-4 sm:top-auto">
          <button
            type="button"
            data-testid="tour-restart"
            onClick={() => controller.restart()}
            className="pointer-events-auto inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-950/85 px-3.5 py-2 text-xs font-medium text-slate-200 backdrop-blur-md transition-colors hover:border-slate-500 hover:bg-slate-900 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
          >
            {RESTART_TOUR_LABEL}
          </button>
        </div>
      )}
    </div>
  );
}
