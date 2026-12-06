import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DESKTOP_DPR_CAP, PHONE_DPR_CAP } from "@/lib/scene/tier";
import {
  COARSE_POINTER_QUERY,
  getSceneTierSnapshot,
  REDUCED_MOTION_QUERY,
  subscribeSceneTier,
  useSceneTier,
} from "@/lib/scene/useSceneTier";

interface FakeMediaQueryList {
  matches: boolean;
  addEventListener: (type: string, listener: () => void) => void;
  removeEventListener: (type: string, listener: () => void) => void;
  emit: (matches: boolean) => void;
  listenerCount: () => number;
}

function createFakeMediaQueryList(initialMatches: boolean): FakeMediaQueryList {
  const listeners = new Set<() => void>();
  const mql: FakeMediaQueryList = {
    matches: initialMatches,
    addEventListener(_type, listener) {
      listeners.add(listener);
    },
    removeEventListener(_type, listener) {
      listeners.delete(listener);
    },
    emit(nextMatches: boolean) {
      mql.matches = nextMatches;
      for (const listener of listeners) {
        listener();
      }
    },
    listenerCount() {
      return listeners.size;
    },
  };
  return mql;
}

function createFakeWindow(options: {
  innerWidth: number;
  coarsePointer: boolean;
  reducedMotion: boolean;
}) {
  const resizeListeners = new Set<() => void>();
  const coarseMql = createFakeMediaQueryList(options.coarsePointer);
  const motionMql = createFakeMediaQueryList(options.reducedMotion);

  const fakeWindow = {
    innerWidth: options.innerWidth,
    matchMedia(query: string) {
      if (query === COARSE_POINTER_QUERY) return coarseMql;
      if (query === REDUCED_MOTION_QUERY) return motionMql;
      return createFakeMediaQueryList(false);
    },
    addEventListener(type: string, listener: () => void) {
      if (type === "resize") resizeListeners.add(listener);
    },
    removeEventListener(type: string, listener: () => void) {
      if (type === "resize") resizeListeners.delete(listener);
    },
  };

  return {
    fakeWindow,
    coarseMql,
    motionMql,
    resizeTo(nextWidth: number) {
      fakeWindow.innerWidth = nextWidth;
      for (const listener of resizeListeners) {
        listener();
      }
    },
    resizeListenerCount() {
      return resizeListeners.size;
    },
  };
}

function TierProbe() {
  const tier = useSceneTier();
  return <div data-tier={JSON.stringify(tier)} />;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useSceneTier", () => {
  it("renders safely on the server when window is undefined", () => {
    const html = renderToStaticMarkup(<TierProbe />);

    expect(html).toContain("&quot;phone&quot;:false");
    expect(html).toContain("&quot;reducedMotion&quot;:false");
    expect(html).toContain(`&quot;dprCap&quot;:${DESKTOP_DPR_CAP}`);
    expect(html).toContain("&quot;frameloop&quot;:&quot;always&quot;");
    expect(html).toContain("&quot;allowsAutoMotion&quot;:true");
  });

  it("reads innerWidth, coarse pointer, and reduced motion from window", () => {
    const { fakeWindow } = createFakeWindow({
      innerWidth: 390,
      coarsePointer: true,
      reducedMotion: true,
    });
    vi.stubGlobal("window", fakeWindow);

    const tier = getSceneTierSnapshot();

    expect(tier).toEqual({
      phone: true,
      reducedMotion: true,
      dprCap: PHONE_DPR_CAP,
      frameloop: "demand",
      allowsAutoMotion: false,
    });
  });

  it("returns the same object reference when inputs have not changed tier", () => {
    const { fakeWindow } = createFakeWindow({
      innerWidth: 1280,
      coarsePointer: false,
      reducedMotion: false,
    });
    vi.stubGlobal("window", fakeWindow);

    const first = getSceneTierSnapshot();
    fakeWindow.innerWidth = 1400;
    const second = getSceneTierSnapshot();

    expect(second).toBe(first);
  });

  it("notifies subscribers on resize and media query changes, and cleans up on unsubscribe", () => {
    const env = createFakeWindow({
      innerWidth: 1280,
      coarsePointer: false,
      reducedMotion: false,
    });
    vi.stubGlobal("window", env.fakeWindow);

    const onChange = vi.fn();
    const unsubscribe = subscribeSceneTier(onChange);

    expect(getSceneTierSnapshot().phone).toBe(false);
    expect(getSceneTierSnapshot().reducedMotion).toBe(false);

    // Resize below phone breakpoint -> triggers notification and flips to phone tier
    env.resizeTo(390);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(getSceneTierSnapshot().phone).toBe(true);
    expect(getSceneTierSnapshot().dprCap).toBe(PHONE_DPR_CAP);

    // Resize back to desktop -> flips back
    env.resizeTo(1280);
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(getSceneTierSnapshot().phone).toBe(false);

    // Coarse pointer turns on -> phone tier even on wide viewport
    env.coarseMql.emit(true);
    expect(onChange).toHaveBeenCalledTimes(3);
    expect(getSceneTierSnapshot().phone).toBe(true);

    // Reduced motion turns on -> frameloop switches to demand
    env.motionMql.emit(true);
    expect(onChange).toHaveBeenCalledTimes(4);
    expect(getSceneTierSnapshot().reducedMotion).toBe(true);
    expect(getSceneTierSnapshot().frameloop).toBe("demand");
    expect(getSceneTierSnapshot().allowsAutoMotion).toBe(false);

    // Unsubscribe removes all DOM listeners
    unsubscribe();
    expect(env.resizeListenerCount()).toBe(0);
    expect(env.coarseMql.listenerCount()).toBe(0);
    expect(env.motionMql.listenerCount()).toBe(0);
  });
});
