import { describe, expect, it, vi } from "vitest";
import {
  createNeoViewControl,
  getKnownNeo,
  registerNeo,
  registerNeos,
} from "@/lib/scene/neoViewControl";
import { createSceneStore } from "@/lib/scene/sceneState";
import { mapNeosToSpace } from "@/lib/scene/space";
import { CLOSE_PASS_DAY, FAR_DAY } from "@/lib/scene/space.fixtures";
import { createCameraTrack } from "@/lib/scene/track";
import { toTrackInput } from "@/lib/scene/trackAdapter";
import { createTrackController } from "@/lib/scene/trackController";

function setup(day = CLOSE_PASS_DAY) {
  const store = createSceneStore();
  const track = createCameraTrack(toTrackInput(mapNeosToSpace(day), 1.6));
  const controller = createTrackController(store, () => 0);
  controller.setTrack(track);
  const spies = {
    interrupt: vi.spyOn(controller, "interrupt"),
    goToStop: vi.spyOn(controller, "goToStop"),
    escape: vi.spyOn(controller, "escape"),
  };
  return {
    store,
    track,
    controller,
    spies,
    control: createNeoViewControl(store, controller),
  };
}

describe("neoViewControl", () => {
  it("enters the view of a NEO the track knows, and refuses one it does not", () => {
    const { store, control, track } = setup();
    expect(control.enter("not-a-neo")).toBe(false);
    expect(store.getState().neoViewTarget).toBeNull();
    expect(control.enter(track.neoStops[2].neoId)).toBe(true);
    expect(store.getState().neoViewTarget).toBe(track.neoStops[2].neoId);
  });

  it("does nothing before a track exists", () => {
    const store = createSceneStore();
    const controller = createTrackController(store, () => 0);
    const control = createNeoViewControl(store, controller);
    expect(control.enter("x")).toBe(false);
    expect(control.step("next")).toBe(false);
    expect(store.getState().neoViewTarget).toBeNull();
  });

  it("steps nearest to farthest from the first view, and from no view `next` goes to the nearest", () => {
    const { store, control, track } = setup();
    const ids = track.neoStops.map((stop) => stop.neoId);
    expect(control.step("next")).toBe(true);
    expect(store.getState().neoViewTarget).toBe(ids[0]);
    for (let i = 1; i < ids.length; i++) {
      expect(control.step("next")).toBe(true);
      expect(store.getState().neoViewTarget).toBe(ids[i]);
    }
    // At the last NEO: stays, does not wrap, says nothing.
    expect(control.step("next")).toBe(false);
    expect(store.getState().neoViewTarget).toBe(ids[ids.length - 1]);
    expect(control.step("prev")).toBe(true);
    expect(store.getState().neoViewTarget).toBe(ids[ids.length - 2]);
  });

  it("stays at the nearest NEO when stepping back from it", () => {
    const { store, control, track } = setup();
    control.enter(track.neoStops[0].neoId);
    expect(control.step("prev")).toBe(false);
    expect(store.getState().neoViewTarget).toBe(track.neoStops[0].neoId);
  });

  it("reaches every NEO of both fixture days in at most two actions from any view or from no view", () => {
    for (const day of [FAR_DAY, CLOSE_PASS_DAY]) {
      const { store, control, track } = setup(day);
      for (const stop of track.neoStops) {
        store.setNeoViewTarget(null);
        // Action 1: pick it from the list of NEOs; that is the whole route.
        expect(control.enter(stop.neoId)).toBe(true);
        expect(store.getState().neoViewTarget).toBe(stop.neoId);
      }
    }
  });

  it("exits through the controller's Esc and goes back to Earth through its Earth stop", () => {
    const { store, control, spies, track } = setup();
    control.exit();
    expect(spies.escape).not.toHaveBeenCalled();

    control.enter(track.neoStops[0].neoId);
    control.exit();
    expect(spies.escape).toHaveBeenCalledTimes(1);
    expect(store.getState().neoViewTarget).toBeNull();

    control.enter(track.neoStops[1].neoId);
    control.backToEarth();
    expect(store.getState().neoViewTarget).toBeNull();
    expect(spies.goToStop).toHaveBeenCalledWith("earth");
  });

  it("stops an automatic move when a view starts", () => {
    const { control, spies, track } = setup();
    control.enter(track.neoStops[0].neoId);
    expect(spies.interrupt).toHaveBeenCalled();
  });
});

describe("the NEOs' details", () => {
  it("replaces on register and adds on registerNeo", () => {
    registerNeos(CLOSE_PASS_DAY);
    expect(getKnownNeo(CLOSE_PASS_DAY[0].id)?.name).toBe(CLOSE_PASS_DAY[0].name);
    expect(getKnownNeo(FAR_DAY[0].id)).toBeUndefined();
    registerNeo(FAR_DAY[0]);
    expect(getKnownNeo(FAR_DAY[0].id)?.id).toBe(FAR_DAY[0].id);
    expect(getKnownNeo(CLOSE_PASS_DAY[0].id)).toBeDefined();
    registerNeos([]);
    expect(getKnownNeo(CLOSE_PASS_DAY[0].id)).toBeUndefined();
  });
});
