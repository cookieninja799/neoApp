"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { formatEmptyDaySentence } from "@/lib/neo/format";
import type { NeoDay } from "@/lib/neo/types";
import {
  BEAT1_DESCRIPTION,
  BEAT1_HEADING,
  BEAT1_LIST_LABEL,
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
import { TourCaptions } from "./TourCaptions";

const PHONE_BEAT1_MAX_NEOS = 10;
const SWIPE_THRESHOLD_PX = 24;
const SWIPE_VERTICAL_RATIO = 1.2;
const TITLE_CARD_SELECTOR = "[data-title-card]";
const TITLE_CARD_FALLBACK_BOTTOM = 96;
const PHONE_LAYOUT_QUERY = "(max-width: 639.98px)";
const OWN_SPACE_SELECTOR =
  'button, a[href], summary, select, textarea, input:not([type="range"]), [role="button"], [contenteditable="true"]';
const MODIFIER_ONLY_KEYS = new Set(["Shift", "Control", "Alt", "Meta"]);

function isEditable(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement ||
      (target instanceof HTMLInputElement && target.type !== "range"))
  );
}

/** Button callbacks for Next, Skip, and Start the tour again (exported for tests). */
export function createTourButtonHandlers(controller: TourController) {
  return {
    onNext: () => controller.stepForward("other"),
    onSkip: () => controller.skip(),
    onRestart: () => controller.restart(),
  };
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

function subscribePhoneLayout(listener: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mql = window.matchMedia(PHONE_LAYOUT_QUERY);
  mql.addEventListener("change", listener);
  return () => mql.removeEventListener("change", listener);
}

function readPhoneLayout(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia(PHONE_LAYOUT_QUERY).matches
  );
}

function usePhoneLayout(forcePhone?: boolean): boolean {
  const matched = useSyncExternalStore(
    subscribePhoneLayout,
    readPhoneLayout,
    () => false,
  );
  return forcePhone ?? matched;
}

function useTitleCardBottom(): number {
  const [bottom, setBottom] = useState(TITLE_CARD_FALLBACK_BOTTOM);
  useEffect(() => {
    const card = document.querySelector(TITLE_CARD_SELECTOR);
    if (!card) return;
    const read = () => setBottom(Math.ceil(card.getBoundingClientRect().bottom));
    read();
    const observer = new ResizeObserver(read);
    observer.observe(card);
    window.addEventListener("resize", read);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", read);
    };
  }, []);
  return bottom;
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
 * - drives the tour clock (beat timers and the one 5-second auto-step on page load);
 * - owns scroll, vertical touch swipe, Space, arrows, Page Up/Down, and Esc while running;
 * - renders Skip and Next on the bottom edge (first in tab order after the title card),
 *   beat 1's "What are NEOs?" block beside Earth (under Earth on a phone), the polite live
 *   region, `TourCaptions` (ticket 02), beat 4's caption-only NEO card, and "Start the tour
 *   again" once the tour has ended.
 */
export function TourHud({
  day,
  overlayOpen,
  controller = sharedTourController,
  forcePhone,
}: TourHudProps) {
  const tier = useSceneTier();
  const phone = usePhoneLayout(forcePhone);
  const titleBottom = useTitleCardBottom();
  const tour = useTourState(controller);
  const { track } = useSceneState();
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

  // Drive the tour's clock (timed beats + the one 5-second auto-step from beat 1).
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
          controller.tick(deltaSec, { pageVisible: true });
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
    // Initial load at beat 1 (stepSeq === 0): TrackLayer's `open()` already placed camera at Earth.
    if (tour.stepSeq === 0 && tour.beat?.id === "intro") {
      appliedSeqRef.current = 0;
      return;
    }
    appliedSeqRef.current = tour.stepSeq;

    const defaultMode = phone || tier.phone ? 1 : 0;
    const overviewStopId = tour.hasNeos ? "today" : "moon";

    if (tour.phase === "ended") {
      if (sceneStore.getState().neoViewTarget !== null) {
        sceneStore.setNeoViewTarget(null);
      }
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
        sceneStore.setDistanceMode(0);
        sceneController.easeToStop("earth", { tourOwned: true });
        break;
      }
      case "pullback": {
        if (sceneStore.getState().neoViewTarget !== null) {
          sceneStore.setNeoViewTarget(null);
        }
        sceneStore.setDistanceMode(beat.layout === "compressed" ? 1 : 0);
        const earthStop = track.trackStops.find((s) => s.kind === "earth");
        if (
          earthStop &&
          sceneStore.getState().trackPosition > earthStop.trackPosition + 0.05
        ) {
          sceneController.setPosition(earthStop.trackPosition);
        }
        sceneController.pullback({
          durationSec: beat.durationSec > 0 ? beat.durationSec : undefined,
          stopId:
            beat.cameraTarget.kind === "stop"
              ? beat.cameraTarget.stopKind
              : overviewStopId,
          tourOwned: true,
        });
        break;
      }
      case "light": {
        if (sceneStore.getState().neoViewTarget !== null) {
          sceneStore.setNeoViewTarget(null);
        }
        sceneStore.setDistanceMode(beat.layout === "compressed" ? 1 : 0);
        sceneController.easeToStop(
          beat.cameraTarget.kind === "stop"
            ? beat.cameraTarget.stopKind
            : overviewStopId,
          { tourOwned: true },
        );
        break;
      }
      case "rock": {
        sceneStore.setDistanceMode(0);
        if (beat.cameraTarget.kind === "neo") {
          neoViewControl.enter(beat.cameraTarget.neoId);
        }
        break;
      }
      case "handover": {
        if (sceneStore.getState().neoViewTarget !== null) {
          sceneStore.setNeoViewTarget(null);
        }
        sceneStore.setDistanceMode(defaultMode);
        sceneController.easeToStop(overviewStopId, { tourOwned: true });
        break;
      }
    }
  }, [controller, phone, tier.phone, tour.beat, tour.hasNeos, tour.phase, tour.stepSeq, track]);

  // Input listeners while the tour is running (capture phase on window so TrackLayer/SceneHud stay untouched).
  useEffect(() => {
    const touches = new Map<number, { startX: number; startY: number; x: number; y: number }>();
    let activeSwipePointer: number | null = null;
    let swipeConsumed = false;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (MODIFIER_ONLY_KEYS.has(event.key)) return;

      const phase = controller.getState().phase;
      if (phase === "ended") return;

      // Any key (Tab included) cancels the first step by itself.
      controller.visitorInput();

      if (event.key === "Tab") return;

      if (event.key === "Escape") {
        if (tourInputOwner(phase, "key-escape", { overlayOpen }) === "tour") {
          event.preventDefault();
          event.stopPropagation();
          controller.skip();
        }
        return;
      }

      if (isEditable(event.target)) return;

      if (event.key === "[" || event.key === "]") {
        if (tourInputOwner(phase, "key-bracket") === "none") {
          event.stopPropagation();
        }
        return;
      }

      if (event.key === "Home" || event.key === "End") {
        if (tourInputOwner(phase, "key-home-end") === "none") {
          event.stopPropagation();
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
          event.stopPropagation();
          controller.stepForward("other");
        }
        return;
      }

      if (event.key === "ArrowDown" || event.key === "ArrowRight") {
        if (tourInputOwner(phase, "key-arrow") === "tour") {
          event.preventDefault();
          event.stopPropagation();
          controller.stepForward("other");
        }
        return;
      }

      if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
        if (tourInputOwner(phase, "key-arrow") === "tour") {
          event.preventDefault();
          event.stopPropagation();
          controller.stepBack("other");
        }
        return;
      }

      if (event.key === "PageDown") {
        if (tourInputOwner(phase, "key-page") === "tour") {
          event.preventDefault();
          event.stopPropagation();
          controller.stepForward("other");
        }
        return;
      }

      if (event.key === "PageUp") {
        if (tourInputOwner(phase, "key-page") === "tour") {
          event.preventDefault();
          event.stopPropagation();
          controller.stepBack("other");
        }
      }
    };

    const onWheel = (event: WheelEvent) => {
      const phase = controller.getState().phase;
      if (phase === "ended") return;
      controller.visitorInput();

      // Pinch (ctrl + wheel) does nothing during the tour.
      if (event.ctrlKey) {
        if (tourInputOwner(phase, "pinch") === "none") {
          event.preventDefault();
          event.stopPropagation();
        }
        return;
      }

      if (phase === "held") return;

      if (tourInputOwner(phase, "wheel") === "tour") {
        event.preventDefault();
        event.stopPropagation();
        if (event.deltaY > 0) {
          controller.stepForward("scroll");
        } else if (event.deltaY < 0) {
          controller.stepBack("scroll");
        }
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
          // Pinch does nothing during the tour: keep TrackLayer from seeing it.
          activeSwipePointer = null;
          swipeConsumed = false;
          event.stopPropagation();
        } else if (phase !== "held") {
          activeSwipePointer = event.pointerId;
          swipeConsumed = false;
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
        event.stopPropagation();
        return;
      }

      if (activeSwipePointer !== event.pointerId) return;
      const dx = entry.x - entry.startX;
      const dy = entry.y - entry.startY;
      if (Math.hypot(dx, dy) < SWIPE_THRESHOLD_PX) return;

      // Cutter reading: mostly vertical one-finger touch is a swipe and steps the tour;
      // mostly horizontal turns the camera.
      if (Math.abs(dy) > Math.abs(dx) * SWIPE_VERTICAL_RATIO) {
        event.stopPropagation();
        if (!swipeConsumed && tourInputOwner(phase, "swipe") === "tour") {
          swipeConsumed = true;
          if (dy < 0) {
            controller.stepForward("scroll");
          } else {
            controller.stepBack("scroll");
          }
        }
      } else {
        activeSwipePointer = null;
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
  }, [controller, overlayOpen]);

  const visibility = tourVisibility({
    phase: tour.phase,
    beatId: tour.beat?.id ?? null,
    labelException: tour.beat?.labelException ?? "none",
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
  const handlers = createTourButtonHandlers(controller);
  const nextCue = phone ? NEXT_CUE_PHONE : NEXT_CUE_DESKTOP;
  const nextBright = tour.phase === "waiting";
  const liveMessage =
    tour.beat?.id === "intro" ? `${BEAT1_HEADING} ${BEAT1_DESCRIPTION}` : "";

  return (
    <div
      data-testid="tour-hud"
      data-tour-phase={tour.phase}
      data-tour-beat={tour.beat?.id ?? "ended"}
      aria-label={TOUR_REGION_LABEL}
    >
      {/* Polite live region: reads beat 1's text once when shown. */}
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
            onClick={handlers.onSkip}
            className="pointer-events-auto inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-slate-600/80 bg-slate-950/85 px-4 py-2 text-xs font-medium text-slate-200 backdrop-blur-md transition-colors hover:border-slate-400 hover:bg-slate-900 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 sm:text-sm"
          >
            {SKIP_LABEL}
          </button>
          <button
            type="button"
            data-testid="tour-next"
            data-next-state={nextBright ? "ready" : "playing"}
            onClick={handlers.onNext}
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

      {/* Beat 1: "What are NEOs?" beside Earth on desktop, under Earth's disc on a phone. */}
      {visibility.showIntroBlock && (
        <section
          aria-labelledby="tour-beat1-heading"
          data-testid="tour-beat1"
          style={phone ? undefined : { top: `${titleBottom + 12}px` }}
          className={
            phone
              ? "pointer-events-auto fixed inset-x-3 bottom-[4.25rem] z-10 max-h-[12rem] overflow-y-auto rounded-lg border border-slate-700/80 bg-slate-950/88 px-3.5 py-2.5 text-slate-100 backdrop-blur-md"
              : "pointer-events-auto fixed left-4 z-10 max-h-[calc(100dvh-10rem)] w-[16.5rem] overflow-y-auto rounded-lg border border-slate-700/80 bg-slate-950/88 px-3.5 py-3 text-slate-100 backdrop-blur-md"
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
            <p className="mt-2.5 border-t border-slate-800 pt-2 text-xs text-slate-200">
              {formatEmptyDaySentence(day.date)}
            </p>
          ) : (
            <div className="mt-2.5 border-t border-slate-800 pt-2">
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

          <div className="mt-2.5 border-t border-slate-800 pt-2">
            <a
              href={MORE_ABOUT_NEOS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block rounded text-xs font-medium text-sky-300 underline underline-offset-2 hover:text-sky-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
            >
              {MORE_ABOUT_NEOS_LABEL}
            </a>
          </div>
        </section>
      )}

      {/* Beat 4's caption-only NEO card while the tour runs. */}
      {visibility.neoViewCardMode === "tour-caption" && (
        <div className="pointer-events-none fixed inset-x-3 bottom-[4.5rem] z-10 flex justify-center sm:inset-x-4 sm:bottom-[5rem]">
          <NeoViewHud tourCaptionOnly />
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
            onClick={handlers.onRestart}
            className="pointer-events-auto inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-950/85 px-3.5 py-2 text-xs font-medium text-slate-200 backdrop-blur-md transition-colors hover:border-slate-500 hover:bg-slate-900 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
          >
            {RESTART_TOUR_LABEL}
          </button>
        </div>
      )}
    </div>
  );
}
