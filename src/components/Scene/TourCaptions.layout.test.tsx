import { _roots } from "@react-three/fiber";
import React from "react";
import * as THREE from "three";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { distanceAtTrackPosition } from "@/lib/scene/readout";
import { createSceneStore, type SceneStore } from "@/lib/scene/sceneState";
import { mapNeosToSpace } from "@/lib/scene/space";
import { FAR_DAY } from "@/lib/scene/space.fixtures";
import { neoScreenPoints, type CameraView } from "@/lib/scene/tourCaptions";
import type { TourController, TourState } from "@/lib/scene/tourController";
import { createCameraTrack, elevationAtTrackPosition, getTodayStop, type CameraTrack } from "@/lib/scene/track";
import { toTrackInput } from "@/lib/scene/trackAdapter";
import { fakeSizes, installFakeDom, type FakeElement, type FakeWindow } from "./fakeDom.testutil";

// TourCaptions in a fake DOM with React's client renderer, so its effects run: it creates the
// caption layout, hands it each render, loads the real camera reader (here reading a fake
// react-three-fiber root, as `sceneCameraView.test.ts` does), and disposes it.

const VIEWPORT = { width: 1280, height: 800 };
const track = createCameraTrack(toTrackInput(mapNeosToSpace(FAR_DAY), VIEWPORT.width / VIEWPORT.height));
const END = getTodayStop(track).trackPosition;
const EARTH_U = track.trackStops.find((s) => s.kind === "earth")!.trackPosition;
const TURNED: CameraView = { azimuth: -2.3, elevationOffset: 0.1 };
const canvas = {} as HTMLCanvasElement;

/** The Scene's camera as react-three-fiber keeps it, looking at Earth from `view` at `u`. */
function mountCamera(view: CameraView, u: number) {
  const d = distanceAtTrackPosition(track, u);
  const el = elevationAtTrackPosition(track, u) + view.elevationOffset;
  const position = new THREE.Vector3(d * Math.cos(el) * Math.sin(view.azimuth), d * Math.sin(el), d * Math.cos(el) * Math.cos(view.azimuth));
  const state = { camera: { position }, controls: { target: new THREE.Vector3() } };
  (_roots as Map<unknown, unknown>).set(canvas, { store: { getState: () => state } });
}

/** A tour controller that sits in beat 2, playing. */
function beat2(): TourController {
  const state = { phase: "playing", beatIndex: 1, beat: { id: "pullback", durationSec: 12 }, beatElapsedSec: 0, stepSeq: 1 } as unknown as TourState;
  return { getState: () => state, subscribe: () => () => {} } as unknown as TourController;
}

let win: FakeWindow;
let uninstall: () => void;
let createRoot: typeof import("react-dom/client").createRoot;
let act: typeof React.act;
let TourCaptions: typeof import("./TourCaptions").TourCaptions;

beforeAll(async () => {
  ({ win, uninstall } = installFakeDom(VIEWPORT));
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
  ({ createRoot } = await import("react-dom/client"));
  act = React.act;
  ({ TourCaptions } = await import("./TourCaptions"));
  // Loaded here once, so the component's own import() of it resolves at once however busy the
  // machine is (it pulls in react-three-fiber).
  await import("./sceneCameraView");
  fakeSizes.set("tour-caption-earth", { width: 213, height: 32 });
  fakeSizes.set("tour-caption-moon", { width: 256, height: 68 });
  fakeSizes.set("tour-caption-today", { width: 256, height: 50 });
});

afterAll(() => {
  uninstall();
  fakeSizes.clear();
});

afterEach(() => {
  (_roots as Map<unknown, unknown>).delete(canvas);
});

async function mount(store: SceneStore) {
  const container = win.document.createElement("div");
  win.document.body.appendChild(container);
  const root = createRoot(container as unknown as HTMLElement);
  await act(async () => {
    root.render(<TourCaptions controller={beat2()} store={store} forcePhone={false} />);
  });
  // The camera reader loads with import(); then the layout reads on the next frame.
  for (let i = 0; i < 3; i += 1) {
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
      win.frame();
    });
  }
  const slot = (id: string) => container.querySelector(`[data-testid="tour-caption-${id}"]`) as FakeElement;
  const live = () => (container.querySelector('[aria-live="polite"]') as FakeElement).textContent;
  return { container, root, slot, live };
}

function storeAt(u: number, distanceMode = 0): SceneStore {
  const store = createSceneStore();
  store.setTrack(track);
  store.setClosestNeo({ name: "(fixture far 1)", lunarDistances: 104.59 });
  store.setDistanceMode(distanceMode);
  store.setTrackPosition(u);
  return store;
}

function boxOf(el: FakeElement) {
  const m = el.style.transform.match(/translate\((-?\d+)px, (-?\d+)px\)/)!;
  const x0 = Number(m[1]);
  const y0 = Number(m[2]);
  return { x0, y0, x1: x0 + el.offsetWidth, y1: y0 + el.offsetHeight };
}

function toPoint(box: ReturnType<typeof boxOf>, p: { x: number; y: number }) {
  return Math.hypot(Math.max(box.x0 - p.x, 0, p.x - box.x1), Math.max(box.y0 - p.y, 0, p.y - box.y1));
}

describe("TourCaptions places its captions through the layout, from the camera it reads", () => {
  it("places the closest NEO's caption beside its marker where the turned camera draws it", async () => {
    mountCamera(TURNED, END);
    const { slot, root } = await mount(storeAt(END));
    const today = slot("today");
    expect(today.dataset.placement).toBe("beside");
    const turned = neoScreenPoints(track, END, VIEWPORT, TURNED).find((p) => p.closest)!;
    const unturned = neoScreenPoints(track, END, VIEWPORT).find((p) => p.closest)!;
    expect(toPoint(boxOf(today), turned)).toBeLessThanOrEqual(40);
    expect(toPoint(boxOf(today), unturned)).toBeGreaterThan(40);
    await act(async () => root.unmount());
  });

  it("places by the Scene's Distances setting: drawn compressed, the closest NEO's caption is on the bottom edge", async () => {
    mountCamera({ azimuth: 0, elevationOffset: 0 }, END);
    const { slot, root } = await mount(storeAt(END, 1));
    expect(slot("today").dataset.placement).toBe("bottom-edge");
    await act(async () => root.unmount());
  });

  it("disposes the layout when it goes: no input listeners left, and no more placing", async () => {
    mountCamera(TURNED, END);
    const store = storeAt(END);
    const { slot, root } = await mount(store);
    expect(win.listening("pointerdown")).toBeGreaterThan(0);
    const today = slot("today");
    await act(async () => root.unmount());
    for (const type of ["pointerdown", "pointermove", "pointerup", "wheel", "keydown", "resize"]) {
      expect(win.listening(type), type).toBe(0);
    }
    const placed = today.style.transform;
    mountCamera({ azimuth: 0, elevationOffset: 0 }, END);
    store.setTrackPosition(END - 1e-4);
    win.frame();
    expect(today.style.transform).toBe(placed);
  });

  it("neither shows nor reads a caption with no clear place, until it is drawn; then it fades in and is read", async () => {
    mountCamera({ azimuth: 0, elevationOffset: 0 }, EARTH_U);
    // Wider than the window: nowhere is clear.
    fakeSizes.set("tour-caption-earth", { width: 5000, height: 32 });
    const store = storeAt(EARTH_U);
    const { slot, live, root } = await mount(store);
    const earth = slot("earth");
    expect(earth.style.visibility).toBe("hidden");
    expect(earth.dataset.shown).toBe("false");
    expect(earth.className).toContain("opacity-0");
    expect(live()).toBe("");
    // Its own size again: drawn, shown with its fade, and read.
    fakeSizes.set("tour-caption-earth", { width: 213, height: 32 });
    await act(async () => {
      store.setTrackPosition(EARTH_U + 1e-6);
      win.frame();
    });
    expect(earth.style.visibility).toBe("");
    expect(earth.dataset.shown).toBe("true");
    expect(earth.className).toContain("transition-opacity");
    expect(earth.className).toContain("opacity-100");
    expect(live()).toBe("Earth, 12,742 km across (NASA)");
    await act(async () => root.unmount());
  });
});
