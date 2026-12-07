/**
 * Shared Scene state: one small plain store, read in React with
 * `useSyncExternalStore` (see `useSceneState.ts`) and from the render loop
 * with `getState()`. Pure, no DOM, no `three`.
 *
 * The four fields tickets 05, 06, 07 and 10 share, each with its own setter:
 * - `trackPosition`: how far the camera has traveled along the track, 0 to 1;
 * - `playbackRate`: 1 is the baseline pace (the whole track in 6 seconds);
 * - `distanceMode`: 0 is the true layout, 1 the compressed one (ticket 10;
 *   always 0 until then);
 * - `neoViewTarget`: the id of the NEO the camera is looking from, or null
 *   (ticket 07; always null until then).
 *
 * Three more fields the camera track publishes for the HUD, which lives
 * outside the canvas: `track` (the track built for today's NEOs at the current
 * aspect, which ticket 07 reads its NEO stops from), `closestNeo` (for the
 * Today caption) and `pullbackActive` (the opening pull-back is running, so
 * Skip shows).
 */
import type { CameraTrack } from "@/lib/scene/track";

/** The nearest NEO of the day, for the Today caption: its name and NASA's Miss distance. */
export interface ClosestNeo {
  readonly name: string;
  readonly lunarDistances: number;
}

export interface SceneState {
  readonly trackPosition: number;
  readonly playbackRate: number;
  readonly distanceMode: number;
  readonly neoViewTarget: string | null;
  readonly track: CameraTrack | null;
  readonly closestNeo: ClosestNeo | null;
  readonly pullbackActive: boolean;
}

export interface SceneStore {
  getState(): SceneState;
  subscribe(listener: () => void): () => void;
  setTrackPosition(value: number): void;
  setPlaybackRate(value: number): void;
  setDistanceMode(value: number): void;
  setNeoViewTarget(value: string | null): void;
  setTrack(value: CameraTrack | null): void;
  setClosestNeo(value: ClosestNeo | null): void;
  setPullbackActive(value: boolean): void;
}

export const INITIAL_SCENE_STATE: SceneState = {
  trackPosition: 0,
  playbackRate: 1,
  distanceMode: 0,
  neoViewTarget: null,
  track: null,
  closestNeo: null,
  pullbackActive: false,
};

function clampUnit(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(Math.max(value, 0), 1);
}

export function createSceneStore(
  initial: SceneState = INITIAL_SCENE_STATE,
): SceneStore {
  let state = initial;
  const listeners = new Set<() => void>();

  function update(patch: Partial<SceneState>): void {
    const changed = (Object.keys(patch) as (keyof SceneState)[]).some(
      (key) => patch[key] !== state[key],
    );
    if (!changed) return;
    state = { ...state, ...patch };
    for (const listener of [...listeners]) listener();
  }

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setTrackPosition: (value) => update({ trackPosition: clampUnit(value) }),
    setPlaybackRate: (value) =>
      update({
        playbackRate: Number.isFinite(value) && value > 0 ? value : 1,
      }),
    setDistanceMode: (value) => update({ distanceMode: clampUnit(value) }),
    setNeoViewTarget: (value) => update({ neoViewTarget: value }),
    setTrack: (value) => update({ track: value }),
    setClosestNeo: (value) => update({ closestNeo: value }),
    setPullbackActive: (value) => update({ pullbackActive: value }),
  };
}

/** The one store the Scene and its HUD share. */
export const sceneStore: SceneStore = createSceneStore();
