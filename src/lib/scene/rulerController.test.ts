import { describe, expect, it, vi } from "vitest";
import { createSceneStore } from "@/lib/scene/sceneState";
import {
  createRulerController,
  MAX_FRAME_SECONDS,
  nextArrival,
  nextArrivalWords,
} from "@/lib/scene/rulerController";
import {
  RUN_END_PAST_FARTHEST,
  dayPaceMultiple,
  lightSecondsAtEarthRadii,
  pulseRadiusEarthRadii,
} from "@/lib/scene/ruler";
import { CLOSE_PASS_DAY, FAR_DAY } from "@/lib/scene/space.fixtures";
import {
  EARTH_RADII_PER_LUNAR_DISTANCE,
  EARTH_RADIUS_KM,
  LIGHT_SECONDS_PER_LUNAR_DISTANCE,
  TRUE_LAYOUT,
  mapNeosToSpace,
} from "@/lib/scene/space";
import { createCameraTrack, getTodayStop, type CameraTrack } from "@/lib/scene/track";
import { toTrackInput } from "@/lib/scene/trackAdapter";
import type { Neo } from "@/lib/neo/types";

const track = createCameraTrack({
  aspect: 16 / 9,
  neos: [
    { id: "n1", distance: 30, radius: 1e-5 },
    { id: "n2", distance: 9000, radius: 1e-5 },
  ],
});

function dayTrack(neos: readonly Neo[]): CameraTrack {
  return createCameraTrack(toTrackInput(mapNeosToSpace(neos, TRUE_LAYOUT), 16 / 10));
}

function setup(reduced = false, at: CameraTrack = track) {
  const store = createSceneStore();
  store.setTrack(at);
  store.setTrackPosition(0.42);
  const interrupt = vi.fn();
  const ruler = createRulerController(store, interrupt);
  ruler.setReducedMotion(reduced);
  return { store, ruler, interrupt };
}

/** Run frames of `frame` seconds until the run stops (or `limit` seconds). */
function runFor(ruler: ReturnType<typeof setup>["ruler"], seconds: number, frame = 1 / 60) {
  for (let t = 0; t < seconds; t += frame) ruler.tick(frame);
}

describe("ruler controller: a still camera (guided-tour 04)", () => {
  it("starts idle at the 1x multiple and nothing runs until Play", () => {
    const { ruler, store } = setup();
    expect(ruler.getState().status).toBe("idle");
    ruler.tick(1);
    expect(store.getState().trackPosition).toBe(0.42);
    expect(ruler.getState().traveledLightSeconds).toBe(0);
  });

  it("the camera's pose is the same at every tick of a run", () => {
    const { ruler, store } = setup();
    const setPosition = vi.spyOn(store, "setTrackPosition");
    ruler.setMultiple(20);
    ruler.play();
    for (let i = 0; i < 30; i += 1) {
      ruler.tick(0.05);
      expect(store.getState().trackPosition).toBe(0.42);
    }
    expect(setPosition).not.toHaveBeenCalled();
  });

  it("the pulse's radius is the light distance traveled at the rate, not the camera's distance", () => {
    const { ruler } = setup();
    ruler.setMultiple(20);
    ruler.play();
    ruler.tick(0.05);
    // 0.05 s at 20x is 1 light-second: about 0.78 lunar distance from Earth.
    expect(ruler.getState().traveledLightSeconds).toBeCloseTo(1, 9);
    expect(pulseRadiusEarthRadii(ruler.getState().traveledLightSeconds)).toBeCloseTo(
      (1 / LIGHT_SECONDS_PER_LUNAR_DISTANCE) * EARTH_RADII_PER_LUNAR_DISTANCE,
      6,
    );
  });

  it("play stops a pull-back (the camera stays where it is)", () => {
    const { ruler, interrupt } = setup();
    ruler.play();
    expect(interrupt).toHaveBeenCalled();
  });

  it("pause holds the clock; toggle resumes", () => {
    const { ruler } = setup();
    ruler.setMultiple(20);
    ruler.play();
    ruler.tick(0.05);
    ruler.pause();
    const traveled = ruler.getState().traveledLightSeconds;
    ruler.tick(1);
    expect(ruler.getState().traveledLightSeconds).toBe(traveled);
    expect(ruler.getState().status).toBe("paused");
    ruler.toggle();
    expect(ruler.getState().status).toBe("running");
    ruler.toggle();
    expect(ruler.getState().status).toBe("paused");
  });

  it("stop returns to idle and keeps the last reading until the next Play", () => {
    const { ruler } = setup();
    ruler.setMultiple(200);
    ruler.play();
    ruler.tick(0.05);
    const traveled = ruler.getState().traveledLightSeconds;
    expect(traveled).toBeGreaterThan(0);
    ruler.stop();
    expect(ruler.getState().status).toBe("idle");
    expect(ruler.getState().traveledLightSeconds).toBe(traveled);
    ruler.play();
    expect(ruler.getState().traveledLightSeconds).toBe(0);
  });

  it("a rate change keeps the clock", () => {
    const { ruler } = setup();
    ruler.setMultiple(20);
    ruler.play();
    ruler.tick(0.05);
    const traveled = ruler.getState().traveledLightSeconds;
    ruler.setMultiple(200);
    expect(ruler.getState().traveledLightSeconds).toBe(traveled);
    expect(ruler.getState().multiple).toBe(200);
    expect(ruler.getState().status).toBe("running");
  });

  it("ends once the front has passed the farthest NEO, keeping its reading", () => {
    const { ruler } = setup();
    ruler.setMultiple(1e6);
    ruler.play();
    ruler.tick(MAX_FRAME_SECONDS);
    expect(ruler.getState().status).toBe("idle");
    expect(ruler.getState().traveledLightSeconds).toBeGreaterThanOrEqual(
      lightSecondsAtEarthRadii(9000) * RUN_END_PAST_FARTHEST,
    );
  });

  it("caps a long frame so a hidden tab does not jump", () => {
    const { ruler } = setup();
    ruler.setMultiple(20);
    ruler.play();
    ruler.tick(60);
    expect(ruler.getState().traveledLightSeconds).toBeCloseTo(MAX_FRAME_SECONDS * 20, 9);
  });

  it("under reduced motion nothing runs on its own", () => {
    const { ruler, store } = setup(true);
    ruler.play();
    ruler.playTour();
    ruler.toggle();
    ruler.tick(1);
    expect(ruler.getState().status).toBe("idle");
    expect(store.getState().trackPosition).toBe(0.42);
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
    ruler.play();
    expect(ruler.getState().status).toBe("running");
    store.setNeoViewTarget("n1");
    ruler.tick(0.05);
    expect(ruler.getState().status).toBe("idle");
  });

  it("does nothing without a track", () => {
    const store = createSceneStore();
    const ruler = createRulerController(store, () => {});
    ruler.play();
    ruler.playTour();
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

describe("ruler controller: the tour's light beat", () => {
  it("on the close-pass day runs at 1x the whole way, camera still", () => {
    const { ruler, store } = setup(false, dayTrack(CLOSE_PASS_DAY));
    ruler.playTour();
    expect(ruler.getState().multiple).toBe(1);
    runFor(ruler, 1.3);
    expect(ruler.getState().traveledLightSeconds).toBeGreaterThan(LIGHT_SECONDS_PER_LUNAR_DISTANCE);
    runFor(ruler, 12);
    expect(ruler.getState().multiple).toBe(1);
    expect(ruler.getState().status).toBe("idle");
    expect(store.getState().trackPosition).toBe(0.42);
  });

  it("on the far day runs at 1x through the Moon's orbit, then at the day pace, and ends within 12 s", () => {
    const at = dayTrack(FAR_DAY);
    const { ruler, store } = setup(false, at);
    ruler.playTour();
    runFor(ruler, 1.2);
    expect(ruler.getState().multiple).toBe(1);
    runFor(ruler, 0.2);
    expect(ruler.getState().multiple).toBe(dayPaceMultiple(getTodayStop(at).distance));
    runFor(ruler, 12 - 1.4);
    expect(ruler.getState().status).toBe("idle");
    const farthest = Math.max(...at.neoStops.map((stop) => stop.neoDistance));
    expect(ruler.getState().traveledLightSeconds).toBeGreaterThan(lightSecondsAtEarthRadii(farthest));
    expect(store.getState().trackPosition).toBe(0.42);
  });

  it("reset leaves the tour's run: idle, the clock at zero, the visitor's rate back", () => {
    const { ruler } = setup(false, dayTrack(FAR_DAY));
    ruler.setMultiple(200);
    ruler.playTour();
    runFor(ruler, 2);
    expect(ruler.getState().multiple).not.toBe(200);
    ruler.reset();
    expect(ruler.getState()).toEqual({ status: "idle", multiple: 200, traveledLightSeconds: 0 });
  });
});

describe("the next NEO the light reaches (guided-tour 26)", () => {
  /** A NEO `seconds` of light from Earth (light covers 299,792.458 km a second). */
  function neoAt(neoId: string, seconds: number) {
    return { neoId, name: `(${neoId})`, neoDistance: (seconds * 299792.458) / EARTH_RADIUS_KM };
  }
  const day = [neoAt("c", 150), neoAt("a", 18), neoAt("b", 35)];

  it("is the nearest NEO not yet reached, with its seconds left", () => {
    const first = nextArrival(day, 4.3);
    expect(first?.name).toBe("(a)");
    expect(first?.remainingSeconds).toBeCloseTo(13.7, 6);

    const second = nextArrival(day, 20);
    expect(second?.name).toBe("(b)");
    expect(second?.remainingSeconds).toBeCloseTo(15, 6);
  });

  it("is none once every NEO is reached, and on a day with no NEOs", () => {
    expect(nextArrival(day, 151)).toBeNull();
    expect(nextArrival([], 0)).toBeNull();
  });

  it("has words only while a run holds the line, and none once all are reached", () => {
    const words = (status: "idle" | "running" | "paused", traveledLightSeconds: number) =>
      nextArrivalWords({ status, traveledLightSeconds }, day);
    expect(words("running", 0)).toBe("Next to be reached: (a), in 18 s");
    expect(words("paused", 4.3)).toBe("Next to be reached: (a), in 13.7 s");
    expect(words("running", 151)).toBeNull();
    // Stopped, or never started: the light is not on its way to anything.
    expect(words("idle", 4.3)).toBeNull();
    expect(words("paused", 0)).toBeNull();
  });

  it("names the NEO as the day names it, not by its id, on the Scene's own track", () => {
    const stops = dayTrack(FAR_DAY).neoStops;
    expect(nextArrivalWords({ status: "running", traveledLightSeconds: 0 }, stops)).toContain(
      "Next to be reached: (fixture far 1), in ",
    );
  });

  it("breaks a tie by id, whatever order the day lists them in", () => {
    expect(nextArrival([neoAt("y", 40), neoAt("x", 40)], 0)?.name).toBe("(x)");
    expect(nextArrival([neoAt("x", 40), neoAt("y", 40)], 0)?.name).toBe("(x)");
  });
});
