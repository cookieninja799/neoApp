"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { formatEmptyDaySentence } from "@/lib/neo/format";
import type { NeoDay } from "@/lib/neo/types";
import { COMPRESSED_LEGEND } from "@/lib/scene/copy";
import {
  BEAT1_DESCRIPTION,
  BEAT1_HEADING,
  BEAT1_LIST_LABEL,
  BEAT1_SCROLL_MORE_CUE,
  LUNAR_DISTANCE_GLOSS,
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
import { NEO_VIEW_MOVE_SEC } from "@/lib/scene/neoView";
import { neoViewControl, type NeoViewControl } from "@/lib/scene/neoViewControl";
import { sceneStore, type SceneStore } from "@/lib/scene/sceneState";
import { compareNeosByMissDistanceThenId } from "@/lib/scene/space";
import {
  tourController as sharedTourController,
  type TourController,
  type TourState,
} from "@/lib/scene/tourController";
import { tourInputOwner } from "@/lib/scene/tourInput";
import { planTour } from "@/lib/scene/tourPlan";
import { tourVisibility } from "@/lib/scene/tourVisibility";
import { sceneController, type TrackController } from "@/lib/scene/trackController";
import { useSceneState } from "@/lib/scene/useSceneState";
import { useSceneTier } from "@/lib/scene/useSceneTier";
import { SCENE_COLORS } from "./constants";
import { NeoViewHud } from "./NeoViewHud";
import {
  MODIFIER_ONLY_KEYS,
  OWN_SPACE_SELECTOR,
  isEditable,
  usePhoneLayout as useSharedPhoneLayout,
  useTitleCardBottom,
} from "./SceneHud";
import { TourCaptions } from "./TourCaptions";

const PHONE_BEAT1_MAX_NEOS = 10;
export const SWIPE_THRESHOLD_PX = 24;
export const SWIPE_VERTICAL_RATIO = 1.2;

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
    return { action: input.overOverlay ? "pass" : "absorb" };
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

export interface DistanceModeTweenPlan {
  readonly targetMode: 0 | 1;
  /** Seconds to wait before tweening (e.g. `NEO_VIEW_MOVE_SEC` when leaving a NEO view on phone). */
  readonly delaySec: number;
  /** True when the caller must keep tweening after `ended` (blocks premature DistanceModeControl snap). */
  readonly active: boolean;
}

/**
 * Pure transition applier: drives the existing `store`, `trackCtrl`, and `neoCtrl` for a tour
 * beat or `ended` state, and returns the distance-mode tween plan (never snapping on Skip or
 * beat changes unless `reducedMotion` is true). Exported so unit tests verify Skip's Scene state.
 */
export function applyTourTransition(input: {
  readonly tour: TourState;
  readonly phone: boolean;
  readonly reducedMotion: boolean;
  readonly store: SceneStore;
  readonly trackCtrl: TrackController;
  readonly neoCtrl: NeoViewControl;
}): DistanceModeTweenPlan {
  const { tour, phone, reducedMotion, store, trackCtrl, neoCtrl } = input;
  const defaultMode: 0 | 1 = phone ? 1 : 0;
  const overviewStopId = tour.hasNeos ? "today" : "moon";
  const wasInNeoView = store.getState().neoViewTarget !== null;

  const planMode = (mode: 0 | 1, delaySec = 0): DistanceModeTweenPlan => {
    if (reducedMotion) {
      store.setDistanceMode(mode);
      return { targetMode: mode, delaySec: 0, active: false };
    }
    const needsTween =
      delaySec > 0 || Math.abs(store.getState().distanceMode - mode) > 1e-4;
    return { targetMode: mode, delaySec, active: needsTween };
  };

  if (tour.phase === "ended") {
    if (wasInNeoView) {
      store.setNeoViewTarget(null);
    }
    trackCtrl.easeToStop(overviewStopId);
    // When leaving a NEO view toward a compressed overview (phone Skip / beat 5), wait for
    // NeoViewLayer's 1.1s leave move to return orbit.target to Earth before compressing (B1, B4).
    const delaySec =
      !reducedMotion && wasInNeoView && defaultMode === 1 ? NEO_VIEW_MOVE_SEC : 0;
    return planMode(defaultMode, delaySec);
  }

  const beat = tour.beat;
  if (!beat) {
    return planMode(defaultMode, 0);
  }

  switch (beat.id) {
    case "intro": {
      if (wasInNeoView) store.setNeoViewTarget(null);
      trackCtrl.easeToStop("earth", { tourOwned: true });
      return planMode(0, 0);
    }
    case "pullback": {
      if (wasInNeoView) store.setNeoViewTarget(null);
      trackCtrl.pullback({
        durationSec: beat.durationSec > 0 ? beat.durationSec : undefined,
        stopId:
          beat.cameraTarget.kind === "stop"
            ? beat.cameraTarget.stopKind
            : overviewStopId,
        tourOwned: true,
        fromEarth: true,
      });
      return planMode(beat.layout === "compressed" ? 1 : 0, 0);
    }
    case "light": {
      if (wasInNeoView) store.setNeoViewTarget(null);
      trackCtrl.easeToStop(
        beat.cameraTarget.kind === "stop"
          ? beat.cameraTarget.stopKind
          : overviewStopId,
        { tourOwned: true },
      );
      return planMode(beat.layout === "compressed" ? 1 : 0, 0);
    }
    case "rock": {
      if (beat.cameraTarget.kind === "neo") {
        neoCtrl.enter(beat.cameraTarget.neoId);
      }
      return planMode(0, 0);
    }
    case "handover": {
      if (wasInNeoView) store.setNeoViewTarget(null);
      trackCtrl.easeToStop(overviewStopId, { tourOwned: true });
      const delaySec =
        !reducedMotion && wasInNeoView && defaultMode === 1
          ? NEO_VIEW_MOVE_SEC
          : 0;
      return planMode(defaultMode, delaySec);
    }
  }
}

/**
 * Subscribes to discrete tour state changes (`phase`, `beat`, `stepSeq`).
 * Note: continuous elapsed timers (`beatElapsedSec`, `autoStepElapsedSec`) update silently
 * in `tourController.tick` so React does not re-render every frame; read `getState()` in rAF
 * when continuous elapsed time is needed.
 */
export function useTourState(
  controller: TourController = sharedTourController,
): TourState {
  return useSyncExternalStore(
    (listener) => controller.subscribe(listener),
    () => controller.getState(),
    () => controller.getState(),
  );
}

export interface TourControlsProps {
  readonly showTourControls: boolean;
  readonly showRestartButton: boolean;
  readonly nextBright: boolean;
  readonly nextCue: string;
  readonly nextCueId: string;
  readonly onSkip: () => void;
  readonly onNext: () => void;
  readonly onRestart: () => void;
}

/**
 * Pure presentational controls for Skip, Next, and "Start the tour again".
 * Exported so unit tests click the actual rendered buttons' `onClick` handlers (B8).
 */
export function TourControls({
  showTourControls,
  showRestartButton,
  nextBright,
  nextCue,
  nextCueId,
  onSkip,
  onNext,
  onRestart,
}: TourControlsProps) {
  return (
    <>
      {showTourControls && (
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
            onClick={onSkip}
            className="pointer-events-auto inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-slate-600/80 bg-slate-950/85 px-4 py-2 text-xs font-medium text-slate-200 backdrop-blur-md transition-colors hover:border-slate-400 hover:bg-slate-900 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 sm:text-sm"
          >
            {SKIP_LABEL}
          </button>
          <button
            type="button"
            data-testid="tour-next"
            data-next-state={nextBright ? "ready" : "playing"}
            aria-label={NEXT_LABEL}
            aria-describedby={nextCueId}
            onClick={onNext}
            className={`pointer-events-auto inline-flex min-h-11 min-w-11 items-center gap-2 rounded-lg border px-4 py-2 text-xs font-medium backdrop-blur-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 sm:text-sm ${
              nextBright
                ? "border-sky-400/85 bg-sky-950/90 text-sky-50 hover:border-sky-300 hover:bg-sky-900/90"
                : "border-slate-700/80 bg-slate-950/75 text-slate-300 hover:border-slate-500 hover:text-slate-100"
            }`}
          >
            <span aria-hidden="true">{NEXT_LABEL}</span>
            <span
              id={nextCueId}
              className="text-[11px] font-normal opacity-80"
            >
              {nextCue}
            </span>
          </button>
        </div>
      )}

      {showRestartButton && (
        <div className="pointer-events-none fixed right-3 top-[6.75rem] z-20 sm:bottom-4 sm:right-4 sm:top-auto">
          <button
            type="button"
            data-testid="tour-restart"
            onClick={onRestart}
            className="pointer-events-auto inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-950/85 px-3.5 py-2 text-xs font-medium text-slate-200 backdrop-blur-md transition-colors hover:border-slate-500 hover:bg-slate-900 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
          >
            {RESTART_TOUR_LABEL}
          </button>
        </div>
      )}
    </>
  );
}

export interface TourHudProps {
  day: NeoDay;
  /** True when a NEO panel or the accessible list drawer is open. */
  overlayOpen: boolean;
  /** Notifies SceneLoader while an exit distance-mode tween is active after `ended`. */
  onExitTweenChange?: (active: boolean) => void;
  /** Optional controller override for tests. */
  controller?: TourController;
  /** Optional phone-layout override for tests. */
  forcePhone?: boolean;
}

/**
 * The guided tour's host (ticket 01).
 */
export function TourHud({
  day,
  overlayOpen,
  onExitTweenChange,
  controller = sharedTourController,
  forcePhone,
}: TourHudProps) {
  const tier = useSceneTier();
  const matchedPhone = useSharedPhoneLayout();
  const phone = forcePhone ?? matchedPhone;
  const titleBottom = useTitleCardBottom();
  const tour = useTourState(controller);
  const { track, distanceMode, neoViewTarget } = useSceneState();
  const nextCueId = useId();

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

  const onExitTweenChangeRef = useRef(onExitTweenChange);
  useEffect(() => {
    onExitTweenChangeRef.current = onExitTweenChange;
  }, [onExitTweenChange]);

  // Smooth distanceMode tween state (shared between beat steps and exit transitions).
  const tweenRef = useRef<{
    targetMode: 0 | 1 | null;
    delayRemainingSec: number;
    isExitTween: boolean;
  }>({ targetMode: null, delayRemainingSec: 0, isExitTween: false });
  const [exitTweenActive, setExitTweenActive] = useState(false);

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

  // If the visitor summons "View from here" or double-taps a marker during beats 1-3,
  // end the tour cleanly so the NEO view has its full card and Back to Earth control (Spec 6).
  // Track the previous target so leaving beat 4 (while neoViewTarget is still clearing)
  // is never mistaken for a newly summoned NEO view.
  const prevNeoViewTargetRef = useRef<string | null>(neoViewTarget);
  useEffect(() => {
    const prev = prevNeoViewTargetRef.current;
    prevNeoViewTargetRef.current = neoViewTarget;
    if (
      prev === null &&
      neoViewTarget !== null &&
      tour.phase !== "ended" &&
      tour.beat?.id !== "rock"
    ) {
      controller.skip();
    }
  }, [controller, neoViewTarget, tour.beat?.id, tour.phase]);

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

  // Track whether beat 1's scrollable list container has overflowing content below the fold.
  const beat1ScrollRef = useRef<HTMLDivElement>(null);
  const [beat1CanScrollDown, setBeat1CanScrollDown] = useState(false);
  const showingBeat1 = tour.phase !== "ended" && tour.beat?.id === "intro";
  useEffect(() => {
    const el = beat1ScrollRef.current;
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
    if ((tour.phase === "ended" && !exitTweenActive) || tour.phase === "held") {
      return;
    }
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
          if (tour.phase !== "ended" && trackReadyRef.current) {
            controller.tick(deltaSec, { pageVisible: true });
          }
          const tween = tweenRef.current;
          if (tween.targetMode !== null) {
            if (tween.delayRemainingSec > 0) {
              tween.delayRemainingSec = Math.max(
                0,
                tween.delayRemainingSec - deltaSec,
              );
            } else {
              const currentMode = sceneStore.getState().distanceMode;
              if (currentMode !== tween.targetMode) {
                const nextMode = stepDistanceMode(
                  currentMode,
                  tween.targetMode,
                  deltaSec,
                  { reducedMotion: reducedMotionRef.current },
                );
                sceneStore.setDistanceMode(nextMode);
              }
              if (
                Math.abs(sceneStore.getState().distanceMode - tween.targetMode) <=
                  1e-4 &&
                tween.isExitTween
              ) {
                tween.targetMode = null;
                tween.isExitTween = false;
                setExitTweenActive(false);
                onExitTweenChangeRef.current?.(false);
              }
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
  }, [controller, exitTweenActive, tour.phase]);

  // Apply each beat transition to the existing track, distance-mode, and NEO-view controllers.
  const appliedSeqRef = useRef(-1);
  useEffect(() => {
    if (!track) return;
    if (tour.stepSeq === appliedSeqRef.current) return;
    if (tour.stepSeq === 0 && tour.beat?.id === "intro") {
      appliedSeqRef.current = 0;
      tweenRef.current = { targetMode: 0, delayRemainingSec: 0, isExitTween: false };
      return;
    }
    appliedSeqRef.current = tour.stepSeq;

    const plan = applyTourTransition({
      tour,
      phone: phone || tier.phone,
      reducedMotion: reducedMotionRef.current,
      store: sceneStore,
      trackCtrl: sceneController,
      neoCtrl: neoViewControl,
    });

    const isExit = tour.phase === "ended" && plan.active;
    tweenRef.current = {
      targetMode: plan.active ? plan.targetMode : null,
      delayRemainingSec: plan.delaySec,
      isExitTween: isExit,
    };
    setExitTweenActive(isExit);
    onExitTweenChangeRef.current?.(isExit);
  }, [controller, phone, tier.phone, tour, track]);

  // Register window capture listeners ONCE on mount (strictly before dynamic SceneCanvas/NeoViewLayer),
  // using stopImmediatePropagation so trailing flick events never cut NeoViewLayer's flight to beat 4.
  useEffect(() => {
    const touches = new Map<
      number,
      { startX: number; startY: number; x: number; y: number }
    >();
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

      // Keyboard scrolling inside a focused beat 1 scrollable container (Standards 4).
      const activeEl = document.activeElement;
      const scrollBox =
        activeEl instanceof Element
          ? (activeEl.closest('[data-testid="tour-beat1-scroll"]') as HTMLElement | null)
          : null;
      if (scrollBox) {
        if (
          (event.key === "ArrowDown" ||
            event.key === "PageDown" ||
            event.key === " ") &&
          canScrollInDirection(scrollBox, 1)
        ) {
          return;
        }
        if (
          (event.key === "ArrowUp" || event.key === "PageUp") &&
          canScrollInDirection(scrollBox, -1)
        ) {
          return;
        }
      }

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
      const overOverlay = Boolean(target?.closest("[data-tour-overlay]"));
      const scrollBox =
        (target?.closest('[data-testid="tour-beat1-scroll"]') as HTMLElement | null) ??
        (target?.closest('[data-testid="tour-beat1"]')?.querySelector('[data-testid="tour-beat1-scroll"]') as HTMLElement | null) ??
        null;
      const beat1CanScroll = scrollBox
        ? canScrollInDirection(scrollBox, event.deltaY)
        : false;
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

      if (decision.action === "pass") {
        if (beat1CanScroll) {
          // Record scroll activity so flick momentum hitting the end of beat 1 does not step (Standards 3).
          controller.noteScrollActivity();
        }
        return;
      }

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
          const target = event.target instanceof Element ? event.target : null;
          const scrollBox =
            (target?.closest('[data-testid="tour-beat1-scroll"]') as HTMLElement | null) ??
            (target?.closest('[data-testid="tour-beat1"]')?.querySelector('[data-testid="tour-beat1-scroll"]') as HTMLElement | null) ??
            null;
          const beat1Overflows =
            scrollBox !== null && scrollBox.scrollHeight > scrollBox.clientHeight + 1;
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
    distanceMode,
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

  const handleSkip = () => {
    controller.skip();
    if (typeof window !== "undefined") {
      window.requestAnimationFrame(() => {
        const restartBtn = document.querySelector<HTMLElement>(
          '[data-testid="tour-restart"]',
        );
        restartBtn?.focus();
      });
    }
  };

  const handleRestart = () => {
    controller.restart();
    if (typeof window !== "undefined") {
      window.requestAnimationFrame(() => {
        const skipBtn = document.querySelector<HTMLElement>(
          '[data-testid="tour-skip"]',
        );
        skipBtn?.focus();
      });
    }
  };

  const renderNeoListContent = (compactRows: boolean) => (
    <>
      {visibleLines.length === 0 ? (
        <p className="text-xs text-slate-200">
          {formatEmptyDaySentence(day.date)}
        </p>
      ) : (
        <>
          <ol
            aria-label={BEAT1_LIST_LABEL}
            className={compactRows ? "space-y-0" : "space-y-1.5"}
          >
            {visibleLines.map((line) => (
              <li
                key={line.id}
                className={
                  compactRows
                    ? "flex h-[2.75rem] items-center gap-1.5 overflow-hidden text-xs leading-tight text-slate-100"
                    : "flex items-start gap-1.5 text-xs leading-snug text-slate-100"
                }
              >
                {line.isPotentiallyHazardous ? (
                  <span
                    aria-hidden="true"
                    className={`${compactRows ? "" : "mt-1.5"} inline-block h-2 w-2 shrink-0 rounded-full`}
                    style={{ backgroundColor: SCENE_COLORS.neoHazardousHalo }}
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className={`${compactRows ? "" : "mt-1.5"} inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400`}
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate">
                    <span className="font-medium text-slate-50">
                      {line.name}
                    </span>
                    {line.closestTag && (
                      <span className="ml-1.5 inline-block rounded bg-sky-500/20 px-1 py-px text-[10px] font-medium uppercase tracking-wider text-sky-200">
                        {line.closestTag}
                      </span>
                    )}
                  </div>
                  <span className="block truncate text-[11px] text-slate-300">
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
        </>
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
    </>
  );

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
      <TourControls
        showTourControls={visibility.showTourControls}
        showRestartButton={visibility.showRestartButton}
        nextBright={nextBright}
        nextCue={nextCue}
        nextCueId={nextCueId}
        onSkip={handleSkip}
        onNext={() => controller.stepForward("other")}
        onRestart={handleRestart}
      />

      {/* Visible compressed-view label whenever distances are compressed (or tweening out) during the tour. */}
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

      {/* Beat 1: Desktop (single left card clear of Earth) vs Phone (intro above Earth, 3-row list below Earth). */}
      {visibility.showIntroBlock &&
        (phone ? (
          <>
            <section
              aria-labelledby="tour-beat1-heading"
              data-testid="tour-beat1-intro"
              style={{ top: `${titleBottom + 6}px` }}
              className="pointer-events-auto fixed inset-x-3 z-10 rounded-lg border border-slate-700/80 bg-slate-950/88 px-3 py-2 text-slate-100 backdrop-blur-md"
            >
              <h2
                id="tour-beat1-heading"
                className="text-sm font-semibold tracking-tight text-slate-50"
              >
                {BEAT1_HEADING}
              </h2>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-200">
                {BEAT1_DESCRIPTION}
              </p>
              <p
                data-testid="tour-beat1-lunar-gloss"
                className="mt-1 text-[11px] leading-snug text-slate-300"
              >
                {LUNAR_DISTANCE_GLOSS}
              </p>
            </section>

            <section
              aria-label={BEAT1_LIST_LABEL}
              data-testid="tour-beat1"
              className="pointer-events-auto fixed inset-x-3 bottom-[4.25rem] z-10 flex flex-col overflow-hidden rounded-lg border border-slate-700/80 bg-slate-950/88 px-3 py-2 text-slate-100 backdrop-blur-md"
            >
              {/* Exact 3-row viewport (3 × 2.75rem = 8.25rem) so no row is ever sliced at the bottom edge (B7). */}
              <div
                ref={beat1ScrollRef}
                tabIndex={0}
                aria-label={BEAT1_LIST_LABEL}
                data-testid="tour-beat1-scroll"
                className="max-h-[8.25rem] overflow-y-auto overscroll-contain focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
              >
                {renderNeoListContent(true)}
              </div>
              {beat1CanScrollDown && (
                <div
                  aria-hidden="true"
                  data-testid="tour-beat1-scroll-cue"
                  className="-mx-3 -mb-2 mt-1 border-t border-slate-800/80 bg-slate-950/95 px-3 py-1 text-center text-[11px] font-medium text-sky-200"
                >
                  {BEAT1_SCROLL_MORE_CUE} ↓
                </div>
              )}
            </section>
          </>
        ) : (
          <section
            aria-labelledby="tour-beat1-heading"
            data-testid="tour-beat1"
            style={{ top: `${titleBottom + 12}px` }}
            className="pointer-events-auto fixed left-4 z-10 flex max-h-[calc(100dvh-10rem)] w-[16.5rem] flex-col overflow-hidden rounded-lg border border-slate-700/80 bg-slate-950/88 px-3.5 py-3 text-slate-100 backdrop-blur-md"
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
            <p
              data-testid="tour-beat1-lunar-gloss"
              className="mt-1 text-[11px] leading-snug text-slate-300"
            >
              {LUNAR_DISTANCE_GLOSS}
            </p>

            <div
              ref={beat1ScrollRef}
              tabIndex={0}
              aria-label={BEAT1_LIST_LABEL}
              data-testid="tour-beat1-scroll"
              className="mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-slate-800 pt-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
            >
              {renderNeoListContent(false)}
            </div>

            {beat1CanScrollDown && (
              <div
                aria-hidden="true"
                data-testid="tour-beat1-scroll-cue"
                className="-mx-3.5 -mb-3 mt-1.5 border-t border-slate-800/80 bg-slate-950/95 px-3 py-1 text-center text-[11px] font-medium text-sky-200"
              >
                {BEAT1_SCROLL_MORE_CUE} ↓
              </div>
            )}
          </section>
        ))}

      {/* Beat 4's tour-mode NEO card (keeps caption, rock name/closest, and drawn lines; hides the 4 controls). */}
      {visibility.neoViewCardMode === "tour" && (
        <div className="pointer-events-none fixed inset-x-3 bottom-[4.5rem] z-10 flex justify-center sm:inset-x-4 sm:bottom-[5rem]">
          <NeoViewHud tourMode />
        </div>
      )}

      {/* Ticket 02 fills TourCaptions; mounted here. */}
      <TourCaptions />
    </div>
  );
}
