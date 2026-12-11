/**
 * The light ruler's controller: a small store of its own (status, multiple, light time
 * traveled). Pure: no DOM, no `three`; the frame time is passed to `tick`.
 *
 * The camera holds still while light leaves Earth (guided-tour 04, reversal 1): a run never moves
 * the track position. Its pulse's radius is the light time traveled (`pulseRadiusEarthRadii`), and
 * it ends once the front has passed the farthest NEO (`runEndLightSeconds`).
 *
 * Two ways to start: `play`, the visitor's run from the dim line at the rate they picked, and
 * `playTour`, the tour's light beat (1x, then the day pace; `tourLightRatePlan`).
 *
 * Any input stops a visitor's run (spec Slice 10, rule 1); the HUD wires that. Under reduced
 * motion nothing travels on its own: neither starts.
 */
import { nextArrivalLine } from "@/lib/scene/copy.ruler";
import { formatLightSeconds } from "@/lib/scene/copy.tourLight";
import {
  arrivalState,
  dayPaceMultiple,
  lightSecondsAtEarthRadii,
  multipleAtTraveled,
  runEndLightSeconds,
  stepTraveled,
  tourLightRatePlan,
  type LightRatePlan,
} from "@/lib/scene/ruler";
import { sceneStore, type SceneStore } from "@/lib/scene/sceneState";
import { EARTH_RADIUS_KM, lightTravelSeconds } from "@/lib/scene/space";
import { getTodayStop } from "@/lib/scene/track";
import { sceneController } from "@/lib/scene/trackController";
import { rulerHoldsLine } from "@/lib/scene/tourVisibility";

/** A frame longer than this (a hidden tab) counts as this long. */
export const MAX_FRAME_SECONDS = 0.1;

export type RulerStatus = "idle" | "running" | "paused";

export interface RulerState {
  readonly status: RulerStatus;
  /** Multiple of light speed; 1 is light speed itself. */
  readonly multiple: number;
  /** Light time the visitor has "traveled" since Play, in seconds. */
  readonly traveledLightSeconds: number;
}

export const INITIAL_RULER_STATE: RulerState = {
  status: "idle",
  multiple: 1,
  traveledLightSeconds: 0,
};

export interface NextArrival {
  readonly name: string;
  readonly remainingSeconds: number;
}

/**
 * The NEO the light reaches next, once it has traveled `traveledLightSeconds`: the nearest one not
 * yet reached (a tie goes to the lower id), or null when none is left. Its seconds are the ones its
 * own countdown shows (`arrivalState`).
 */
export function nextArrival(
  neos: readonly {
    readonly neoId: string;
    readonly name: string;
    /** From Earth's center, in Earth radii. */
    readonly neoDistance: number;
  }[],
  traveledLightSeconds: number,
): NextArrival | null {
  const nearestFirst = [...neos].sort(
    (a, b) => a.neoDistance - b.neoDistance || a.neoId.localeCompare(b.neoId),
  );
  for (const neo of nearestFirst) {
    const state = arrivalState(
      lightTravelSeconds(neo.neoDistance * EARTH_RADIUS_KM),
      traveledLightSeconds,
    );
    if (state.kind === "countdown") {
      return { name: neo.name, remainingSeconds: state.remainingSeconds };
    }
  }
  return null;
}

/**
 * The next-arrival line under the clock, or null: only while a run holds the line (playing, or
 * paused on its way) and a NEO is still ahead of the light.
 */
export function nextArrivalWords(
  ruler: Pick<RulerState, "status" | "traveledLightSeconds">,
  neos: Parameters<typeof nextArrival>[0],
): string | null {
  if (!rulerHoldsLine(ruler)) return null;
  const next = nextArrival(neos, ruler.traveledLightSeconds);
  return next && nextArrivalLine(next.name, formatLightSeconds(next.remainingSeconds));
}

export interface RulerController {
  getState(): RulerState;
  subscribe(listener: () => void): () => void;
  setReducedMotion(reduced: boolean): void;
  setMultiple(multiple: number): void;
  /** The visitor's run, at the rate they picked; the camera holds still where it is. */
  play(): void;
  /** The tour's light beat: 1x, then the day pace when 1x would be too slow for the day. */
  playTour(): void;
  pause(): void;
  /** Space: pauses a run, resumes a pause, does nothing when idle. */
  toggle(): void;
  stop(): void;
  /** Leave the tour's run: idle, the clock at zero, the visitor's own rate back. */
  reset(): void;
  /** Advance by one frame's real seconds. */
  tick(frameSeconds: number): void;
}

export function createRulerController(
  store: SceneStore,
  interruptTrack: () => unknown,
): RulerController {
  let state = INITIAL_RULER_STATE;
  let reducedMotion = false;
  /** The light time at which this run ends. */
  let endLightSeconds = Infinity;
  /** The tour's rate plan while the tour runs; null for the visitor's run. */
  let tourPlan: LightRatePlan | null = null;
  /** The rate the visitor picked (the tour's run changes the multiple only for itself). */
  let visitorMultiple = INITIAL_RULER_STATE.multiple;
  const listeners = new Set<() => void>();

  function update(patch: Partial<RulerState>): void {
    const changed = (Object.keys(patch) as (keyof RulerState)[]).some(
      (key) => patch[key] !== state[key],
    );
    if (!changed) return;
    state = { ...state, ...patch };
    for (const listener of [...listeners]) listener();
  }

  /** Back to idle; the last reading stays until the next Play. */
  function stop(): void {
    update({ status: "idle" });
  }

  /** Whether a run may start: a track, no NEO view (its camera is not the track's), motion allowed. */
  function canRun(): boolean {
    const scene = store.getState();
    return !reducedMotion && scene.track !== null && scene.neoViewTarget === null;
  }

  function neoDistances(): number[] {
    return store.getState().track?.neoStops.map((stop) => stop.neoDistance) ?? [];
  }

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    setReducedMotion(reduced) {
      reducedMotion = reduced;
      if (reduced) stop();
    },

    setMultiple(multiple) {
      if (!(Number.isFinite(multiple) && multiple > 0)) return;
      visitorMultiple = multiple;
      update({ multiple });
    },

    play() {
      if (!canRun()) return;
      interruptTrack();
      tourPlan = null;
      endLightSeconds = runEndLightSeconds(neoDistances());
      update({ status: "running", traveledLightSeconds: 0, multiple: visitorMultiple });
    },

    playTour() {
      if (!canRun()) return;
      const track = store.getState().track!;
      const distances = neoDistances();
      const farthest = distances.length > 0 ? Math.max(...distances) : 0;
      tourPlan = tourLightRatePlan({
        farthestNeoLightSeconds: lightSecondsAtEarthRadii(farthest),
        dayMultiple:
          track.trackStops.length > 0 ? dayPaceMultiple(getTodayStop(track).distance) : 1,
      });
      endLightSeconds = runEndLightSeconds(distances);
      update({ status: "running", traveledLightSeconds: 0, multiple: tourPlan.initial });
    },

    pause() {
      if (state.status === "running") update({ status: "paused" });
    },

    toggle() {
      if (state.status === "running") update({ status: "paused" });
      else if (state.status === "paused") update({ status: "running" });
    },

    stop,

    reset() {
      tourPlan = null;
      update({ status: "idle", traveledLightSeconds: 0, multiple: visitorMultiple });
    },

    tick(frameSeconds) {
      if (state.status !== "running") return;
      if (!store.getState().track || store.getState().neoViewTarget !== null) {
        stop();
        return;
      }
      const frame = Math.min(
        Number.isFinite(frameSeconds) && frameSeconds > 0 ? frameSeconds : 0,
        MAX_FRAME_SECONDS,
      );
      const traveled = stepTraveled(state.traveledLightSeconds, frame, state.multiple);
      update({
        traveledLightSeconds: traveled,
        // The clock names the new multiple from the moment the rate steps.
        ...(tourPlan ? { multiple: multipleAtTraveled(tourPlan, traveled) } : {}),
        ...(traveled >= endLightSeconds ? { status: "idle" as const } : {}),
      });
    },
  };
}

/** The one ruler the Scene and its HUD share. */
export const rulerController: RulerController = createRulerController(
  sceneStore,
  () => sceneController.interrupt(),
);
