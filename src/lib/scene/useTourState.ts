"use client";

import { useSyncExternalStore } from "react";
import {
  tourController as sharedTourController,
  type TourController,
  type TourState,
} from "./tourController";

/**
 * The tour's state, re-rendering on its discrete changes (`phase`, `beat`, `stepSeq`, the exit
 * flags). The elapsed timers (`beatElapsedSec`, `autoStepElapsedSec`) advance silently in
 * `tourController.tick`, so React does not re-render every frame: read `getState()` in a frame
 * loop when the running time is needed.
 */
export function useTourState(
  controller: TourController = sharedTourController,
): TourState {
  return useSyncExternalStore(
    controller.subscribe,
    controller.getState,
    controller.getState,
  );
}
