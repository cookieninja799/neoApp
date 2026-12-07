"use client";

import { useSyncExternalStore } from "react";
import { INITIAL_RULER_STATE, rulerController, type RulerState } from "./rulerController";

/** The ruler's status, multiple and clock, re-rendering when any changes. */
export function useRulerState(): RulerState {
  return useSyncExternalStore(
    rulerController.subscribe,
    rulerController.getState,
    () => INITIAL_RULER_STATE,
  );
}
