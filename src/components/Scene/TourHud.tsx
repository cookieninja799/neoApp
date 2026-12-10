"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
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
  POTENTIALLY_HAZARDOUS_NOTE,
  TOUR_REGION_LABEL,
  formatBeat1NeoLine,
  formatMoreNeosLine,
} from "@/lib/scene/copy.tour";
import { defaultDistanceMode, effectiveLayout } from "@/lib/scene/compressedFit";
import { readModeChoice, stepDistanceMode } from "@/lib/scene/distanceMode";
import { NEO_VIEW_MOVE_SEC } from "@/lib/scene/neoView";
import { neoViewControl, type NeoViewControl } from "@/lib/scene/neoViewControl";
import { browserSessionStorage } from "@/lib/scene/opening";
import { sceneStore, type SceneStore } from "@/lib/scene/sceneState";
import { compareNeosByMissDistanceThenId } from "@/lib/scene/space";
import type { CameraTrack } from "@/lib/scene/track";
import {
  tourController as sharedTourController,
  type TourController,
  type TourState,
} from "@/lib/scene/tourController";
import { rulerController } from "@/lib/scene/rulerController";
import { planTour } from "@/lib/scene/tourPlan";
import { tourVisibility } from "@/lib/scene/tourVisibility";
import { sceneController, type TrackController } from "@/lib/scene/trackController";
import { useSceneTier } from "@/lib/scene/useSceneTier";
import { useTourState } from "@/lib/scene/useTourState";
import { SCENE_COLORS } from "./constants";
import { NeoViewHud } from "./NeoViewHud";
import { usePhoneLayout as useSharedPhoneLayout, useTitleCardBottom } from "./SceneHud";
import { TourCaptions } from "./TourCaptions";
import { TourControls } from "./TourControls";
import { attachTourInput, canScrollInDirection } from "./tourInputListeners";

const PHONE_BEAT1_MAX_NEOS = 10;
/** Whole rows beat 1's list shows on a phone's first frame, none sliced (fix-gt01-2 order 7). */
const PHONE_BEAT1_VISIBLE_ROWS = 3;
/** The drawn layout counts as compressed above this share (the label shows, beat 1 waits). */
const DRAWN_COMPRESSED_THRESHOLD = 0.01;

export interface DistanceModeTweenPlan {
  readonly targetMode: 0 | 1;
  /** Seconds to wait before tweening (`NEO_VIEW_MOVE_SEC` while a NEO view's leave move runs). */
  readonly delaySec: number;
  /** True when the layout still has to move (or wait) to reach `targetMode`. */
  readonly active: boolean;
}

/**
 * Pure transition applier: drives the existing `store`, `trackCtrl`, and `neoCtrl` for a tour
 * beat or `ended` state, and returns the distance-mode tween plan (never snapping on Skip or
 * beat changes unless `reducedMotion` is true). Exported so unit tests verify Skip's Scene state.
 *
 * - `exitMode` is free exploration's layout: the visitor's choice this session, else the tier's
 *   default; the Distances control opens on it, so the tour ends on it.
 * - Compressing while a NEO view's leave move runs waits for that move (`NEO_VIEW_MOVE_SEC`),
 *   on every path that leaves a view toward a compressed layout.
 * - An end that keeps a NEO view the visitor asked for leaves the view and its camera alone.
 */
export function applyTourTransition(input: {
  readonly tour: TourState;
  readonly phone: boolean;
  readonly reducedMotion: boolean;
  readonly exitMode: 0 | 1;
  readonly store: SceneStore;
  readonly trackCtrl: TrackController;
  readonly neoCtrl: NeoViewControl;
}): DistanceModeTweenPlan {
  const { tour, reducedMotion, exitMode, store, trackCtrl, neoCtrl } = input;
  const overviewStopId = tour.hasNeos ? "today" : "moon";
  const wasInNeoView = store.getState().neoViewTarget !== null;

  const leaveNeoView = () => {
    if (wasInNeoView) store.setNeoViewTarget(null);
  };
  const leaveDelay = (mode: 0 | 1): number =>
    !reducedMotion && wasInNeoView && mode === 1 ? NEO_VIEW_MOVE_SEC : 0;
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
    if (tour.keepsNeoView) {
      // The visitor asked for this view: stop the tour's own move, keep the view and its camera.
      trackCtrl.cancelTourMove();
      return planMode(exitMode, 0);
    }
    leaveNeoView();
    trackCtrl.easeToStop(overviewStopId);
    return planMode(exitMode, leaveDelay(exitMode));
  }

  const beat = tour.beat;
  if (!beat) {
    return planMode(exitMode, 0);
  }
  const stopFor = (fallback: string): string =>
    beat.cameraTarget.kind === "stop" ? beat.cameraTarget.stopKind : fallback;
  const beatMode: 0 | 1 = beat.layout === "compressed" ? 1 : 0;

  switch (beat.id) {
    case "intro": {
      leaveNeoView();
      trackCtrl.easeToStop("earth", { tourOwned: true });
      return planMode(0, 0);
    }
    case "pullback": {
      leaveNeoView();
      trackCtrl.pullback({
        durationSec: beat.durationSec > 0 ? beat.durationSec : undefined,
        stopId: stopFor(overviewStopId),
        tourOwned: true,
        fromEarth: true,
      });
      return planMode(beatMode, leaveDelay(beatMode));
    }
    case "light": {
      leaveNeoView();
      trackCtrl.easeToStop(stopFor(overviewStopId), { tourOwned: true });
      return planMode(beatMode, leaveDelay(beatMode));
    }
    case "rock": {
      if (beat.cameraTarget.kind === "neo") {
        neoCtrl.enter(beat.cameraTarget.neoId);
      }
      return planMode(0, 0);
    }
    case "handover": {
      leaveNeoView();
      trackCtrl.easeToStop(overviewStopId, { tourOwned: true });
      return planMode(exitMode, leaveDelay(exitMode));
    }
  }
}

/**
 * Whether beat 3's framing has settled, so the light may leave Earth with the camera still for the
 * whole run (guided-tour 04): the camera at the beat's stop and the layout at the beat's.
 */
export function lightFramingSettled(input: {
  readonly tween: LayoutTween;
  readonly trackPosition: number;
  readonly stopPosition: number | null;
  readonly distanceMode: number;
  readonly beatMode: 0 | 1;
}): boolean {
  return (
    input.tween.targetMode === null &&
    input.stopPosition !== null &&
    Math.abs(input.trackPosition - input.stopPosition) <= 1e-6 &&
    Math.abs(input.distanceMode - input.beatMode) <= 1e-4
  );
}

/** The layout tween between beats and into free exploration: a target and a wait before it. */
export interface LayoutTween {
  readonly targetMode: 0 | 1 | null;
  readonly delayRemainingSec: number;
}

export const IDLE_LAYOUT_TWEEN: LayoutTween = { targetMode: null, delayRemainingSec: 0 };

/**
 * The tween after a new transition's plan. A wait still running toward the compressed layout is
 * kept (Skip during beat 5's wait, a step during beat 3's): the leave move it waits for is
 * still under way.
 */
export function retargetLayoutTween(
  prev: LayoutTween,
  plan: DistanceModeTweenPlan,
): LayoutTween {
  if (!plan.active) return IDLE_LAYOUT_TWEEN;
  const carried =
    plan.targetMode === 1 && prev.targetMode !== null ? prev.delayRemainingSec : 0;
  return {
    targetMode: plan.targetMode,
    delayRemainingSec: Math.max(plan.delaySec, carried),
  };
}

/** One frame of the layout tween: the wait first, then `stepDistanceMode` toward the target. */
export function advanceLayoutTween(
  tween: LayoutTween,
  currentMode: number,
  deltaSec: number,
  reducedMotion: boolean,
): { readonly tween: LayoutTween; readonly mode: number } {
  if (tween.targetMode === null) return { tween, mode: currentMode };
  if (tween.delayRemainingSec > 0) {
    return {
      tween: { ...tween, delayRemainingSec: Math.max(0, tween.delayRemainingSec - deltaSec) },
      mode: currentMode,
    };
  }
  const mode = stepDistanceMode(currentMode, tween.targetMode, deltaSec, { reducedMotion });
  if (Math.abs(mode - tween.targetMode) <= 1e-4) {
    return { tween: IDLE_LAYOUT_TWEEN, mode: tween.targetMode };
  }
  return { tween, mode };
}

/**
 * Free exploration's layout, as the Distances control opens on it: the visitor's choice this
 * session, else the tier's default.
 */
export function freeExplorationMode(tier: {
  readonly phone: boolean;
  readonly reducedMotion: boolean;
}): 0 | 1 {
  return readModeChoice(browserSessionStorage()) ?? defaultDistanceMode(tier);
}

/**
 * The top of Earth's drawn disc, in px from the viewport's top, at the Earth stop (beat 1's
 * framing). The camera looks at Earth's centre, so the disc is centred; its radius is the
 * sphere's outline, tan(asin(R / d)) over tan(fov / 2) of half the height.
 */
export function earthDiscTopPx(track: CameraTrack, heightPx: number): number {
  const earth = track.trackStops.find((stop) => stop.id === "earth");
  const u = earth?.trackPosition ?? 0;
  const distance = Math.exp(track.logMin + (track.logMax - track.logMin) * u);
  const halfFov = (track.fovDeg * Math.PI) / 360;
  const ratio = Math.min(1, track.earthRadius / distance);
  const radiusPx = (heightPx / 2) * (Math.tan(Math.asin(ratio)) / Math.tan(halfFov));
  return heightPx / 2 - radiusPx;
}

/** The gap kept between beat 1's phone intro and Earth's disc. */
const INTRO_EARTH_GAP_PX = 4;

/**
 * Where phone beat 1's lunar-distance gloss goes: in the intro above Earth when the intro then
 * clears Earth's disc, else at the end of the list under Earth (a taller title card, such as the
 * stored day's notice, leaves too little room above Earth).
 */
export function placeLunarGloss(input: {
  readonly introBottomPx: number;
  readonly earthTopPx: number;
}): "intro" | "list" {
  return input.introBottomPx <= input.earthTopPx - INTRO_EARTH_GAP_PX ? "intro" : "list";
}

/** True while the picture on screen is drawn compressed (the Scene's effective layout). */
function readDrawnCompressed(): boolean {
  const s = sceneStore.getState();
  if (!s.track) return false;
  return (
    effectiveLayout(s.track, s.trackPosition, s.distanceMode, s.neoViewTarget) >
    DRAWN_COMPRESSED_THRESHOLD
  );
}
const readTrackReady = (): boolean => sceneStore.getState().track !== null;
const readTrack = (): CameraTrack | null => sceneStore.getState().track;
const readNeoViewTarget = (): string | null => sceneStore.getState().neoViewTarget;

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
 * The guided tour's host (ticket 01).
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
  // Only the fields this HUD reads, so it does not re-render on every camera frame.
  const trackReady = useSyncExternalStore(sceneStore.subscribe, readTrackReady, () => false);
  const neoViewTarget = useSyncExternalStore(
    sceneStore.subscribe,
    readNeoViewTarget,
    () => null,
  );
  const drawnCompressed = useSyncExternalStore(
    sceneStore.subscribe,
    readDrawnCompressed,
    () => false,
  );
  const nextCueId = useId();

  const trackReadyRef = useRef(trackReady);
  useEffect(() => {
    trackReadyRef.current = trackReady;
  }, [trackReady]);

  const overlayOpenRef = useRef(overlayOpen);
  useEffect(() => {
    overlayOpenRef.current = overlayOpen;
  }, [overlayOpen]);

  const tierRef = useRef(tier);
  useEffect(() => {
    tierRef.current = tier;
  }, [tier]);

  const tweenRef = useRef<LayoutTween>(IDLE_LAYOUT_TWEEN);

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

  // Development only: the runtime checks read the tour and the Scene state from here.
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    const w = window as unknown as { __tour?: unknown };
    w.__tour = {
      getTour: controller.getState,
      getScene: sceneStore.getState,
      subscribe: controller.subscribe,
    };
    return () => {
      delete w.__tour;
    };
  }, [controller]);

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

  // A NEO view the visitor asked for during beats 1 to 3 ("View from here", a double tap):
  // the tour ends at its beat and the visitor keeps the view, with its camera (spec, "Summoned
  // numbers"). Runs before the panel effect below, so the tour has ended before the panel's
  // close could resume the tour's held move. The previous target is tracked so beat 4's own view,
  // and leaving it, are never taken for one the visitor asked for.
  const prevNeoViewTargetRef = useRef<string | null>(neoViewTarget);
  useEffect(() => {
    const prev = prevNeoViewTargetRef.current;
    prevNeoViewTargetRef.current = neoViewTarget;
    const now = controller.getState();
    if (
      prev === null &&
      neoViewTarget !== null &&
      now.phase !== "ended" &&
      now.beat?.id !== "rock"
    ) {
      controller.skip({ keepNeoView: true });
    }
  }, [controller, neoViewTarget]);

  // Hold the tour whenever a NEO panel or the list drawer opens over it, and resume on close.
  const prevOverlayRef = useRef(overlayOpen);
  useEffect(() => {
    if (overlayOpen && !prevOverlayRef.current) {
      controller.panelOpened();
      sceneController.pauseTourMove();
    } else if (!overlayOpen && prevOverlayRef.current) {
      controller.panelClosed();
      if (controller.getState().phase !== "ended") sceneController.resumeTourMove();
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

  const visibility = tourVisibility({
    phase: tour.phase,
    beatId: tour.beat?.id ?? null,
    labelException: tour.beat?.labelException ?? "none",
    layout: tour.beat?.layout,
    layoutLabeled: tour.beat?.layoutLabeled,
    drawnCompressed,
  });

  // Beat 1's list: whether it can scroll further down (the cue), and on a phone the height of
  // exactly its first rows, measured, since a row's size line may wrap to a second line.
  const beat1ScrollRef = useRef<HTMLDivElement>(null);
  const [beat1CanScrollDown, setBeat1CanScrollDown] = useState(false);
  const [phoneListMaxPx, setPhoneListMaxPx] = useState<number | null>(null);
  const showingBeat1 = visibility.showIntroBlock;

  // Phone beat 1: the lunar-distance gloss sits in the intro above Earth unless that pushes the
  // intro over Earth's disc; then it goes to the end of the list under Earth. The move holds for
  // the room above Earth it was measured in (title card, viewport); any change measures again,
  // before paint, from the gloss in the intro.
  const introRef = useRef<HTMLElement>(null);
  const roomKey = `${titleBottom}|${viewport.width}x${viewport.height}|${showingBeat1}`;
  const [glossMoved, setGlossMoved] = useState<string | null>(null);
  const track = useSyncExternalStore(sceneStore.subscribe, readTrack, () => null);
  const glossInList = phone && glossMoved === roomKey;
  useLayoutEffect(() => {
    const intro = introRef.current;
    if (!phone || glossInList || !intro || !track) return;
    const place = placeLunarGloss({
      introBottomPx: intro.getBoundingClientRect().bottom,
      earthTopPx: earthDiscTopPx(track, window.innerHeight),
    });
    if (place === "list") setGlossMoved(roomKey);
  }, [phone, glossInList, track, roomKey]);

  useEffect(() => {
    const el = beat1ScrollRef.current;
    if (!showingBeat1 || !el) return;
    const check = () => {
      if (phone) {
        const rows = el.querySelectorAll<HTMLElement>("ol > li");
        const last = rows[Math.min(rows.length, PHONE_BEAT1_VISIBLE_ROWS) - 1];
        // With the gloss at the list's end, the list scrolls to it past its first rows.
        const cap =
          (rows.length > PHONE_BEAT1_VISIBLE_ROWS || glossInList) && last
            ? last.offsetTop + last.offsetHeight - el.offsetTop
            : null;
        setPhoneListMaxPx(cap);
      }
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
  }, [showingBeat1, day.neos.length, phone, viewport.height, viewport.width, glossInList]);

  // Beat 3 (guided-tour 04): the light leaves Earth once the beat's framing has settled (the
  // camera at its stop, the layout tween done), so the camera holds still for the whole run. The
  // tour's run is the ruler's own (`playTour`); any other transition leaves it (`reset`).
  const lightPendingRef = useRef(false);
  const tourLightRunRef = useRef(false);
  const startLightWhenSettled = (state: TourState) => {
    if (!lightPendingRef.current) return;
    const beat = state.beat;
    if (state.phase === "ended" || state.phase === "held" || beat?.id !== "light") return;
    const scene = sceneStore.getState();
    const stopKind = beat.cameraTarget.kind === "stop" ? beat.cameraTarget.stopKind : "today";
    const stop = scene.track?.trackStops.find((s) => s.id === stopKind) ?? null;
    if (
      !lightFramingSettled({
        tween: tweenRef.current,
        trackPosition: scene.trackPosition,
        stopPosition: stop?.trackPosition ?? null,
        distanceMode: scene.distanceMode,
        beatMode: beat.layout === "compressed" ? 1 : 0,
      })
    ) {
      return;
    }
    lightPendingRef.current = false;
    tourLightRunRef.current = true;
    rulerController.playTour();
  };
  const startLightRef = useRef(startLightWhenSettled);
  useEffect(() => {
    startLightRef.current = startLightWhenSettled;
  });

  // The ruler's reduced-motion rule while the tour runs (its controls, which also set it, are
  // not mounted until free exploration).
  useEffect(() => {
    rulerController.setReducedMotion(tier.reducedMotion);
  }, [tier.reducedMotion]);

  // A panel held over beat 3 holds the light where it is; closing it lets the light go on.
  const heldLightRef = useRef(false);
  useEffect(() => {
    if (tour.phase === "held" && tour.beat?.id === "light") {
      if (tourLightRunRef.current && rulerController.getState().status === "running") {
        rulerController.pause();
        heldLightRef.current = true;
      }
    } else if (heldLightRef.current) {
      heldLightRef.current = false;
      if (rulerController.getState().status === "paused") rulerController.toggle();
    }
  }, [tour.phase, tour.beat?.id]);

  // Drive the tour's clock (timed beats, the first step by itself once Earth is ready) and the
  // layout tween, until the end has settled the layout.
  const clockRuns =
    tour.phase !== "held" && (tour.phase !== "ended" || tour.layoutSettling);
  useEffect(() => {
    if (!clockRuns) return;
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
          const state = controller.getState();
          if (state.phase !== "ended" && trackReadyRef.current) {
            controller.tick(deltaSec, { pageVisible: true });
          }
          const current = sceneStore.getState().distanceMode;
          const next = advanceLayoutTween(
            tweenRef.current,
            current,
            deltaSec,
            tierRef.current.reducedMotion,
          );
          tweenRef.current = next.tween;
          if (next.mode !== current) sceneStore.setDistanceMode(next.mode);
          const after = controller.getState();
          if (after.phase === "ended" && after.layoutSettling && next.tween.targetMode === null) {
            controller.layoutSettled();
          }
          startLightRef.current(after);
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
  }, [clockRuns, controller]);

  // Apply each beat transition to the existing track, distance-mode, and NEO-view controllers.
  const appliedSeqRef = useRef(-1);
  useEffect(() => {
    if (!trackReady) return;
    if (tour.stepSeq === appliedSeqRef.current) return;
    appliedSeqRef.current = tour.stepSeq;
    // The page opens on beat 1 at the Earth stop, in the true layout: nothing to move.
    if (tour.stepSeq === 0 && tour.beat?.id === "intro") {
      tweenRef.current = IDLE_LAYOUT_TWEEN;
      return;
    }

    const plan = applyTourTransition({
      tour,
      phone: phone || tier.phone,
      reducedMotion: tierRef.current.reducedMotion,
      exitMode: freeExplorationMode(tierRef.current),
      store: sceneStore,
      trackCtrl: sceneController,
      neoCtrl: neoViewControl,
    });
    tweenRef.current = retargetLayoutTween(tweenRef.current, plan);
    if (tour.phase === "ended" && tweenRef.current.targetMode === null) {
      controller.layoutSettled();
    }

    // Beat 3: leave any earlier light run, and arm this one to start once the framing settles.
    if (tourLightRunRef.current || lightPendingRef.current) {
      rulerController.reset();
      tourLightRunRef.current = false;
    }
    lightPendingRef.current =
      tour.phase !== "ended" && tour.beat?.id === "light" && !tierRef.current.reducedMotion;
    heldLightRef.current = false;
  }, [controller, phone, tier.phone, tour, trackReady]);

  // The window listeners, attached once on mount, before the Scene's own (the dynamic canvas
  // mounts later), in the capture phase: trailing flick events never cut beat 4's flight.
  useEffect(
    () =>
      attachTourInput(window, {
        controller,
        isOverlayOpen: () => overlayOpenRef.current,
        activeElement: () => document.activeElement,
      }),
    [controller],
  );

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
      // Focus lands on something drawn: "Start the tour again" on the full line; More where the
      // line is compact and that button is folded, out of sight, inside it.
      window.requestAnimationFrame(() => {
        const restartBtn = document.querySelector<HTMLElement>(
          '[data-testid="tour-restart"]',
        );
        if (restartBtn && restartBtn.getClientRects().length > 0) {
          restartBtn.focus();
          return;
        }
        document.querySelector<HTMLElement>('[data-testid="dim-line-more"]')?.focus();
      });
    }
  };

  const handleNext = () => {
    controller.stepForward("other");
  };

  // Rows wrap: a size line is never cut (ticket item 4: the size as the NEO panel words it,
  // tagged NASA). A test fails if a row is truncated by class or style.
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
                    ? "flex min-h-[2.75rem] items-center gap-1.5 py-0.5 text-xs leading-tight text-slate-100"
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
        nextBright={nextBright}
        nextCue={nextCue}
        nextCueId={nextCueId}
        onSkip={handleSkip}
        onNext={handleNext}
      />

      {/* Visible compressed-view label whenever distances are drawn compressed during the tour. */}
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

      {/* Beat 1: Desktop (single left card clear of Earth) vs Phone (intro above Earth, list below Earth). */}
      {visibility.showIntroBlock &&
        (phone ? (
          <>
            <section
              aria-labelledby="tour-beat1-heading"
              data-testid="tour-beat1-intro"
              ref={introRef}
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
              {!glossInList && (
                <p
                  data-testid="tour-beat1-lunar-gloss"
                  className="mt-1 text-[11px] leading-snug text-slate-300"
                >
                  {LUNAR_DISTANCE_GLOSS}
                </p>
              )}
            </section>

            <section
              aria-label={BEAT1_LIST_LABEL}
              data-testid="tour-beat1"
              className="pointer-events-auto fixed inset-x-3 bottom-[4.25rem] z-10 flex flex-col overflow-hidden rounded-lg border border-slate-700/80 bg-slate-950/88 px-3 py-2 text-slate-100 backdrop-blur-md"
            >
              {/* The first three whole rows, measured (8.25rem until measured), so none is sliced. */}
              <div
                ref={beat1ScrollRef}
                tabIndex={0}
                aria-label={BEAT1_LIST_LABEL}
                data-testid="tour-beat1-scroll"
                style={phoneListMaxPx !== null ? { maxHeight: `${phoneListMaxPx}px` } : undefined}
                className="max-h-[8.25rem] overflow-y-auto overscroll-contain focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
              >
                {renderNeoListContent(true)}
                {glossInList && (
                  <p
                    data-testid="tour-beat1-lunar-gloss"
                    className="mt-1 border-t border-slate-800/80 pt-1 text-[11px] leading-snug text-slate-300"
                  >
                    {LUNAR_DISTANCE_GLOSS}
                  </p>
                )}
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
