import { beforeEach, describe, expect, it } from "vitest";
import { mapNeosToSpace } from "@/lib/scene/space";
import { CLOSE_PASS_DAY, FAR_DAY } from "@/lib/scene/space.fixtures";
import {
  DEFAULT_PULLBACK_DURATION_SEC,
  createCameraTrack,
  getTodayStop,
  type CameraTrack,
} from "@/lib/scene/track";
import { toTrackInput } from "@/lib/scene/trackAdapter";
import { createSceneStore, type SceneStore } from "@/lib/scene/sceneState";
import {
  createTrackController,
  easeTourPullback,
  pinchDeltaU,
  wheelDeltaU,
  type TrackController,
} from "@/lib/scene/trackController";

function buildTrack(aspect = 1.6): CameraTrack {
  return createCameraTrack(toTrackInput(mapNeosToSpace(FAR_DAY), aspect));
}

let clock = 0;
let store: SceneStore;
let controller: TrackController;
let track: CameraTrack;

function advance(ms: number): void {
  clock += ms;
  controller.tick();
}

beforeEach(() => {
  clock = 1000;
  store = createSceneStore();
  controller = createTrackController(store, () => clock);
  track = buildTrack();
  controller.setTrack(track);
});

const earthU = () => track.trackStops.find((s) => s.kind === "earth")!.trackPosition;
const todayU = () => getTodayStop(track).trackPosition;

describe("the opening (guided-tour 01)", () => {
  it("opens on Earth and waits for the tour's step (no pull-back on load)", () => {
    controller.open({ reducedMotion: false });
    expect(store.getState().trackPosition).toBeCloseTo(earthU(), 9);
    expect(store.getState().pullbackActive).toBe(false);

    advance(10_000);
    expect(store.getState().trackPosition).toBeCloseTo(earthU(), 9);
    expect(store.getState().pullbackActive).toBe(false);
  });

  it("plays a pull-back with a given duration (12 seconds for beat 2)", () => {
    controller.open({ reducedMotion: false });
    controller.pullback({ durationSec: 12 });
    expect(store.getState().pullbackActive).toBe(true);

    advance(6000);
    const mid = store.getState().trackPosition;
    expect(mid).toBeGreaterThan(earthU());
    expect(mid).toBeLessThan(todayU());
    expect(store.getState().pullbackActive).toBe(true);

    advance(6000);
    expect(store.getState().pullbackActive).toBe(false);
    expect(store.getState().trackPosition).toBeCloseTo(todayU(), 9);
  });

  it("tour-owned pull-back keeps going on interrupt (drag) and holds/resumes on panel open/close", () => {
    controller.open({ reducedMotion: false });
    controller.pullback({ durationSec: 12, tourOwned: true });
    advance(3000);
    expect(controller.interrupt()).toBe(false);
    expect(store.getState().pullbackActive).toBe(true);

    controller.pauseTourMove();
    const heldAt = store.getState().trackPosition;
    advance(10_000);
    expect(store.getState().trackPosition).toBe(heldAt);

    controller.resumeTourMove();
    advance(9000);
    expect(store.getState().trackPosition).toBeCloseTo(todayU(), 9);
  });

  it("plays a default pull-back in at most 6 seconds when no duration is passed", () => {
    controller.open({ reducedMotion: false });
    controller.pullback();
    advance(2000);
    expect(store.getState().pullbackActive).toBe(true);
    advance(DEFAULT_PULLBACK_DURATION_SEC * 1000);
    expect(store.getState().pullbackActive).toBe(false);
    expect(store.getState().trackPosition).toBeCloseTo(todayU(), 9);
  });

  it("replaying beat 2 from Today eases smoothly to Earth then pulls back (no hard cut)", () => {
    controller.open({ reducedMotion: false });
    controller.setPosition(todayU());
    controller.pullback({ durationSec: 12, tourOwned: true, fromEarth: true });
    // Still at Today on the starting frame (no jump to Earth).
    expect(store.getState().trackPosition).toBeCloseTo(todayU(), 9);
    // Halfway back to Earth.
    advance(400);
    expect(store.getState().trackPosition).toBeLessThan(todayU());
    expect(store.getState().trackPosition).toBeGreaterThan(earthU());
    // Reaches Earth, then starts pulling back to Today over 12 seconds.
    advance(500);
    expect(store.getState().trackPosition).toBeCloseTo(earthU(), 4);
    advance(6000);
    expect(store.getState().trackPosition).toBeGreaterThan(earthU());
    expect(store.getState().trackPosition).toBeLessThan(todayU());
    advance(6500);
    expect(store.getState().trackPosition).toBeCloseTo(todayU(), 9);
  });

  it("pausing and resuming during the first 0.8 s leg of a replayed beat 2 keeps the queued 12 s pull-back", () => {
    controller.open({ reducedMotion: false });
    controller.setPosition(todayU());
    controller.pullback({ durationSec: 12, tourOwned: true, fromEarth: true });
    advance(300); // mid-way returning to Earth
    controller.pauseTourMove();
    const heldPos = store.getState().trackPosition;
    advance(5000);
    expect(store.getState().trackPosition).toBe(heldPos);

    controller.resumeTourMove();
    advance(600); // finishes return to Earth and starts the queued 12 s pull-back
    expect(store.getState().pullbackActive).toBe(true);
    advance(12_500);
    expect(store.getState().trackPosition).toBeCloseTo(todayU(), 9);
    expect(store.getState().pullbackActive).toBe(false);
  });

  it("easeToStop('today') lands on Today even on a one-NEO close day where 'today' merged into 'moon'", () => {
    const oneCloseNeo = [CLOSE_PASS_DAY[0]]; // 0.3 LD -> 'today' merges into 'moon'
    const closeTrack = createCameraTrack(toTrackInput(mapNeosToSpace(oneCloseNeo), 1.6));
    expect(closeTrack.trackStops.some((s) => s.id === "today")).toBe(false);

    const s = createSceneStore();
    let t = 1000;
    const c = createTrackController(s, () => t);
    c.setTrack(closeTrack);
    c.open({ reducedMotion: false });
    const startU = s.getState().trackPosition;
    c.easeToStop("today");
    t += DEFAULT_PULLBACK_DURATION_SEC * 1000;
    c.tick();
    expect(s.getState().trackPosition).toBeGreaterThan(startU);
    expect(s.getState().trackPosition).toBeCloseTo(getTodayStop(closeTrack).trackPosition, 9);
    expect(s.getState().neoViewTarget).toBeNull();
  });

  it("reduced motion opens on Earth, still; nothing starts on its own", () => {
    controller.setReducedMotion(true);
    controller.open({ reducedMotion: true });
    expect(store.getState().trackPosition).toBeCloseTo(earthU(), 9);
    expect(store.getState().pullbackActive).toBe(false);
    advance(10_000);
    expect(store.getState().trackPosition).toBeCloseTo(earthU(), 9);
  });

  it("opens only once", () => {
    expect(controller.open({ reducedMotion: false })).not.toBeNull();
    expect(controller.open({ reducedMotion: false })).toBeNull();
  });

  it("cancelTourMove stops a tour-owned move where it is, with its queued leg and any held move", () => {
    controller.open({ reducedMotion: false });
    controller.setPosition(todayU());
    controller.pullback({ durationSec: 12, tourOwned: true, fromEarth: true });
    advance(300);
    controller.cancelTourMove();
    const at = store.getState().trackPosition;
    expect(store.getState().pullbackActive).toBe(false);
    advance(15_000);
    expect(store.getState().trackPosition).toBe(at);

    // A move held behind a panel does not come back after a cancel either.
    controller.pullback({ durationSec: 12, tourOwned: true });
    advance(1000);
    controller.pauseTourMove();
    controller.cancelTourMove();
    const held = store.getState().trackPosition;
    controller.resumeTourMove();
    advance(15_000);
    expect(store.getState().trackPosition).toBe(held);
  });

  it("the tour's pull-back eases as prototype A's: quadratic in and out over 12 s (guided-tour 02)", () => {
    controller.open({ reducedMotion: false });
    controller.pullback({ durationSec: 12, tourOwned: true, fromEarth: true });
    const span = todayU() - earthU();
    const at = (sec: number) => {
      const s = sec / 12;
      const eased = s < 0.5 ? 2 * s * s : 1 - Math.pow(-2 * s + 2, 2) / 2;
      return earthU() + span * eased;
    };
    for (const sec of [1, 3, 6, 9, 11]) {
      advance(sec * 1000 - (clock - 1000));
      expect(store.getState().trackPosition).toBeCloseTo(at(sec), 6);
    }
    advance(1000);
    expect(store.getState().trackPosition).toBeCloseTo(todayU(), 9);
    expect(easeTourPullback(0.25)).toBeCloseTo(0.125, 9);
    expect(easeTourPullback(0.5)).toBeCloseTo(0.5, 9);
    expect(easeTourPullback(0.75)).toBeCloseTo(0.875, 9);
  });

  it("the replayed tour pull-back keeps the quadratic ease after its 0.8 s leg back to Earth", () => {
    controller.open({ reducedMotion: false });
    controller.setPosition(todayU());
    controller.pullback({ durationSec: 12, tourOwned: true, fromEarth: true });
    advance(800); // the leg ends; the 12 s pull-back starts on this tick's clock
    const start = clock;
    clock = start + 3000;
    controller.tick();
    const eased = earthU() + (todayU() - earthU()) * 0.125;
    expect(store.getState().trackPosition).toBeCloseTo(eased, 6);
  });

  it("a pull-back that is not the tour's keeps the track's own ease", () => {
    controller.open({ reducedMotion: false });
    controller.pullback({ durationSec: 12 });
    advance(3000);
    const cubic = earthU() + (todayU() - earthU()) * 4 * 0.25 ** 3;
    expect(store.getState().trackPosition).toBeCloseTo(cubic, 6);
  });

  it("cancelTourMove leaves the visitor's own move alone", () => {
    controller.open({ reducedMotion: false });
    controller.easeToStop("today");
    controller.cancelTourMove();
    advance(DEFAULT_PULLBACK_DURATION_SEC * 1000 + 100);
    expect(store.getState().trackPosition).toBeCloseTo(todayU(), 9);
  });
});

describe("any input stops an automatic move", () => {
  beforeEach(() => {
    controller.open({ reducedMotion: false });
    controller.pullback();
    advance(2000);
  });

  it("Skip goes straight to Today", () => {
    controller.skip();
    expect(store.getState().trackPosition).toBeCloseTo(todayU(), 9);
    expect(store.getState().pullbackActive).toBe(false);
  });

  it("an interrupt (a tap or a drag on the Scene) stops it where it is", () => {
    const at = store.getState().trackPosition;
    expect(controller.interrupt()).toBe(true);
    advance(3000);
    expect(store.getState().trackPosition).toBe(at);
    expect(store.getState().pullbackActive).toBe(false);
  });

  it("a wheel turn stops it and then moves by its own meaning", () => {
    const at = store.getState().trackPosition;
    controller.scrollBy(100, 0, false);
    expect(store.getState().pullbackActive).toBe(false);
    expect(store.getState().trackPosition).toBeGreaterThan(at);
    const after = store.getState().trackPosition;
    advance(3000);
    expect(store.getState().trackPosition).toBe(after);
  });

  it("a key stops it and then acts on its own meaning", () => {
    controller.step("prev");
    expect(store.getState().pullbackActive).toBe(false);
  });
});

describe("Space plays and pauses", () => {
  it("pauses a move in progress, and resumes it toward the same stop", () => {
    controller.open({ reducedMotion: false });
    controller.pullback();
    advance(2000);
    controller.togglePlay();
    const paused = store.getState().trackPosition;
    advance(3000);
    expect(store.getState().trackPosition).toBe(paused);

    controller.togglePlay();
    advance(DEFAULT_PULLBACK_DURATION_SEC * 1000);
    expect(store.getState().trackPosition).toBeCloseTo(todayU(), 9);
  });

  it("with nothing moving, plays toward Today", () => {
    controller.setPosition(earthU());
    controller.togglePlay();
    advance(DEFAULT_PULLBACK_DURATION_SEC * 1000);
    expect(store.getState().trackPosition).toBeCloseTo(todayU(), 9);
  });

  it("at Today (or beyond) it does nothing", () => {
    controller.setPosition(todayU());
    controller.togglePlay();
    advance(2000);
    expect(store.getState().trackPosition).toBeCloseTo(todayU(), 9);
    controller.setPosition(1);
    controller.togglePlay();
    advance(2000);
    expect(store.getState().trackPosition).toBe(1);
  });

  it("with reduced motion it does nothing: nothing travels on its own", () => {
    controller.setReducedMotion(true);
    controller.setPosition(earthU());
    controller.togglePlay();
    advance(DEFAULT_PULLBACK_DURATION_SEC * 1000);
    expect(store.getState().trackPosition).toBeCloseTo(earthU(), 9);
  });
});

describe("[ and ] step between stops", () => {
  it("] goes to the next stop out, [ to the one in", () => {
    controller.setPosition(earthU());
    const stops = track.trackStops;
    controller.step("next");
    advance(10_000);
    expect(store.getState().trackPosition).toBeCloseTo(stops[1].trackPosition, 9);
    controller.step("prev");
    advance(10_000);
    expect(store.getState().trackPosition).toBeCloseTo(stops[0].trackPosition, 9);
  });

  it("from between two stops, ] goes to the one beyond and [ to the one behind", () => {
    const stops = track.trackStops;
    const mid = (stops[0].trackPosition + stops[1].trackPosition) / 2;
    controller.setPosition(mid);
    controller.step("next");
    advance(10_000);
    expect(store.getState().trackPosition).toBeCloseTo(stops[1].trackPosition, 9);

    controller.setPosition(mid);
    controller.step("prev");
    advance(10_000);
    expect(store.getState().trackPosition).toBeCloseTo(stops[0].trackPosition, 9);
  });

  it("past either end does nothing and changes nothing", () => {
    const stops = track.trackStops;
    controller.setPosition(stops[0].trackPosition);
    const before = store.getState();
    controller.step("prev");
    advance(5000);
    expect(store.getState()).toBe(before);

    controller.setPosition(stops[stops.length - 1].trackPosition);
    const atEnd = store.getState();
    controller.step("next");
    advance(5000);
    expect(store.getState()).toBe(atEnd);
  });

  it("with reduced motion a step is a cut", () => {
    controller.setReducedMotion(true);
    controller.setPosition(earthU());
    controller.step("next");
    expect(store.getState().trackPosition).toBeCloseTo(
      track.trackStops[1].trackPosition,
      9,
    );
  });
});

describe("Esc goes back toward Today, then Earth", () => {
  it("from beyond Today goes to Today", () => {
    if (todayU() >= 0.999) return;
    controller.setPosition(1);
    controller.escape();
    advance(10_000);
    expect(store.getState().trackPosition).toBeCloseTo(todayU(), 9);
  });

  it("from Today goes to Earth", () => {
    controller.setPosition(todayU());
    controller.escape();
    advance(10_000);
    expect(store.getState().trackPosition).toBeCloseTo(earthU(), 9);
  });

  it("from a NEO view goes to Today and clears the target", () => {
    controller.setPosition(todayU());
    store.setNeoViewTarget("3542519");
    controller.escape();
    advance(10_000);
    expect(store.getState().neoViewTarget).toBeNull();
    expect(store.getState().trackPosition).toBeCloseTo(todayU(), 9);
  });

  it("at Earth does nothing", () => {
    controller.setPosition(earthU());
    const before = store.getState();
    controller.escape();
    advance(5000);
    expect(store.getState()).toBe(before);
  });
});

describe("the visitor moving", () => {
  it("scrolling down moves out, up moves in, and stays inside [0, 1]", () => {
    controller.setPosition(0.5);
    controller.scrollBy(100, 0, false);
    expect(store.getState().trackPosition).toBeGreaterThan(0.5);
    controller.setPosition(0.5);
    controller.scrollBy(-100, 0, false);
    expect(store.getState().trackPosition).toBeLessThan(0.5);
    controller.scrollBy(-1e9, 0, false);
    expect(store.getState().trackPosition).toBe(0);
  });

  it("scrolling works with reduced motion: that is the visitor moving", () => {
    controller.setReducedMotion(true);
    controller.setPosition(0.5);
    controller.scrollBy(100, 0, false);
    expect(store.getState().trackPosition).toBeGreaterThan(0.5);
  });

  it("wheelDeltaU treats a line or page wheel as more than a pixel wheel", () => {
    expect(wheelDeltaU(1, 1, false)).toBeGreaterThan(wheelDeltaU(1, 0, false));
    expect(wheelDeltaU(1, 2, false)).toBeGreaterThan(wheelDeltaU(1, 1, false));
    expect(wheelDeltaU(1, 0, true)).toBeGreaterThan(wheelDeltaU(1, 0, false));
    expect(wheelDeltaU(Number.NaN, 0, false)).toBe(0);
  });

  it("pinching apart moves in, together moves out, by the same share each way", () => {
    expect(pinchDeltaU(track, 100, 200)).toBeLessThan(0);
    expect(pinchDeltaU(track, 200, 100)).toBeGreaterThan(0);
    expect(pinchDeltaU(track, 100, 200)).toBeCloseTo(-pinchDeltaU(track, 200, 100), 9);
    expect(pinchDeltaU(track, 100, 100)).toBe(0);
    expect(pinchDeltaU(track, 0, 100)).toBe(0);
    expect(pinchDeltaU(track, 100, Number.NaN)).toBe(0);
  });

  it("the slider sets the position and stops a move", () => {
    controller.open({ reducedMotion: false });
    controller.pullback();
    advance(1000);
    controller.setPosition(0.3);
    expect(store.getState().trackPosition).toBe(0.3);
    expect(store.getState().pullbackActive).toBe(false);
    advance(5000);
    expect(store.getState().trackPosition).toBe(0.3);
  });

  it("tapping a stop moves there by an eased move (a cut with reduced motion)", () => {
    controller.setPosition(0);
    controller.goToStop("moon");
    expect(store.getState().trackPosition).toBe(0);
    advance(10_000);
    const moon = track.trackStops.find((s) => s.kind === "moon")!;
    expect(store.getState().trackPosition).toBeCloseTo(moon.trackPosition, 9);

    controller.setReducedMotion(true);
    controller.goToStop("earth");
    expect(store.getState().trackPosition).toBeCloseTo(earthU(), 9);
  });

  it("a stop that does not exist does nothing", () => {
    controller.setPosition(0.4);
    const before = store.getState();
    controller.goToStop("nowhere");
    expect(store.getState()).toBe(before);
  });
});

describe("a resize never resets the camera", () => {
  it("keeps the camera's distance when the track is rebuilt at a new aspect", () => {
    controller.setPosition(0.6);
    const oldDistance = Math.exp(
      track.logMin + (track.logMax - track.logMin) * 0.6,
    );
    const next = buildTrack(0.46);
    controller.setTrack(next);
    const u = store.getState().trackPosition;
    const newDistance = Math.exp(next.logMin + (next.logMax - next.logMin) * u);
    expect(newDistance).toBeCloseTo(oldDistance, 6);
  });

  it("keeps a move going toward Today across a rebuild", () => {
    controller.open({ reducedMotion: false });
    controller.pullback();
    advance(2000);
    const next = buildTrack(0.46);
    controller.setTrack(next);
    advance(DEFAULT_PULLBACK_DURATION_SEC * 1000);
    expect(store.getState().trackPosition).toBeCloseTo(
      getTodayStop(next).trackPosition,
      9,
    );
  });
});
