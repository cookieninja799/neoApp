"use client";

import { useSyncExternalStore } from "react";

export type SceneAvailability =
  | "checking"
  | "available"
  | "no-webgl"
  | "scene-error";

let cachedWebGLSupport: boolean | null = null;
let sceneErrorOccurred = false;
const listeners = new Set<() => void>();

function detectWebGLSupport(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return true;
  }

  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ??
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false }) ??
      canvas.getContext("experimental-webgl");

    if (!gl) {
      return false;
    }

    if ("getExtension" in gl && typeof gl.getExtension === "function") {
      const loseContext = gl.getExtension("WEBGL_lose_context");
      if (loseContext && typeof loseContext.loseContext === "function") {
        loseContext.loseContext();
      }
    }

    return true;
  } catch {
    return false;
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getClientSnapshot(): SceneAvailability {
  if (sceneErrorOccurred) {
    return "scene-error";
  }
  if (cachedWebGLSupport === null) {
    cachedWebGLSupport = detectWebGLSupport();
  }
  return cachedWebGLSupport ? "available" : "no-webgl";
}

function getServerSnapshot(): SceneAvailability {
  return "checking";
}

export function reportSceneError(): void {
  if (sceneErrorOccurred) {
    return;
  }
  sceneErrorOccurred = true;
  for (const listener of listeners) {
    listener();
  }
}

export function useSceneAvailability(): SceneAvailability {
  return useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
}
