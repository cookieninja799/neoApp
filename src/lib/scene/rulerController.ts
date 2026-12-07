/**
 * The light ruler's controller: a small store of its own (status, multiple,
 * light time traveled) that moves the shared track position while it runs.
 * Pure: no DOM, no `three`; the frame time is passed to `tick`.
 *
 * Any input stops it (spec Slice 10, rule 1); the HUD wires that. Under
 * reduced motion nothing travels on its own: `play` does nothing.
 */
import { distanceAtTrackPosition } from "@/lib/scene/readout";
import {
  stepTraveled,
  trackPositionAtDistance,
  travelDistanceEarthRadii,
} from "@/lib/scene/ruler";
import { sceneStore, type SceneStore } from "@/lib/scene/sceneState";
import { sceneController } from "@/lib/scene/trackController";

/** A frame longer than this (a hidden tab) counts as this long. */
export const MAX_FRAME_SECONDS = 0.1;

/** At or past this track position, Play starts again from Earth. */
const AT_END = 0.999;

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

export interface RulerController {
  getState(): RulerState;
  subscribe(listener: () => void): () => void;
  setReducedMotion(reduced: boolean): void;
  setMultiple(multiple: number): void;
  play(): void;
  pause(): void;
  /** Space: pauses a run, resumes a pause, does nothing when idle. */
  toggle(): void;
  stop(): void;
  /** Advance by one frame's real seconds. */
  tick(frameSeconds: number): void;
}

export function createRulerController(
  store: SceneStore,
  interruptTrack: () => unknown,
): RulerController {
  let state = INITIAL_RULER_STATE;
  let reducedMotion = false;
  /** Camera distance from Earth at Play, in Earth radii. */
  let startDistance = 0;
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
      if (Number.isFinite(multiple) && multiple > 0) update({ multiple });
    },

    play() {
      const track = store.getState().track;
      // In a NEO view the camera is not posed from the track position.
      if (reducedMotion || !track || store.getState().neoViewTarget !== null) {
        return;
      }
      interruptTrack();
      const fromEnd = store.getState().trackPosition >= AT_END;
      if (fromEnd) store.setTrackPosition(0);
      startDistance = distanceAtTrackPosition(
        track,
        store.getState().trackPosition,
      );
      update({ status: "running", traveledLightSeconds: 0 });
    },

    pause() {
      if (state.status === "running") update({ status: "paused" });
    },

    toggle() {
      if (state.status === "running") update({ status: "paused" });
      else if (state.status === "paused") update({ status: "running" });
    },

    stop,

    tick(frameSeconds) {
      if (state.status !== "running") return;
      const track = store.getState().track;
      if (!track || store.getState().neoViewTarget !== null) {
        stop();
        return;
      }
      const frame = Math.min(
        Number.isFinite(frameSeconds) && frameSeconds > 0 ? frameSeconds : 0,
        MAX_FRAME_SECONDS,
      );
      const traveled = stepTraveled(
        state.traveledLightSeconds,
        frame,
        state.multiple,
      );
      const distance = startDistance + travelDistanceEarthRadii(traveled, 1);
      const u = trackPositionAtDistance(track, distance);
      store.setTrackPosition(u);
      update({
        traveledLightSeconds: traveled,
        ...(u >= 1 ? { status: "idle" as const } : {}),
      });
    },
  };
}

/** The one ruler the Scene and its HUD share. */
export const rulerController: RulerController = createRulerController(
  sceneStore,
  () => sceneController.interrupt(),
);
