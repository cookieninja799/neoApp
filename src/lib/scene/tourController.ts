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
   * True from the step that ends the tour until the exit's layout tween has landed
   * (`exitSettled`). Set in the same state as `ended`, so the first `ended` render already
   * knows the layout is still moving. Never true under reduced motion (the exit is a cut).
   */
  readonly exitSettling: boolean;
  /**
   * True when the tour ended because the visitor asked for a view from a NEO ("View from
   * here", a double tap): that view and its camera stay, and nothing eases to Today.
   */
  readonly endedKeepingNeoView: boolean;
}

export interface TourSkipOptions {
  /** The visitor just asked for a view from a NEO: end the tour and leave that view alone. */
  readonly keepNeoView?: boolean;
}

export interface TourController {
  getState(): TourState;
  getPlan(): TourPlan;
  subscribe(listener: () => void): () => void;
  setPlan(nextPlan: TourPlan): void;
  tick(deltaSec: number, options?: { readonly pageVisible?: boolean }): void;
  /**
   * `atMs`: when a scroll input happened (its event's `timeStamp`), for the debounce. A flick is
   * one step by the times of its events, also when the page handles its tail late.
   */
  stepForward(source?: StepSource, atMs?: number): void;
  stepBack(source?: StepSource, atMs?: number): void;
  skip(options?: TourSkipOptions): void;
  /** The exit's layout tween has landed: free exploration's own controls may take over. */
  exitSettled(): void;
  restart(): void;
  panelOpened(): void;
  panelClosed(): void;
  visitorInput(): void;
  /**
   * True while a recent scroll step's stillness window is still open (absorbs trailing flick events).
   */
  consumeTrailingScroll(atMs?: number): boolean;
  /**
   * Record scroll activity from a passed-through scrollable element (e.g. beat 1's list)
   * so momentum reaching the bottom of the list does not immediately step the tour.
   */
  noteScrollActivity(atMs?: number): void;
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
    exitSettling: false,
    endedKeepingNeoView: false,
  };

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

  /** Every way the tour ends goes through here, so the exit is flagged in the same state. */
  function end(patch: Partial<TourState> = {}): void {
    emit({
      ...state,
      beat: null,
      beatElapsedSec: 0,
      endedKeepingNeoView: false,
      ...patch,
      phase: "ended",
      autoStepArmed: false,
      exitSettling: !plan.reducedMotion,
      stepSeq: state.stepSeq + 1,
    });
  }

  function enterBeat(index: number, keepAutoStep = false): void {
    const beat = plan.beats[index];
    if (!beat) {
      end({ beatIndex: plan.beats.length });
      return;
    }

    if (beat.durationSec <= 0) {
      if (beat.id === "handover") {
        end({ beatIndex: index });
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

  /**
   * The time a scroll input counts at: its event's own time when given, never earlier than
   * the last one counted (an event's time and the clock's can differ by a frame).
   */
  function scrollTime(atMs?: number): number {
    const t = atMs ?? now();
    return lastScrollMs === null ? t : Math.max(t, lastScrollMs);
  }

  function allowScrollStep(atMs?: number): boolean {
    const t = scrollTime(atMs);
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
          end({ beatIndex: clampedIndex, hasNeos: plan.hasNeos });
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
          end({ beatElapsedSec: current.durationSec });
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
      if (state.phase === "ended") return;
      end({ endedKeepingNeoView: options?.keepNeoView === true });
    },

    exitSettled() {
      if (state.phase !== "ended" || !state.exitSettling) return;
      emit({ ...state, exitSettling: false });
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
        exitSettling: false,
        endedKeepingNeoView: false,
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

    consumeTrailingScroll(atMs) {
      if (lastScrollMs === null) return false;
      const t = scrollTime(atMs);
      if (t - lastScrollMs < SCROLL_DEBOUNCE_SEC * 1000) {
        lastScrollMs = t;
        return true;
      }
      lastScrollMs = null;
      return false;
    },

    noteScrollActivity(atMs) {
      lastScrollMs = scrollTime(atMs);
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
