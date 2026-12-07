"use client";

import { useSyncExternalStore } from "react";
import { INITIAL_SCENE_STATE, sceneStore, type SceneState } from "./sceneState";

/** The whole Scene state, re-rendering when any field changes. */
export function useSceneState(): SceneState {
  return useSyncExternalStore(
    sceneStore.subscribe,
    sceneStore.getState,
    () => INITIAL_SCENE_STATE,
  );
}
