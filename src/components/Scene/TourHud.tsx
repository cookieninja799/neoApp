"use client";

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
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
  SHORT_DISTANCE_GLOSS,
  SKIP_LABEL,
  TOUR_CONTROLS_LABEL,
  TOUR_REGION_LABEL,
  formatBeat1NeoLine,
  formatMoreNeosLine,
} from "@/lib/scene/copy.tour";
import { defaultDistanceMode } from "@/lib/scene/compressedFit";
import { readModeChoice, stepDistanceMode } from "@/lib/scene/distanceMode";
import { NEO_VIEW_MOVE_SEC } from "@/lib/scene/neoView";
import { neoViewControl, type NeoViewControl } from "@/lib/scene/neoViewControl";
import { browserSessionStorage } from "@/lib/scene/opening";
import {
  INITIAL_SCENE_STATE,
  sceneStore,
  type SceneState,
  type SceneStore,
} from "@/lib/scene/sceneState";
import { compareNeosByMissDistanceThenId } from "@/lib/scene/space";
import {
  tourController as sharedTourController,
  type TourController,
  type TourState,
} from "@/lib/scene/tourController";
import { planTour } from "@/lib/scene/tourPlan";
import { tourVisibility } from "@/lib/scene/tourVisibility";
import { sceneController, type TrackController } from "@/lib/scene/trackController";
import { useSceneTier } from "@/lib/scene/useSceneTier";
import { useTourState } from "@/lib/scene/useTourState";
import { SCENE_COLORS } from "./constants";
import { NeoViewHud } from "./NeoViewHud";
import { usePhoneLayout as useSharedPhoneLayout, useTitleCardBottom } from "./SceneHud";
import { TourCaptions } from "./TourCaptions";
import { attachTourListeners, canScrollInDirection } from "./tourListeners";

const PHONE_BEAT1_MAX_NEOS = 10;
/** Beat 1's list on a phone opens on this many whole rows; the rest is behind its scroll. */
const PHONE_BEAT1_WHOLE_ROWS = 3;

export interface DistanceModeTweenPlan {
  readonly targetMode: 0 | 1;
  /** Seconds to wait before the layout starts to move (a NEO view's leave move is still flying). */
  readonly delaySec: number;
  /** False when there is nothing to ease: already there, or cut under reduced motion. */
  readonly active: boolean;
}

/**
 * The distance mode free exploration settles in, which is what `DistanceModeControl` sets when it
 * mounts: the visitor's own choice this session, else the tier's default. The tour's exit eases
 * to this same value, so the control mounting afterwards changes nothing.
 */
export function tourExitMode(phone: boolean): 0 | 1 {
  return (
    readModeChoice(browserSessionStorage()) ??
    defaultDistanceMode({ phone, reducedMotion: false })
  );
}

/**
 * Applies one tour transition (a beat, or `ended`) to the existing store and controllers, and
 * returns how the layout gets there. It never sets `distanceMode` itself except under reduced
 * motion (a cut): the caller eases it (`createTourDistanceTween`).
 */
export function applyTourTransition(input: {
  readonly tour: TourState;
  readonly phone: boolean;
  readonly reducedMotion: boolean;
  readonly store: SceneStore;
  readonly trackCtrl: TrackController;
  readonly neoCtrl: NeoViewControl;
  /** Where free exploration settles (`tourExitMode`); the tier's default when left out. */
  readonly exitMode?: 0 | 1;
  /** What is left of an earlier step's wait for a NEO view's leave move (the tween's). */
  readonly leaveDelayRemainingSec?: number;
}): DistanceModeTweenPlan {
  const { tour, phone, reducedMotion, store, trackCtrl, neoCtrl } = input;
  const defaultMode: 0 | 1 = phone ? 1 : 0;
  const exitMode = input.exitMode ?? defaultMode;
  const overviewStopId = tour.hasNeos ? "today" : "moon";
  const wasInNeoView = store.getState().neoViewTarget !== null;

  /**
   * `leftNeoView`: this step takes the camera out of a NEO view. `NeoViewLayer`'s leave move
   * then flies for `NEO_VIEW_MOVE_SEC` toward the true layout's pose, so compressing waits for
   * it (and for what is left of an earlier step's wait, when a step lands on top of one).
   */
  const planMode = (mode: 0 | 1, leftNeoView: boolean): DistanceModeTweenPlan => {
    if (reducedMotion) {
      store.setDistanceMode(mode);
      return { targetMode: mode, delaySec: 0, active: false };
    }
    const delaySec =
      mode === 1
        ? Math.max(leftNeoView ? NEO_VIEW_MOVE_SEC : 0, input.leaveDelayRemainingSec ?? 0)
        : 0;
    const needsTween =
      delaySec > 0 || Math.abs(store.getState().distanceMode - mode) > 1e-4;
    return { targetMode: mode, delaySec, active: needsTween };
  };

  const leaveNeoView = (): boolean => {
    if (wasInNeoView) store.setNeoViewTarget(null);
    return wasInNeoView;
  };

  if (tour.phase === "ended") {
    if (tour.endedKeepingNeoView && wasInNeoView) {
      // The visitor asked for this view ("View from here", a double tap): the tour ends and the
      // view stays, with its camera. Nothing eases to Today, and no tour move runs under it.
      trackCtrl.cancelTourMove();
      return planMode(exitMode, false);
    }
    const left = leaveNeoView();
    trackCtrl.easeToStop(overviewStopId);
    return planMode(exitMode, left);
  }

  const beat = tour.beat;
  if (!beat) return planMode(defaultMode, false);
  const beatMode: 0 | 1 = beat.layout === "compressed" ? 1 : 0;
  const beatStopId =
    beat.cameraTarget.kind === "stop" ? beat.cameraTarget.stopKind : overviewStopId;

  switch (beat.id) {
    case "intro": {
      leaveNeoView();
      trackCtrl.easeToStop("earth", { tourOwned: true });
      return planMode(0, false);
    }
    case "pullback": {
      const left = leaveNeoView();
      trackCtrl.pullback({
        durationSec: beat.durationSec > 0 ? beat.durationSec : undefined,
        stopId: beatStopId,
        tourOwned: true,
        fromEarth: true,
      });
      return planMode(beatMode, left);
    }
    case "light": {
      const left = leaveNeoView();
      trackCtrl.easeToStop(beatStopId, { tourOwned: true });
      return planMode(beatMode, left);
    }
    case "rock": {
      if (beat.cameraTarget.kind === "neo") neoCtrl.enter(beat.cameraTarget.neoId);
      return planMode(0, false);
    }
    case "handover": {
      const left = leaveNeoView();
      trackCtrl.easeToStop(overviewStopId, { tourOwned: true });
      return planMode(defaultMode, left);
    }
  }
}

export interface TourDistanceTween {
  /** Take a new plan; an inactive one stops the tween where it is. */
  start(plan: DistanceModeTweenPlan): void;
  /** Advance by `deltaSec`: wait out the delay, then move `distanceMode` toward the target. */
  step(deltaSec: number, reducedMotion: boolean): void;
  /** True until the target is reached. */
  isActive(): boolean;
  /** Seconds still to wait before a compress starts (0 when not waiting). */
  delayRemainingSec(): number;
}

/**
 * Eases the Scene state's `distanceMode` for the tour: each beat's layout, and the exit to free
 * exploration. While the tour runs (and until its exit has landed) `DistanceModeControl` is not
 * mounted, so this is the only thing moving the layout.
 */
export function createTourDistanceTween(store: SceneStore): TourDistanceTween {
  let target: 0 | 1 | null = null;
  let delaySec = 0;
  // A NEO view can also be left by something that is not a step of the tour: at beat 4 a
  // finger's drag reaches the view's own layer and leaves it before the same swipe steps the
  // tour back. Its leave move is watched here, so that step still waits for what is left of it.
  let viewTarget = store.getState().neoViewTarget;
  let leaveMoveSec = 0;
  const watchNeoView = () => {
    const next = store.getState().neoViewTarget;
    if (viewTarget !== null && next === null) leaveMoveSec = NEO_VIEW_MOVE_SEC;
    viewTarget = next;
  };
  return {
    start(plan) {
      target = plan.active ? plan.targetMode : null;
      delaySec = plan.active ? plan.delaySec : 0;
    },
    step(deltaSec, reducedMotion) {
      watchNeoView();
      if (!Number.isFinite(deltaSec) || deltaSec <= 0) return;
      leaveMoveSec = Math.max(0, leaveMoveSec - deltaSec);
      if (target === null) return;
      if (delaySec > 0) {
        delaySec = Math.max(0, delaySec - deltaSec);
        return;
      }
      const current = store.getState().distanceMode;
      const next = stepDistanceMode(current, target, deltaSec, { reducedMotion });
      if (next !== current) store.setDistanceMode(next);
      if (Math.abs(next - target) <= 1e-4) target = null;
    },
    isActive: () => target !== null,
    delayRemainingSec: () => {
      watchNeoView();
      return Math.max(target === 1 ? delaySec : 0, leaveMoveSec);
    },
  };
}

/**
 * Ends the tour when the visitor asks for a view from a NEO during beats 1 to 3 ("View from
 * here" in the NEO panel, a double tap on a NEO): the tour ends at its beat and the view they
 * asked for stays (`skip({ keepNeoView })`). Beat 4's own view, which the tour enters itself, is
 * not one of these. Runs in the store's own notification, before React renders, so no render
 * sees a running tour with a view it did not start. Returns the unsubscribe.
 */
export function bindTourToNeoView(
  controller: TourController,
  store: SceneStore,
): () => void {
  let previous = store.getState().neoViewTarget;
  return store.subscribe(() => {
    const next = store.getState().neoViewTarget;
    if (next === previous) return;
    const before = previous;
    previous = next;
    if (before !== null || next === null) return;
    const tour = controller.getState();
    if (tour.phase === "ended" || tour.beat?.id === "rock") return;
    controller.skip({ keepNeoView: true });
  });
}

/** One primitive read from the Scene state: re-renders only when that value changes. */
function useSceneValue<T extends string | number | boolean | null>(
  select: (state: SceneState) => T,
): T {
  return useSyncExternalStore(
    sceneStore.subscribe,
    () => select(sceneStore.getState()),
    () => select(INITIAL_SCENE_STATE),
  );
}

const selectTrackReady = (state: SceneState) => state.track !== null;
const selectCompressedNow = (state: SceneState) => state.distanceMode > 0.01;

/** Focus a tour button once it is on screen (the one just pressed has removed itself). */
function focusWhenShown(testId: string): void {
  if (typeof window === "undefined") return;
  window.requestAnimationFrame(() => {
    document.querySelector<HTMLElement>(`[data-testid="${testId}"]`)?.focus();
  });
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
  /** Optional controller override for tests. */
  controller?: TourController;
  /** Optional phone-layout override for tests. */
  forcePhone?: boolean;
}

/**
 * The guided tour's host (ticket 01): beat 1's block, Skip, Next and "Start the tour again", the
 * polite live region, and the part that applies each beat to the existing controllers.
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
  const phoneTier = phone || tier.phone;
  const titleBottom = useTitleCardBottom();
  const tour = useTourState(controller);
  // Two yes-or-no reads, not the whole Scene state: the track position changes every frame of a
  // move, and the tour's HUD has nothing to redraw for it.
  const trackReady = useSceneValue(selectTrackReady);
  const compressedNow = useSceneValue(selectCompressedNow);
  const nextCueId = useId();

  const trackReadyRef = useRef(trackReady);
  useEffect(() => {
    trackReadyRef.current = trackReady;
  }, [trackReady]);

  const overlayOpenRef = useRef(overlayOpen);
  useEffect(() => {
    overlayOpenRef.current = overlayOpen;
  }, [overlayOpen]);

  const reducedMotionRef = useRef(tier.reducedMotion);
  useEffect(() => {
    reducedMotionRef.current = tier.reducedMotion;
  }, [tier.reducedMotion]);

  const [distanceTween] = useState(() => createTourDistanceTween(sceneStore));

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
      phone: phoneTier,
      reducedMotion: tier.reducedMotion,
      viewport,
    });
    controller.setPlan(plan);
  }, [controller, day.neos, phoneTier, tier.reducedMotion, viewport]);

  // Hold the tour whenever a NEO panel or the list drawer opens over it, and resume on close.
  const prevOverlayRef = useRef(overlayOpen);
  useEffect(() => {
    if (overlayOpen && !prevOverlayRef.current) {
      controller.panelOpened();
      sceneController.pauseTourMove();
    } else if (!overlayOpen && prevOverlayRef.current) {
      controller.panelClosed();
      // A tour that ended while the panel was open has no move to pick up again.
      if (controller.getState().phase !== "ended") sceneController.resumeTourMove();
    }
    prevOverlayRef.current = overlayOpen;
  }, [controller, overlayOpen]);

  // "View from here" or a double tap during beats 1 to 3 ends the tour and keeps that view.
  useEffect(() => bindTourToNeoView(controller, sceneStore), [controller]);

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

  // Beat 1's list: whether more is below the fold, and on a phone how tall three whole rows are.
  const beat1ScrollRef = useRef<HTMLDivElement>(null);
  const [beat1CanScrollDown, setBeat1CanScrollDown] = useState(false);
  const [phoneRowsHeightPx, setPhoneRowsHeightPx] = useState<number | null>(null);
  const showingBeat1 = tour.phase !== "ended" && tour.beat?.id === "intro";
  useEffect(() => {
    const el = beat1ScrollRef.current;
    if (!showingBeat1 || !el) return;
    const list = el.querySelector("ol");
    const check = () => {
      // A size line that wraps makes its row taller: the list still opens on whole rows.
      const rows = list?.children;
      const first = rows?.[0] as HTMLElement | undefined;
      const fourth = rows?.[PHONE_BEAT1_WHOLE_ROWS] as HTMLElement | undefined;
      setPhoneRowsHeightPx(first && fourth ? fourth.offsetTop - first.offsetTop : null);
      setBeat1CanScrollDown(canScrollInDirection(el, 1));
    };
    check();
    const observer = new ResizeObserver(check);
    observer.observe(el);
    if (list) observer.observe(list);
    el.addEventListener("scroll", check, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", check);
    };
  }, [showingBeat1, day.neos.length, phone, viewport.height]);

  // The tour's clock: timed beats, the first step by itself once Earth is ready, and the layout
  // tween (each beat's, and the exit's until it has landed).
  const appliedSeqRef = useRef(-1);
  useEffect(() => {
    if (tour.phase === "held") return;
    if (tour.phase === "ended" && !tour.exitSettling) return;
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
          if (controller.getState().phase !== "ended" && trackReadyRef.current) {
            controller.tick(deltaSec, { pageVisible: true });
          }
          distanceTween.step(deltaSec, reducedMotionRef.current);
          const state = controller.getState();
          if (
            state.phase === "ended" &&
            state.exitSettling &&
            appliedSeqRef.current === state.stepSeq &&
            !distanceTween.isActive()
          ) {
            controller.exitSettled();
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
  }, [controller, distanceTween, tour.phase, tour.exitSettling]);

  // Apply each beat transition to the existing track, distance-mode, and NEO-view controllers.
  useEffect(() => {
    if (!trackReady) return;
    if (tour.stepSeq === appliedSeqRef.current) return;
    appliedSeqRef.current = tour.stepSeq;
    if (tour.stepSeq === 0 && tour.beat?.id === "intro") {
      // The page load: the camera already opened on Earth; only the layout is put to true.
      distanceTween.start({ targetMode: 0, delaySec: 0, active: true });
      return;
    }
    distanceTween.start(
      applyTourTransition({
        tour,
        phone: phoneTier,
        reducedMotion: reducedMotionRef.current,
        store: sceneStore,
        trackCtrl: sceneController,
        neoCtrl: neoViewControl,
        exitMode: tourExitMode(phoneTier),
        leaveDelayRemainingSec: distanceTween.delayRemainingSec(),
      }),
    );
  }, [distanceTween, phoneTier, tour, trackReady]);

  // The keys, the wheel and the swipes: attached once, before the Scene's own listeners (the
  // canvas is loaded later), so an input the tour takes never reaches them.
  useEffect(
    () =>
      attachTourListeners(window, {
        controller,
        isOverlayOpen: () => overlayOpenRef.current,
        activeElement: () => document.activeElement,
      }),
    [controller],
  );

  const visibility = tourVisibility({
    phase: tour.phase,
    beatId: tour.beat?.id ?? null,
    labelException: tour.beat?.labelException ?? "none",
    layout: tour.beat?.layout,
    layoutLabeled: tour.beat?.layoutLabeled,
    distanceMode: compressedNow ? 1 : 0,
    phone,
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

  // Skip, Next at the last beat and "Start the tour again" each remove the button that was
  // pressed: the focus goes to the control that takes its place, not to the page.
  const handleSkip = () => {
    controller.skip();
    focusWhenShown("tour-restart");
  };
  const handleNext = () => {
    controller.stepForward("other");
    if (controller.getState().phase === "ended") focusWhenShown("tour-restart");
  };
  const handleRestart = () => {
    controller.restart();
    focusWhenShown("tour-skip");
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
              // A row is as tall as its words need: the name and the size line wrap, and are
              // never cut (ticket item 4: the size whole, as the NEO panel words it, tagged NASA).
              <li
                key={line.id}
                className={
                  compactRows
                    ? "flex min-h-[2.75rem] items-center gap-1.5 py-1 text-xs leading-tight text-slate-100"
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
                  <div>
                    <span className="font-medium text-slate-50">
                      {line.name}
                    </span>
                    {line.closestTag && (
                      <span className="ml-1.5 inline-block rounded bg-sky-500/20 px-1 py-px text-[10px] font-medium uppercase tracking-wider text-sky-200">
                        {line.closestTag}
                      </span>
                    )}
                  </div>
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
        onNext={handleNext}
        onRestart={handleRestart}
      />

      {/* Under the title card: that the picture is compressed whenever it is (or is still easing
          out), and on a phone what "LD" on the name pills means while they show. */}
      {(visibility.showCompressedLabel || visibility.showShortDistanceGloss) && (
        <div
          style={{ top: `${titleBottom + 8}px` }}
          className="pointer-events-none fixed inset-x-3 z-20 flex flex-col items-start gap-1 sm:inset-x-4"
        >
          {visibility.showCompressedLabel && (
            <p
              role="status"
              data-testid="tour-compressed-label"
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700/80 bg-slate-950/85 px-2.5 py-1 text-xs font-medium text-slate-200 backdrop-blur-md"
            >
              <span>{COMPRESSED_LEGEND}</span>
              <span className="rounded border border-slate-600 bg-slate-900 px-1 py-px text-[10px] font-medium uppercase tracking-wide text-slate-200">
                drawn
              </span>
            </p>
          )}
          {visibility.showShortDistanceGloss && (
            <p
              data-testid="tour-short-distance-gloss"
              className="rounded-md border border-slate-700/80 bg-slate-950/85 px-2.5 py-1 text-[11px] leading-snug text-slate-200 backdrop-blur-md"
            >
              {SHORT_DISTANCE_GLOSS}
            </p>
          )}
        </div>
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
              {/* Opens on three whole rows, so none is sliced by the bottom edge: 8.25 rem is three
                  one-line rows, and the measured height takes over when a size line wraps. */}
              <div
                ref={beat1ScrollRef}
                tabIndex={0}
                aria-label={BEAT1_LIST_LABEL}
                data-testid="tour-beat1-scroll"
                style={
                  phoneRowsHeightPx !== null ? { maxHeight: `${phoneRowsHeightPx}px` } : undefined
                }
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
