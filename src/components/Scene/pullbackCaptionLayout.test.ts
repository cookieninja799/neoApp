import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createSceneStore } from "@/lib/scene/sceneState";
import { mapNeosToSpace } from "@/lib/scene/space";
import { FAR_DAY } from "@/lib/scene/space.fixtures";
import { TRACK_VIEW, neoScreenPoints, type CameraView } from "@/lib/scene/tourCaptions";
import { createCameraTrack, getTodayStop } from "@/lib/scene/track";
import { toTrackInput } from "@/lib/scene/trackAdapter";
import {
  VIEW_FOLLOW_MS,
  createPullbackCaptionLayout,
  type CameraViewReader,
  type CaptionSlot,
  type LayoutHost,
} from "./pullbackCaptionLayout";

const VIEWPORT = { width: 1280, height: 800 };
const track = createCameraTrack(toTrackInput(mapNeosToSpace(FAR_DAY), VIEWPORT.width / VIEWPORT.height));
const END = getTodayStop(track).trackPosition;
// As the runtime check's drag leaves the camera.
const TURNED: CameraView = { azimuth: -2.3, elevationOffset: 0.1 };

/** A window whose animation frames run only when the test says, and whose clock it sets. */
function fakeHost() {
  let queue: (() => void)[] = [];
  const listeners = new Map<string, Set<() => void>>();
  let now = 0;
  const host: LayoutHost = {
    requestAnimationFrame(cb) {
      queue.push(cb);
      return queue.length;
    },
    cancelAnimationFrame() {
      queue = [];
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    now: () => now,
    viewport: () => VIEWPORT,
  };
  return {
    host,
    /** Run one animation frame, `ms` after the last. */
    frame(ms = 16) {
      now += ms;
      const run = queue;
      queue = [];
      for (const cb of run) cb();
    },
    fire(type: string) {
      for (const fn of listeners.get(type) ?? []) fn();
    },
    pending: () => queue.length,
    listening: () => [...listeners.values()].reduce((n, s) => n + s.size, 0),
  };
}

function slot(): CaptionSlot {
  return { offsetWidth: 240, offsetHeight: 40, dataset: {}, style: { visibility: "", transform: "" } };
}

function boxOf(el: CaptionSlot) {
  const m = el.style.transform.match(/translate\((-?\d+)px, (-?\d+)px\)/)!;
  const x0 = Number(m[1]);
  const y0 = Number(m[2]);
  return { x0, y0, x1: x0 + el.offsetWidth, y1: y0 + el.offsetHeight };
}

function distanceTo(box: { x0: number; y0: number; x1: number; y1: number }, p: { x: number; y: number }) {
  return Math.hypot(Math.max(box.x0 - p.x, 0, p.x - box.x1), Math.max(box.y0 - p.y, 0, p.y - box.y1));
}

/** A layout at the end of the beat, with a reader that returns `views.current`. */
async function setUp(initial: CameraView | null, { load = true } = {}) {
  const store = createSceneStore();
  store.setTrack(track);
  store.setTrackPosition(END);
  const fake = fakeHost();
  const views = { current: initial, reads: [] as number[] };
  const reader: CameraViewReader = (_t, u) => {
    views.reads.push(u);
    return views.current;
  };
  const layout = createPullbackCaptionLayout({
    store,
    track,
    host: fake.host,
    loadReader: () => (load ? Promise.resolve(reader) : new Promise<CameraViewReader>(() => {})),
  });
  const today = slot();
  layout.layout({ slots: new Map([["today", today]]), u: END, safeTopPx: 104 });
  await Promise.resolve();
  await Promise.resolve();
  fake.frame();
  return { store, fake, views, layout, today };
}

describe("createPullbackCaptionLayout: the closest NEO's caption placed from the camera it read", () => {
  it("until the camera reader has loaded, the view is unknown and the caption is on the bottom edge", async () => {
    const { today, layout } = await setUp(TRACK_VIEW, { load: false });
    expect(layout.view()).toBeNull();
    expect(today.dataset.placement).toBe("bottom-edge");
  });

  it("uses the view it read: turned, the caption sits beside the turned marker; null, on the bottom edge", async () => {
    const { today, views, store, fake, layout } = await setUp(TRACK_VIEW);
    expect(today.dataset.placement).toBe("beside");
    const unturnedBox = boxOf(today);

    views.current = TURNED;
    store.setTrackPosition(END - 1e-6);
    fake.frame();
    expect(layout.view()).toEqual(TURNED);
    expect(today.dataset.placement).toBe("beside");
    const marker = neoScreenPoints(track, END, VIEWPORT, TURNED).find((p) => p.closest)!;
    expect(distanceTo(boxOf(today), marker)).toBeLessThanOrEqual(40);
    expect(Math.hypot(boxOf(today).x0 - unturnedBox.x0, boxOf(today).y0 - unturnedBox.y0)).toBeGreaterThan(40);

    views.current = null;
    store.setTrackPosition(END);
    fake.frame();
    expect(today.dataset.placement).toBe("bottom-edge");
  });

  it("reads the camera on the frame after a move is published, once the camera has moved, not at the publish", async () => {
    const { views, store, fake, layout } = await setUp(TRACK_VIEW);
    const before = views.reads.length;
    // The track layer publishes the move, then moves the camera later in the same frame.
    views.current = { azimuth: 0.4, elevationOffset: 0 };
    store.setTrackPosition(END - 1e-4);
    expect(views.reads.length).toBe(before);
    views.current = TURNED;
    fake.frame();
    expect(views.reads.length).toBe(before + 1);
    expect(layout.view()).toEqual(TURNED);
  });

  it("re-reads after a resize, and every frame for a while after it", async () => {
    const { views, fake, layout } = await setUp(TRACK_VIEW);
    views.current = TURNED;
    fake.fire("resize");
    fake.frame();
    expect(layout.view()).toEqual(TURNED);
    views.current = { azimuth: 1, elevationOffset: 0 };
    fake.frame(VIEW_FOLLOW_MS / 2);
    expect(layout.view()).toEqual({ azimuth: 1, elevationOffset: 0 });
    fake.frame(VIEW_FOLLOW_MS);
    expect(fake.pending()).toBe(0);
  });

  it("follows a drag every frame until 3 s after the last pointer input", async () => {
    const { views, fake, layout } = await setUp(TRACK_VIEW);
    fake.fire("pointermove");
    for (let i = 1; i <= 10; i += 1) {
      views.current = { azimuth: -0.2 * i, elevationOffset: 0 };
      fake.frame();
      expect(layout.view()).toEqual(views.current);
    }
  });

  it("stops reading and listening when disposed", async () => {
    const { views, fake, layout, store } = await setUp(TRACK_VIEW);
    layout.dispose();
    const reads = views.reads.length;
    store.setTrackPosition(0.2);
    fake.fire("pointermove");
    fake.frame();
    expect(views.reads.length).toBe(reads);
    expect(fake.listening()).toBe(0);
  });
});

describe("the first page does not load three.js for the captions", () => {
  const read = (file: string) => fs.readFileSync(path.join(__dirname, file), "utf8");
  it("TourCaptions and pullbackCaptionLayout import sceneCameraView and react-three-fiber only with import()", () => {
    for (const file of ["TourCaptions.tsx", "pullbackCaptionLayout.ts"]) {
      const source = read(file);
      expect(source, file).not.toMatch(/^import[^;]*from\s+["']\.\/sceneCameraView["']/m);
      expect(source, file).not.toMatch(/^import[^;]*from\s+["']@react-three\/fiber["']/m);
      expect(source, file).not.toMatch(/^import[^;]*from\s+["']three["']/m);
    }
    expect(read("pullbackCaptionLayout.ts")).toMatch(/import\(["']\.\/sceneCameraView["']\)/);
  });
});
