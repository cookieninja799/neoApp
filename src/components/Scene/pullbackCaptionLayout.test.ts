import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createSceneStore } from "@/lib/scene/sceneState";
import { mapNeosToSpace } from "@/lib/scene/space";
import { CLOSE_PASS_DAY, FAR_DAY } from "@/lib/scene/space.fixtures";
import { TRACK_VIEW, neoScreenPoints, placePullbackCaption, type CameraView } from "@/lib/scene/tourCaptions";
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

describe("createPullbackCaptionLayout: measuring, the Distances setting, the Moon's place, hidden captions", () => {
  async function layoutWith(slots: Map<"earth" | "moon" | "today", CaptionSlot>, u: number, options: { distanceMode?: number; onHiddenChange?: (h: ReadonlySet<string>) => void; on?: typeof track; shown?: ReadonlySet<"earth" | "moon" | "today">; view?: CameraView } = {}) {
    const onTrack = options.on ?? track;
    const store = createSceneStore();
    store.setTrack(onTrack);
    store.setTrackPosition(u);
    store.setDistanceMode(options.distanceMode ?? 0);
    const fake = fakeHost();
    const views = { current: (options.view ?? TRACK_VIEW) as CameraView | null };
    const layout = createPullbackCaptionLayout({
      store,
      track: onTrack,
      host: fake.host,
      loadReader: () => Promise.resolve(() => views.current),
      onHiddenChange: options.onHiddenChange,
    });
    layout.layout({ slots, u, safeTopPx: 104, shown: options.shown ?? new Set(slots.keys()) });
    await Promise.resolve();
    await Promise.resolve();
    fake.frame();
    return { store, fake, views, layout };
  }

  it("measures a caption as it is with no side, so its side's accent (1 px wider) cannot change where it goes", async () => {
    // As in the browser: beside, the accent border on one side makes the caption 1 px wider.
    const sidesSeen: string[] = [];
    const earth: CaptionSlot = {
      get offsetWidth() {
        sidesSeen.push(earth.dataset.side ?? "");
        return 213 + (earth.dataset.side ? 1 : 0);
      },
      offsetHeight: 32,
      dataset: {},
      style: { visibility: "", transform: "" },
    };
    const u = track.trackStops.find((s) => s.kind === "earth")!.trackPosition;
    const { store, fake } = await layoutWith(new Map([["earth", earth]]), u);
    expect(earth.dataset.placement).toBe("beside");
    for (let i = 0; i < 5; i += 1) {
      store.setTrackPosition(u + i * 1e-5);
      fake.frame();
    }
    expect(sidesSeen.length).toBeGreaterThan(1);
    expect(new Set(sidesSeen)).toEqual(new Set([""]));
  });

  it("places by the Scene's Distances setting: compressed, the closest NEO's caption is on the bottom edge", async () => {
    const today = slot();
    await layoutWith(new Map([["today", today]]), END, { distanceMode: 1 });
    expect(today.dataset.placement).toBe("bottom-edge");
    const unpressed = slot();
    await layoutWith(new Map([["today", unpressed]]), END, { distanceMode: 0 });
    expect(unpressed.dataset.placement).toBe("beside");
  });

  it("keeps the Moon's place while the visitor's input moves the camera, and chooses again once after", async () => {
    const moon: CaptionSlot = { offsetWidth: 256, offsetHeight: 68, dataset: {}, style: { visibility: "", transform: "" } };
    // The close-pass day, whose NEOs sit near the ring: a turn moves their name rows across it.
    const close = createCameraTrack(toTrackInput(mapNeosToSpace(CLOSE_PASS_DAY), VIEWPORT.width / VIEWPORT.height));
    const u = close.trackStops.find((s) => s.kind === "moon")!.trackPosition;
    const { fake, views } = await layoutWith(new Map([["moon", moon]]), u, { on: close });
    expect(moon.dataset.placement).toBe("beside");
    const before = moon.style.transform;
    // A turn after which, asked afresh, a different place is the first choice.
    const base = { id: "moon" as const, track: close, u, viewport: VIEWPORT, size: { width: 256, height: 68 }, distanceMode: 0 };
    const unturned = placePullbackCaption({ ...base, view: TRACK_VIEW });
    let turned: CameraView | null = null;
    for (let i = 1; i <= 60 && !turned; i += 1) {
      for (const e of [0, 0.1, 0.2, -0.1]) {
        const v = { azimuth: -0.1 * i, elevationOffset: e };
        // Asked afresh with the held place offered: it is no longer clear all through, so dropped.
        const p = placePullbackCaption({ ...base, view: v, moonHold: { place: unturned.kind === "beside" ? unturned.place! : null, hold: false } });
        const differs = p.kind !== unturned.kind || (p.kind === "beside" && unturned.kind === "beside" && p.place !== unturned.place);
        if (differs && !turned) turned = v;
      }
    }
    expect(turned, "a turn that changes the first choice").not.toBeNull();
    // During the drag: held, though the turned view alone would choose another place.
    fake.fire("pointerdown");
    views.current = turned;
    for (let i = 0; i < 10; i += 1) fake.frame();
    expect(before).toBeTruthy();
    // Held: the same place round the ring, where the turned camera draws the ring.
    const held = placePullbackCaption({ ...base, view: turned, moonHold: { place: unturned.kind === "beside" ? unturned.place! : null, hold: true } });
    expect(held.kind).toBe("beside");
    if (held.kind === "beside") expect(moon.style.transform).toBe(`translate(${Math.round(held.box.x0)}px, ${Math.round(held.box.y0)}px)`);
    // Once the drag has settled (no input for 3 s), it chooses again, once, and keeps it.
    fake.frame(VIEW_FOLLOW_MS);
    const after = moon.style.transform;
    const fresh = placePullbackCaption({ ...base, view: turned });
    expect(moon.dataset.placement).toBe(fresh.kind);
    if (fresh.kind !== "hidden") expect(after).toBe(`translate(${Math.round(fresh.box.x0)}px, ${Math.round(fresh.box.y0)}px)`);
    for (let i = 0; i < 5; i += 1) fake.frame();
    expect(moon.style.transform).toBe(after);

    // Input that starts before the Moon's caption shows holds nothing: it takes the place for
    // the view as it is (no stale place to move away from later).
    const early: CaptionSlot = { offsetWidth: 256, offsetHeight: 68, dataset: {}, style: { visibility: "", transform: "" } };
    const second = await layoutWith(new Map([["moon", early]]), u, { on: close, shown: new Set() });
    second.fake.fire("pointerdown");
    second.views.current = turned;
    for (let i = 0; i < 10; i += 1) second.fake.frame();
    expect(early.dataset.placement).toBe(fresh.kind);
    if (fresh.kind !== "hidden") expect(early.style.transform).toBe(`translate(${Math.round(fresh.box.x0)}px, ${Math.round(fresh.box.y0)}px)`);
  });

  it("holds the Moon's place while a drag is still easing out with no input, and chooses again once the camera is still", async () => {
    // As in the browser after a drag at 3 s: the camera eases on for seconds after the last input.
    const moon: CaptionSlot = { offsetWidth: 256, offsetHeight: 68, dataset: {}, style: { visibility: "", transform: "" } };
    const close = createCameraTrack(toTrackInput(mapNeosToSpace(CLOSE_PASS_DAY), VIEWPORT.width / VIEWPORT.height));
    const u = close.trackStops.find((s) => s.kind === "moon")!.trackPosition;
    const start = { azimuth: -2.03, elevationOffset: 0 };
    const end = { azimuth: -2.3, elevationOffset: 0 };
    const { store, fake, views } = await layoutWith(new Map([["moon", moon]]), u, { on: close, view: start });
    const base = { id: "moon" as const, track: close, u, viewport: VIEWPORT, size: { width: 256, height: 68 }, distanceMode: 0 };
    const first = placePullbackCaption({ ...base, view: start });
    const firstPlace = first.kind === "beside" ? first.place! : null;
    const kinds = new Set<string>();
    for (let i = 1; i <= 40; i += 1) {
      const v = { azimuth: start.azimuth + ((end.azimuth - start.azimuth) * i) / 40, elevationOffset: 0 };
      views.current = v;
      store.setTrackPosition(u + (i + 1) * 1e-6);
      fake.frame(75);
      kinds.add(moon.dataset.placement ?? "");
      const held = placePullbackCaption({ ...base, view: v, moonHold: { place: firstPlace, hold: true } });
      if (held.kind !== "hidden") expect(moon.style.transform, `frame ${i}`).toBe(`translate(${Math.round(held.box.x0)}px, ${Math.round(held.box.y0)}px)`);
    }
    // Held all through the easing: one kind of place.
    expect(kinds.size).toBe(1);
    // Still for VIEW_FOLLOW_MS: it chooses once more, for the view as it ends.
    for (let i = 0; i < 200; i += 1) fake.frame(16);
    const fresh = placePullbackCaption({ ...base, view: end, moonHold: { place: firstPlace, hold: false } });
    expect(moon.dataset.placement).toBe(fresh.kind);
    if (fresh.kind !== "hidden") expect(moon.style.transform).toBe(`translate(${Math.round(fresh.box.x0)}px, ${Math.round(fresh.box.y0)}px)`);
  });

  it("tells the component which captions have no clear place, each time that changes", async () => {
    // At 1280 by 800 every caption has a place at the Earth stop: nothing is reported hidden.
    const seen: string[][] = [];
    const u = track.trackStops.find((s) => s.kind === "earth")!.trackPosition;
    const earth: CaptionSlot = { offsetWidth: 213, offsetHeight: 32, dataset: {}, style: { visibility: "", transform: "" } };
    await layoutWith(new Map([["earth", earth]]), u, { onHiddenChange: (h) => seen.push([...h]) });
    expect(seen).toEqual([]);
    // A caption wider than the window has no place anywhere: reported once, not every frame.
    const wide: CaptionSlot = { offsetWidth: 5000, offsetHeight: 32, dataset: {}, style: { visibility: "", transform: "" } };
    const { fake, store } = await layoutWith(new Map([["earth", wide]]), u, { onHiddenChange: (h) => seen.push([...h]) });
    store.setTrackPosition(u + 1e-5);
    fake.frame();
    expect(wide.style.visibility).toBe("hidden");
    expect(seen).toEqual([["earth"]]);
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
