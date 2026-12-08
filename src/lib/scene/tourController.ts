/**
 * The guided tour's controller: a small state machine beside the track and
 * ruler controllers. Pure: no DOM, no `three`, no React; clock passed in so
 * tests drive it deterministically.
 */
import { MIN_MOVE_SEC } from "@/lib/scene/trackController";
import { planTour, type TourBeat, type TourPlan } from "@/lib/scene/tourPlan";

/** Seconds of visible stillness on page load before beat 1 steps to beat 2 once. */
export const AUTO_STEP_DELAY_SEC = 5;

/** Seconds of wheel stillness required after a scroll step before another scroll steps. */
export const SCROLL_DEBOUNCE_SEC = MIN_MOVE_SEC;

export type TourPhase = "playing" | "waiting" | "held" | "ended";

export type StepSource = "scroll" | "other";

export interface TourState {
  readonly phase: TourPhase;
  readonly beatIndex: number;
  readonly beat: TourBeat | null;
  readonly beatElapsedSec: number;
  readonly autoStepArmed: boolean;
  readonly autoStepElapsedSec: number;
  readonly hasNeos: boolean;
  /** Monotonic transition counter so consumers react to replays of the same beat. */
  readonly stepSeq: number;
  /**
   * True from the state that first says `ended` until the HUD reports the Scene settled where
   * free exploration starts (`layoutSettled`). Set in the same state as `ended`, so nothing that
   * reads the tour (the Distances control) acts on a half-finished layout for even one render.
   */
  readonly layoutSettling: boolean;
  /** True when the tour ended because the visitor asked for a NEO view: the end keeps that view. */
  readonly keepsNeoView: boolean;
}

export interface SkipOptions {
  /** The visitor summoned a NEO view ("View from here", a double tap): end without leaving it. */
  readonly keepNeoView?: boolean;
}

export interface TourController {
  getState(): TourState;
  getPlan(): TourPlan;
  subscribe(listener: () => void): () => void;
  setPlan(nextPlan: TourPlan): void;
  tick(deltaSec: number, options?: { readonly pageVisible?: boolean }): void;
  /** `atMs`: a scroll input's own time on this clock (the event's `timeStamp`), when known. */
  stepForward(source?: StepSource, atMs?: number): void;
  stepBack(source?: StepSource, atMs?: number): void;
  skip(options?: SkipOptions): void;
  restart(): void;
  /** The HUD's report that the layout has reached free exploration's; ends `layoutSettling`. */
  layoutSettled(): void;
  panelOpened(): void;
  panelClosed(): void;
  visitorInput(): void;
  /**
   * True while a recent scroll step's stillness window is still open (absorbs trailing flick events).
   */
  consumeTrailingScroll(): boolean;
  /**
   * Record scroll activity from a passed-through scrollable element (e.g. beat 1's list)
   * so momentum reaching the bottom of the list does not immediately step the tour.
   */
  noteScrollActivity(): void;
}

export function createTourController(
  initialPlan: TourPlan,
  now: () => number,
): TourController {
  let plan = initialPlan;
  let phaseBeforeHold: "playing" | "waiting" = "waiting";
  let lastScrollMs: number | null = null;
  const listeners = new Set<() => void>();

  let state: TourState = {
    phase: "waiting",
    beatIndex: 0,
    beat: plan.beats[0] ?? null,
    beatElapsedSec: 0,
    autoStepArmed: !plan.reducedMotion,
    autoStepElapsedSec: 0,
    hasNeos: plan.hasNeos,
    stepSeq: 0,
    layoutSettling: false,
    keepsNeoView: false,
  };

  /** The fields every transition into `ended` sets. */
  const ENDED = {
    phase: "ended",
    beat: null,
    autoStepArmed: false,
    layoutSettling: true,
    keepsNeoView: false,
  } as const;

  function emit(next: TourState): void {
    state = next;
    for (const listener of [...listeners]) listener();
  }

  /**
   * Update elapsed timers (`beatElapsedSec`, `autoStepElapsedSec`) without notifying
   * React `subscribe` listeners every animation frame. Consumers that need continuous
   * elapsed time (e.g. ticket 02 captions) should read `getState()` inside `useFrame`/rAF.
   */
  function updateSilent(next: TourState): void {
    state = next;
  }

  function enterBeat(index: number, keepAutoStep = false): void {
    const beat = plan.beats[index];
    if (!beat) {
      emit({
        ...state,
        ...ENDED,
        beatIndex: plan.beats.length,
        beatElapsedSec: 0,
        stepSeq: state.stepSeq + 1,
      });
      return;
    }

    if (beat.durationSec <= 0) {
      if (beat.id === "handover") {
        emit({
          ...state,
          ...ENDED,
          beatIndex: index,
          beatElapsedSec: 0,
          stepSeq: state.stepSeq + 1,
        });
        return;
      }
      emit({
        ...state,
        phase: "waiting",
        beatIndex: index,
        beat,
        beatElapsedSec: 0,
        autoStepArmed: keepAutoStep ? state.autoStepArmed : false,
        stepSeq: state.stepSeq + 1,
      });
      return;
    }

    emit({
      ...state,
      phase: "playing",
      beatIndex: index,
      beat,
      beatElapsedSec: 0,
      autoStepArmed: false,
      stepSeq: state.stepSeq + 1,
    });
  }

  /** A flick is timed by when its events were made, so a slow frame does not split it. */
  function allowScrollStep(atMs?: number): boolean {
    const t = atMs !== undefined && Number.isFinite(atMs) ? atMs : now();
    if (
      lastScrollMs !== null &&
      t - lastScrollMs < SCROLL_DEBOUNCE_SEC * 1000
    ) {
      // Wheel is still in motion: keep extending the stillness window.
      lastScrollMs = t;
      return false;
    }
    lastScrollMs = t;
    return true;
  }

  return {
    getState: () => state,
    getPlan: () => plan,

    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    setPlan(nextPlan) {
      plan = nextPlan;
      if (state.phase === "ended") {
        emit({ ...state, hasNeos: plan.hasNeos, autoStepArmed: false });
        return;
      }
      const clampedIndex = Math.min(state.beatIndex, Math.max(plan.beats.length - 1, 0));
      const beat = plan.beats[clampedIndex] ?? null;
      const disarm = plan.reducedMotion ? false : state.autoStepArmed;
      if (plan.reducedMotion && state.phase === "playing") {
        if (beat?.id === "handover") {
          // A new transition (stepSeq moves), so the HUD lands free exploration and settles.
          emit({
            ...state,
            ...ENDED,
            beatIndex: clampedIndex,
            beatElapsedSec: 0,
            hasNeos: plan.hasNeos,
            stepSeq: state.stepSeq + 1,
          });
          return;
        }
        emit({
          ...state,
          phase: "waiting",
          beatIndex: clampedIndex,
          beat,
          beatElapsedSec: 0,
          autoStepArmed: false,
          hasNeos: plan.hasNeos,
        });
        return;
      }
      emit({
        ...state,
        beatIndex: clampedIndex,
        beat,
        autoStepArmed: disarm,
        hasNeos: plan.hasNeos,
      });
    },

    tick(deltaSec, options) {
      if (!Number.isFinite(deltaSec) || deltaSec <= 0) return;
      if (state.phase === "ended" || state.phase === "held") return;

      if (state.phase === "waiting") {
        const visible = options?.pageVisible ?? true;
        if (
          state.beatIndex === 0 &&
          state.autoStepArmed &&
          !plan.reducedMotion &&
          visible
        ) {
          const nextAutoElapsed = state.autoStepElapsedSec + deltaSec;
          if (nextAutoElapsed >= AUTO_STEP_DELAY_SEC) {
            enterBeat(1);
          } else {
            updateSilent({ ...state, autoStepElapsedSec: nextAutoElapsed });
          }
        }
        return;
      }

      // phase === "playing"
      const current = state.beat;
      if (!current) return;
      const nextElapsed = state.beatElapsedSec + deltaSec;
      if (nextElapsed >= current.durationSec) {
        if (current.id === "handover") {
          emit({
            ...state,
            ...ENDED,
            beatElapsedSec: current.durationSec,
            stepSeq: state.stepSeq + 1,
          });
        } else {
          emit({
            ...state,
            phase: "waiting",
            beatElapsedSec: current.durationSec,
          });
        }
      } else {
        updateSilent({ ...state, beatElapsedSec: nextElapsed });
      }
    },

    stepForward(source = "other", atMs) {
      if (state.autoStepArmed) {
        state = { ...state, autoStepArmed: false };
      }
      if (state.phase === "ended" || state.phase === "held") return;
      if (source === "scroll" && !allowScrollStep(atMs)) return;
      enterBeat(state.beatIndex + 1);
    },

    stepBack(source = "other", atMs) {
      if (state.autoStepArmed) {
        state = { ...state, autoStepArmed: false };
      }
      if (state.phase === "ended" || state.phase === "held") return;
      if (source === "scroll" && !allowScrollStep(atMs)) return;
      if (state.beatIndex <= 0) return;
      enterBeat(state.beatIndex - 1);
    },

    skip(options) {
      if (state.phase === "ended" && !state.autoStepArmed) return;
      emit({
        ...state,
        ...ENDED,
        keepsNeoView: options?.keepNeoView === true,
        beatElapsedSec: 0,
        stepSeq: state.stepSeq + 1,
      });
    },

    layoutSettled() {
      if (!state.layoutSettling) return;
      emit({ ...state, layoutSettling: false });
    },

    restart() {
      lastScrollMs = null;
      const first = plan.beats[0] ?? null;
      emit({
        phase: "waiting",
        beatIndex: 0,
        beat: first,
        beatElapsedSec: 0,
        autoStepArmed: false,
        autoStepElapsedSec: 0,
        hasNeos: plan.hasNeos,
        stepSeq: state.stepSeq + 1,
        layoutSettling: false,
        keepsNeoView: false,
      });
    },

    panelOpened() {
      if (state.phase === "playing" || state.phase === "waiting") {
        phaseBeforeHold = state.phase;
        emit({ ...state, phase: "held", autoStepArmed: false });
      } else if (state.autoStepArmed) {
        emit({ ...state, autoStepArmed: false });
      }
    },

    panelClosed() {
      if (state.phase === "held") {
        emit({ ...state, phase: phaseBeforeHold });
      }
    },

    visitorInput() {
      if (!state.autoStepArmed) return;
      emit({ ...state, autoStepArmed: false });
    },

    consumeTrailingScroll() {
      if (lastScrollMs === null) return false;
      const t = now();
      if (t - lastScrollMs < SCROLL_DEBOUNCE_SEC * 1000) {
        lastScrollMs = t;
        return true;
      }
      lastScrollMs = null;
      return false;
    },

    noteScrollActivity() {
      lastScrollMs = now();
    },
  };
}

/** The one tour controller the Scene and its HUD share. */
export const tourController: TourController = createTourController(
  planTour({
    neos: [],
    phone: false,
    reducedMotion: false,
    viewport: { width: 1280, height: 800 },
  }),
  () => (typeof performance !== "undefined" ? performance.now() : Date.now()),
);
