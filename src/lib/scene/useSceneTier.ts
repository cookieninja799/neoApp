"use client";

/**
 * Browser hook exposing the Scene's tier flags from one place.
 *
 * Keeps DOM reads thin (`window.innerWidth`, `matchMedia`) and delegates the
 * entire tier decision to `resolveSceneTier` in `./tier`. Safe on the server
 * and before the first browser read via `useSyncExternalStore`.
 */

import { useSyncExternalStore } from "react";
import {
  PHONE_WIDTH_BREAKPOINT_PX,
  resolveSceneTier,
  type SceneTier,
} from "./tier";

export const COARSE_POINTER_QUERY = "(pointer: coarse)";
export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const SERVER_SCENE_TIER: SceneTier = resolveSceneTier({
  viewportWidth: PHONE_WIDTH_BREAKPOINT_PX,
  pointer: "fine",
  reducedMotion: false,
});

let cachedClientSnapshot: SceneTier = SERVER_SCENE_TIER;

function readMediaQuery(query: string): MediaQueryList | null {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return null;
  }
  try {
    return window.matchMedia(query);
  } catch {
    return null;
  }
}

function sameTier(a: SceneTier, b: SceneTier): boolean {
  return (
    a.phone === b.phone &&
    a.reducedMotion === b.reducedMotion &&
    a.dprCap === b.dprCap &&
    a.frameloop === b.frameloop &&
    a.allowsAutoMotion === b.allowsAutoMotion
  );
}

function readBrowserTier(): SceneTier {
  if (typeof window === "undefined") {
    return SERVER_SCENE_TIER;
  }

  const coarse = readMediaQuery(COARSE_POINTER_QUERY)?.matches ?? false;
  const reducedMotion = readMediaQuery(REDUCED_MOTION_QUERY)?.matches ?? false;

  return resolveSceneTier({
    viewportWidth: window.innerWidth,
    pointer: coarse ? "coarse" : "fine",
    reducedMotion,
  });
}

function subscribeMediaQuery(
  mql: MediaQueryList | null,
  listener: () => void,
): () => void {
  if (!mql) {
    return () => {};
  }
  if (typeof mql.addEventListener === "function") {
    mql.addEventListener("change", listener);
    return () => {
      mql.removeEventListener("change", listener);
    };
  }
  if (typeof mql.addListener === "function") {
    mql.addListener(listener);
    return () => {
      mql.removeListener(listener);
    };
  }
  return () => {};
}

export function getSceneTierSnapshot(): SceneTier {
  const next = readBrowserTier();
  if (!sameTier(cachedClientSnapshot, next)) {
    cachedClientSnapshot = next;
  }
  return cachedClientSnapshot;
}

function getServerSceneTierSnapshot(): SceneTier {
  return SERVER_SCENE_TIER;
}

export function subscribeSceneTier(listener: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleChange = () => {
    listener();
  };

  window.addEventListener("resize", handleChange);
  const unsubscribeCoarse = subscribeMediaQuery(
    readMediaQuery(COARSE_POINTER_QUERY),
    handleChange,
  );
  const unsubscribeMotion = subscribeMediaQuery(
    readMediaQuery(REDUCED_MOTION_QUERY),
    handleChange,
  );

  return () => {
    window.removeEventListener("resize", handleChange);
    unsubscribeCoarse();
    unsubscribeMotion();
  };
}

/**
 * Returns the active Scene tier (`phone`, `reducedMotion`, `dprCap`,
 * `frameloop`, `allowsAutoMotion`), updating live on viewport resize and
 * pointer/reduced-motion media query changes.
 */
export function useSceneTier(): SceneTier {
  return useSyncExternalStore(
    subscribeSceneTier,
    getSceneTierSnapshot,
    getServerSceneTierSnapshot,
  );
}
