import { describe, expect, it, vi } from "vitest";
import { createSceneStore } from "@/lib/scene/sceneState";

describe("scene state", () => {
  it("starts at the Earth end, real time, true distances, no NEO view", () => {
    const state = createSceneStore().getState();
    expect(state.trackPosition).toBe(0);
    expect(state.playbackRate).toBe(1);
    expect(state.distanceMode).toBe(0);
    expect(state.neoViewTarget).toBeNull();
  });

  it("each setter changes only its own field", () => {
    const store = createSceneStore();
    const before = store.getState();

    store.setTrackPosition(0.4);
    expect(store.getState()).toEqual({ ...before, trackPosition: 0.4 });

    store.setPlaybackRate(20);
    expect(store.getState()).toEqual({
      ...before,
      trackPosition: 0.4,
      playbackRate: 20,
    });

    store.setDistanceMode(1);
    expect(store.getState().distanceMode).toBe(1);
    expect(store.getState().playbackRate).toBe(20);
    expect(store.getState().trackPosition).toBe(0.4);

    store.setNeoViewTarget("3542519");
    expect(store.getState().neoViewTarget).toBe("3542519");
    expect(store.getState().distanceMode).toBe(1);

    store.setNeoViewTarget(null);
    expect(store.getState().neoViewTarget).toBeNull();
  });

  it("keeps values in range: position and mode in [0, 1], rate positive", () => {
    const store = createSceneStore();
    store.setTrackPosition(7);
    expect(store.getState().trackPosition).toBe(1);
    store.setTrackPosition(-3);
    expect(store.getState().trackPosition).toBe(0);
    store.setTrackPosition(Number.NaN);
    expect(store.getState().trackPosition).toBe(0);

    store.setDistanceMode(2);
    expect(store.getState().distanceMode).toBe(1);

    store.setPlaybackRate(0);
    expect(store.getState().playbackRate).toBe(1);
    store.setPlaybackRate(-4);
    expect(store.getState().playbackRate).toBe(1);
    store.setPlaybackRate(Number.POSITIVE_INFINITY);
    expect(store.getState().playbackRate).toBe(1);
  });

  it("notifies subscribers only when something changed, and keeps the snapshot", () => {
    const store = createSceneStore();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    store.setTrackPosition(0.5);
    expect(listener).toHaveBeenCalledTimes(1);

    const snapshot = store.getState();
    store.setTrackPosition(0.5);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(store.getState()).toBe(snapshot);

    unsubscribe();
    store.setTrackPosition(0.6);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
