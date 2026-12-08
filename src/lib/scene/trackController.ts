/**
 * The camera track's controller: what moves the track position, and when.
 * Pure: no DOM, no `three`; the clock is passed in so a test can drive it.
 *
 * One rule runs through it (spec Slice 10, rule 1): any input first stops an
 * automatic move, then acts on its own meaning. A key or tap that cannot move
 * does nothing and says nothing. Under reduced motion nothing travels on its
 * own and a move between stops is a cut; the visitor's own scroll, pinch and
 * slider still move the track.
 */
import {
  DEFAULT_PULLBACK_DURATION_SEC,
  getTodayStop,
  interpolateTrackPosition,
  type CameraTrack,
  type OnTrackStop,
} from "@/lib/scene/track";
import { distanceAtTrackPosition } from "@/lib/scene/readout";
import {
  planOpening,
  type OpeningInput,
  type OpeningPlan,
} from "@/lib/scene/opening";
import { sceneStore, type SceneStore } from "@/lib/scene/sceneState";

/** Track position per CSS pixel of wheel scroll: one flick of 100 px is about 7% of the track. */
export const WHEEL_U_PER_PX = 1 / 1500;
/** A trackpad pinch arrives as a wheel with ctrl held and small deltas. */
export const WHEEL_PINCH_MULTIPLIER = 10;
const WHEEL_LINE_PX = 16;
const WHEEL_PAGE_PX = 400;

/** Shortest a move between stops takes, in seconds. */
export const MIN_MOVE_SEC = 0.4;

/** Closer than this in track position counts as already there. */
export const AT_POSITION_EPSILON = 0.005;

/**
 * The tour's pull-back ease (guided-tour 02): prototype A's, quadratic in and out over its
 * 12 seconds (`VariantA.tsx`, the intro clock). The track's own cubic ease holds almost still on
 * Earth for the first three of the 12 seconds and then rushes the middle; this one leaves Earth
 * at once and passes the Moon's orbit at a pace a visitor can read. The tour's pull-back only.
 */
export function easeTourPullback(t: number): number {
  const s = Number.isFinite(t) ? Math.min(Math.max(t, 0), 1) : 0;
  return s < 0.5 ? 2 * s * s : 1 - Math.pow(-2 * s + 2, 2) / 2;
}

/** Which ease a move uses: the track's own, or the tour pull-back's. */
type MoveEase = "track" | "tourPullback";

export function wheelDeltaU(
  delta: number,
  deltaMode: number,
  ctrl: boolean,
): number {
  if (!Number.isFinite(delta)) return 0;
  const px =
    deltaMode === 1
      ? delta * WHEEL_LINE_PX
      : deltaMode === 2
        ? delta * WHEEL_PAGE_PX
        : delta;
  return px * WHEEL_U_PER_PX * (ctrl ? WHEEL_PINCH_MULTIPLIER : 1);
}

/** Fingers moving apart (next above prev) bring the camera in: the track position falls. */
export function pinchDeltaU(
  track: CameraTrack,
  previousSpan: number,
  nextSpan: number,
): number {
  const span = track.logMax - track.logMin;
  if (
    !(previousSpan > 0) ||
    !(nextSpan > 0) ||
    !Number.isFinite(previousSpan) ||
    !Number.isFinite(nextSpan) ||
    !(span > 0)
  ) {
    return 0;
  }
  return 0 - Math.log(nextSpan / previousSpan) / span;
}

function moveSeconds(span: number, rate: number): number {
  const safeRate = Number.isFinite(rate) && rate > 0 ? rate : 1;
  const seconds = (span * DEFAULT_PULLBACK_DURATION_SEC) / safeRate;
  return Math.min(Math.max(seconds, MIN_MOVE_SEC), DEFAULT_PULLBACK_DURATION_SEC);
}

interface Motion {
  readonly from: number;
  /** Used when `toStopId` is null; otherwise the stop's current position wins. */
  readonly to: number;
  readonly toStopId: string | null;
  readonly startMs: number;
  readonly durationMs: number;
  readonly pullback: boolean;
  readonly tourOwned: boolean;
  readonly ease: MoveEase;
}

export interface PullbackOptions {
  readonly durationSec?: number;
  readonly stopId?: string;
  readonly tourOwned?: boolean;
  /** When true and currently past Earth, ease smoothly to Earth first before pulling back. */
  readonly fromEarth?: boolean;
}

export interface TrackController {
  setTrack(track: CameraTrack | null): void;
  setReducedMotion(reduced: boolean): void;
  /** Place the camera for the first frame; once only. Null if already opened or no track yet. */
  open(input: OpeningInput): OpeningPlan | null;
  /** Start a pull-back toward Today (or `stopId`) over `durationSec` seconds. */
  pullback(options?: PullbackOptions): void;
  /** Ease from the current position to `stopId` (cuts under reduced motion). */
  easeToStop(stopId: string, options?: { readonly durationSec?: number; readonly tourOwned?: boolean }): void;
  /** Hold an active tour-owned move while a panel is open over the tour. */
  pauseTourMove(): void;
  /** Resume a held tour-owned move when the panel closes. */
  resumeTourMove(): void;
  /** Drop the tour's move where it is (running, queued or held); the visitor's own move stays. */
  cancelTourMove(): void;
  /** Advance an automatic move to the clock's now. Call once per frame. */
  tick(): void;
  /** Stop an automatic move (a tap or drag on the Scene). True if one was running. */
  interrupt(): boolean;
  skip(): void;
  togglePlay(): void;
  step(direction: "next" | "prev"): void;
  escape(): void;
  goToStop(stopId: string): void;
  setPosition(u: number): void;
  scrollBy(delta: number, deltaMode: number, ctrl: boolean): void;
  pinch(previousSpan: number, nextSpan: number): void;
}

export function createTrackController(
  store: SceneStore,
  now: () => number,
): TrackController {
  let reducedMotion = false;
  let opened = false;
  let motion: Motion | null = null;
  let paused: { to: number; toStopId: string | null } | null = null;
  let heldTourMove: {
    to: number;
    toStopId: string | null;
    remainingMs: number;
    pullback: boolean;
    ease: MoveEase;
    queued: typeof queuedAfterMotion;
  } | null = null;
  let queuedAfterMotion: {
    to: number;
    toStopId: string | null;
    durationSec?: number;
    pullback: boolean;
    tourOwned: boolean;
    ease: MoveEase;
  } | null = null;

  const track = (): CameraTrack | null => store.getState().track;
  const position = (): number => store.getState().trackPosition;

  function stopPosition(stopId: string | null, fallback: number): number {
    if (stopId === null) return fallback;
    const stop = track()?.trackStops.find((s) => s.id === stopId);
    return stop ? stop.trackPosition : fallback;
  }

  function finish(to: number): void {
    motion = null;
    heldTourMove = null;
    queuedAfterMotion = null;
    store.setTrackPosition(to);
    store.setPullbackActive(false);
  }

  function startMove(
    to: number,
    toStopId: string | null,
    pullback: boolean,
    options?: {
      readonly durationSec?: number;
      readonly tourOwned?: boolean;
      readonly ease?: MoveEase;
    },
  ): void {
    heldTourMove = null;
    queuedAfterMotion = null;
    const from = position();
    const span = Math.abs(to - from);
    if (reducedMotion || span < 1e-9) {
      finish(to);
      return;
    }
    const explicitSec = options?.durationSec;
    const durationSec =
      explicitSec !== undefined && Number.isFinite(explicitSec) && explicitSec > 0
        ? explicitSec
        : moveSeconds(span, store.getState().playbackRate);
    motion = {
      from,
      to,
      toStopId,
      startMs: now(),
      durationMs: durationSec * 1000,
      pullback,
      tourOwned: options?.tourOwned ?? false,
      ease: options?.ease ?? "track",
    };
    store.setPullbackActive(pullback);
  }

  function interrupt(): boolean {
    if (motion === null || motion.tourOwned) return false;
    motion = null;
    store.setPullbackActive(false);
    return true;
  }

  /** The first thing every input does. */
  function beginInput(): boolean {
    paused = null;
    return interrupt();
  }

  function todayStop(): OnTrackStop | null {
    const t = track();
    return t && t.trackStops.length > 0 ? getTodayStop(t) : null;
  }

  function earthStop(): OnTrackStop | null {
    const t = track();
    if (!t || t.trackStops.length === 0) return null;
    return t.trackStops.find((s) => s.kind === "earth") ?? t.trackStops[0];
  }

  function moveToStop(stop: OnTrackStop | null, pullback = false): void {
    if (stop) startMove(stop.trackPosition, stop.id, pullback);
  }

  return {
    setTrack(next) {
      const previous = track();
      if (previous && next && previous !== next) {
        // A resize or a new day rebuilds the track. Keep the camera where it is
        // in space: map each remembered position through its distance.
        const remap = (u: number): number => {
          const distance = distanceAtTrackPosition(previous, u);
          const span = next.logMax - next.logMin;
          if (!(span > 0)) return u;
          return Math.min(
            Math.max((Math.log(distance) - next.logMin) / span, 0),
            1,
          );
        };
        const u = position();
        if (motion) {
          motion = {
            ...motion,
            from: remap(motion.from),
            to: motion.toStopId === null ? remap(motion.to) : motion.to,
          };
        }
        if (paused && paused.toStopId === null) {
          paused = { ...paused, to: remap(paused.to) };
        }
        store.setTrack(next);
        store.setTrackPosition(remap(u));
        return;
      }
      store.setTrack(next);
    },

    setReducedMotion(reduced) {
      reducedMotion = reduced;
      if (reduced && motion) {
        const to = stopPosition(motion.toStopId, motion.to);
        finish(to);
      }
    },

    // `open({ reducedMotion })` keeps TrackLayer's call; the opening is the same either way.
    open() {
      const t = track();
      if (opened || !t || t.trackStops.length === 0) return null;
      opened = true;
      const plan = planOpening(t);
      store.setTrackPosition(plan.startStop.trackPosition);
      return plan;
    },

    pullback(options) {
      paused = null;
      heldTourMove = null;
      queuedAfterMotion = null;
      const t = track();
      if (!t || t.trackStops.length === 0) return;
      const target =
        options?.stopId !== undefined
          ? (t.trackStops.find((s) => s.id === options.stopId) ?? getTodayStop(t))
          : getTodayStop(t);
      // The tour's pull-back eases as prototype A's; every other pull-back keeps the track's.
      const ease: MoveEase = options?.tourOwned ? "tourPullback" : "track";
      const earth = earthStop();
      if (
        options?.fromEarth &&
        !reducedMotion &&
        earth &&
        position() > earth.trackPosition + AT_POSITION_EPSILON
      ) {
        startMove(earth.trackPosition, earth.id, true, {
          durationSec: MIN_MOVE_SEC * 2,
          tourOwned: options.tourOwned,
        });
        queuedAfterMotion = {
          to: target.trackPosition,
          toStopId: target.id,
          durationSec: options.durationSec,
          pullback: true,
          tourOwned: options.tourOwned ?? false,
          ease,
        };
        return;
      }
      startMove(target.trackPosition, target.id, true, {
        durationSec: options?.durationSec,
        tourOwned: options?.tourOwned,
        ease,
      });
    },

    easeToStop(stopId, options) {
      paused = null;
      heldTourMove = null;
      queuedAfterMotion = null;
      const t = track();
      if (!t || t.trackStops.length === 0) return;
      const stop =
        t.trackStops.find((s) => s.id === stopId) ??
        (stopId === "today" ? getTodayStop(t) : undefined);
      if (!stop) return;
      startMove(stop.trackPosition, stop.id, false, options);
    },

    pauseTourMove() {
      if (!motion || !motion.tourOwned) return;
      const elapsed = Math.max(0, now() - motion.startMs);
      const remainingMs = Math.max(0, motion.durationMs - elapsed);
      heldTourMove = {
        to: stopPosition(motion.toStopId, motion.to),
        toStopId: motion.toStopId,
        remainingMs,
        pullback: motion.pullback,
        ease: motion.ease,
        queued: queuedAfterMotion,
      };
      motion = null;
      queuedAfterMotion = null;
      store.setPullbackActive(false);
    },

    resumeTourMove() {
      if (!heldTourMove) return;
      const resume = heldTourMove;
      heldTourMove = null;
      if (resume.remainingMs <= 0 || reducedMotion) {
        const next = resume.queued;
        finish(stopPosition(resume.toStopId, resume.to));
        if (next) {
          startMove(next.to, next.toStopId, next.pullback, {
            durationSec: next.durationSec,
            tourOwned: next.tourOwned,
            ease: next.ease,
          });
        }
        return;
      }
      startMove(resume.to, resume.toStopId, resume.pullback, {
        durationSec: resume.remainingMs / 1000,
        tourOwned: true,
        ease: resume.ease,
      });
      queuedAfterMotion = resume.queued;
    },

    cancelTourMove() {
      heldTourMove = null;
      if (motion === null || !motion.tourOwned) return;
      motion = null;
      queuedAfterMotion = null;
      store.setPullbackActive(false);
    },

    tick() {
      if (motion === null) return;
      const to = stopPosition(motion.toStopId, motion.to);
      const t = (now() - motion.startMs) / motion.durationMs;
      if (t >= 1) {
        const next = queuedAfterMotion;
        finish(to);
        if (next) {
          startMove(next.to, next.toStopId, next.pullback, {
            durationSec: next.durationSec,
            tourOwned: next.tourOwned,
            ease: next.ease,
          });
        }
        return;
      }
      store.setTrackPosition(
        motion.ease === "tourPullback"
          ? motion.from + (to - motion.from) * easeTourPullback(t)
          : interpolateTrackPosition(motion.from, to, t),
      );
    },

    interrupt,

    skip() {
      beginInput();
      const today = todayStop();
      if (today) finish(today.trackPosition);
    },

    togglePlay() {
      if (reducedMotion) return;
      if (motion !== null) {
        const resume = {
          to: stopPosition(motion.toStopId, motion.to),
          toStopId: motion.toStopId,
        };
        beginInput();
        paused = resume;
        return;
      }
      if (paused) {
        const resume = paused;
        paused = null;
        startMove(resume.to, resume.toStopId, false);
        return;
      }
      const today = todayStop();
      if (today && position() < today.trackPosition - AT_POSITION_EPSILON) {
        moveToStop(today);
      }
    },

    step(direction) {
      beginInput();
      const t = track();
      if (!t) return;
      const u = position();
      const stops = t.trackStops;
      const target =
        direction === "next"
          ? stops.find((s) => s.trackPosition > u + AT_POSITION_EPSILON)
          : [...stops]
              .reverse()
              .find((s) => s.trackPosition < u - AT_POSITION_EPSILON);
      moveToStop(target ?? null);
    },

    escape() {
      beginInput();
      const today = todayStop();
      const earth = earthStop();
      if (!today || !earth) return;
      const u = position();
      if (store.getState().neoViewTarget !== null) {
        store.setNeoViewTarget(null);
        moveToStop(today);
      } else if (u > today.trackPosition + AT_POSITION_EPSILON) {
        moveToStop(today);
      } else if (u > earth.trackPosition + AT_POSITION_EPSILON) {
        moveToStop(earth);
      }
    },

    goToStop(stopId) {
      beginInput();
      const stop = track()?.trackStops.find((s) => s.id === stopId);
      moveToStop(stop ?? null);
    },

    setPosition(u) {
      beginInput();
      store.setTrackPosition(u);
    },

    scrollBy(delta, deltaMode, ctrl) {
      beginInput();
      const change = wheelDeltaU(delta, deltaMode, ctrl);
      if (change !== 0) store.setTrackPosition(position() + change);
    },

    pinch(previousSpan, nextSpan) {
      beginInput();
      const t = track();
      if (!t) return;
      const change = pinchDeltaU(t, previousSpan, nextSpan);
      if (change !== 0) store.setTrackPosition(position() + change);
    },
  };
}

/** The one controller the Scene and its HUD share, on the shared store. */
export const sceneController: TrackController = createTrackController(
  sceneStore,
  () => performance.now(),
);
