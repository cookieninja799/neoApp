import { describe, expect, it, vi } from "vitest";
import { createSceneStore } from "@/lib/scene/sceneState";
import { createRulerController, MAX_FRAME_SECONDS } from "@/lib/scene/rulerController";
import { distanceAtTrackPosition } from "@/lib/scene/readout";
import {
  EARTH_RADII_PER_LUNAR_DISTANCE,
  LIGHT_SECONDS_PER_LUNAR_DISTANCE,
} from "@/lib/scene/space";
import { createCameraTrack } from "@/lib/scene/track";

const track = createCameraTrack({
  aspect: 16 / 9,
  neos: [
    { id: "n1", distance: 30, radius: 1e-5 },
    { id: "n2", distance: 9000, radius: 1e-5 },
  ],
});

function setup(reduced = false) {
  const store = createSceneStore();
  store.setTrack(track);
  store.setTrackPosition(0);
  const interrupt = vi.fn();
  const ruler = createRulerController(store, interrupt);
  ruler.setReducedMotion(reduced);
  return { store, ruler, interrupt };
}

describe("ruler controller", () => {
  it("starts idle at the 1x multiple and nothing runs until Play", () => {
    const { ruler, store } = setup();
    expect(ruler.getState().status).toBe("idle");
    ruler.tick(1);
    expect(store.getState().trackPosition).toBe(0);
  });

  it("play runs the camera at the multiple and stops a pull-back", () => {
    const { ruler, store, interrupt } = setup();
    ruler.setMultiple(20);
    ruler.play();
    expect(interrupt).toHaveBeenCalled();
    const start = distanceAtTrackPosition(track, 0);
    ruler.tick(0.05);
    const after = distanceAtTrackPosition(track, store.getState().trackPosition);
    // 0.05 s at 20x is 1 light-second: about 0.78 lunar distance.
    expect(after - start).toBeCloseTo(
      (1 / LIGHT_SECONDS_PER_LUNAR_DISTANCE) * EARTH_RADII_PER_LUNAR_DISTANCE,
      3,
    );
    expect(ruler.getState().traveledLightSeconds).toBeCloseTo(1, 9);
  });

  it("pause holds the camera and the clock; toggle resumes", () => {
    const { ruler, store } = setup();
    ruler.setMultiple(20);
    ruler.play();
    ruler.tick(0.05);
    ruler.pause();
    const u = store.getState().trackPosition;
    ruler.tick(1);
    expect(store.getState().trackPosition).toBe(u);
    expect(ruler.getState().status).toBe("paused");
    ruler.toggle();
    expect(ruler.getState().status).toBe("running");
    ruler.toggle();
    expect(ruler.getState().status).toBe("paused");
  });

  it("stop returns to idle, keeps the last reading and leaves the camera where it is", () => {
    const { ruler, store } = setup();
    ruler.setMultiple(200);
    ruler.play();
    ruler.tick(0.05);
    const u = store.getState().trackPosition;
    const traveled = ruler.getState().traveledLightSeconds;
    expect(traveled).toBeGreaterThan(0);
    ruler.stop();
    expect(ruler.getState().status).toBe("idle");
    expect(ruler.getState().traveledLightSeconds).toBe(traveled);
    ruler.play();
    expect(ruler.getState().traveledLightSeconds).toBe(0);
    ruler.stop();
    expect(store.getState().trackPosition).toBe(u);
  });

  it("a rate change keeps the camera and the clock", () => {
    const { ruler, store } = setup();
    ruler.setMultiple(20);
    ruler.play();
    ruler.tick(0.05);
    const u = store.getState().trackPosition;
    const traveled = ruler.getState().traveledLightSeconds;
    ruler.setMultiple(200);
    expect(store.getState().trackPosition).toBe(u);
    expect(ruler.getState().traveledLightSeconds).toBe(traveled);
    expect(ruler.getState().multiple).toBe(200);
    expect(ruler.getState().status).toBe("running");
  });

  it("runs on to the end of the track and then stops", () => {
    const { ruler, store } = setup();
    ruler.setMultiple(1e6);
    ruler.play();
    ruler.tick(MAX_FRAME_SECONDS);
    expect(store.getState().trackPosition).toBe(1);
    expect(ruler.getState().status).toBe("idle");
  });

  it("caps a long frame so a hidden tab does not jump", () => {
    const { ruler } = setup();
    ruler.setMultiple(20);
    ruler.play();
    ruler.tick(60);
    expect(ruler.getState().traveledLightSeconds).toBeCloseTo(
      MAX_FRAME_SECONDS * 20,
      9,
    );
  });

  it("play from the end of the track starts again from Earth", () => {
    const { ruler, store } = setup();
    store.setTrackPosition(1);
    ruler.setMultiple(20);
    ruler.play();
    ruler.tick(0.05);
    expect(store.getState().trackPosition).toBeLessThan(0.5);
  });

  it("under reduced motion nothing runs on its own", () => {
    const { ruler, store } = setup(true);
    ruler.play();
    ruler.toggle();
    ruler.tick(1);
    expect(ruler.getState().status).toBe("idle");
    expect(store.getState().trackPosition).toBe(0);
  });

  it("turning reduced motion on stops a run", () => {
    const { ruler } = setup();
    ruler.play();
    ruler.setReducedMotion(true);
    expect(ruler.getState().status).toBe("idle");
  });

  it("does not start in a NEO view, and stops when one opens", () => {
    const { ruler, store } = setup();
    store.setNeoViewTarget("n1");
    ruler.play();
    expect(ruler.getState().status).toBe("idle");
    store.setNeoViewTarget(null);
    ruler.setMultiple(20);
    ruler.play();
    expect(ruler.getState().status).toBe("running");
    store.setNeoViewTarget("n1");
    const u = store.getState().trackPosition;
    ruler.tick(0.05);
    expect(ruler.getState().status).toBe("idle");
    expect(store.getState().trackPosition).toBe(u);
  });

  it("does nothing without a track", () => {
    const store = createSceneStore();
    const ruler = createRulerController(store, () => {});
    ruler.play();
    expect(ruler.getState().status).toBe("idle");
  });

  it("notifies subscribers on a change and not on a no-op", () => {
    const { ruler } = setup();
    const listener = vi.fn();
    const off = ruler.subscribe(listener);
    ruler.stop();
    expect(listener).not.toHaveBeenCalled();
    ruler.play();
    expect(listener).toHaveBeenCalled();
    off();
  });

  it("ignores a bad multiple", () => {
    const { ruler } = setup();
    ruler.setMultiple(Number.NaN);
    ruler.setMultiple(-5);
    ruler.setMultiple(0);
    expect(ruler.getState().multiple).toBe(1);
  });
});
