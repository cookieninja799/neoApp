import type { SceneStore } from "@/lib/scene/sceneState";
import {
  placePullbackCaption,
  type CameraView,
  type PullbackCaptionId,
} from "@/lib/scene/tourCaptions";
import type { CameraTrack } from "@/lib/scene/track";

/** Reads which way the Scene's camera looks (`sceneCameraView.ts`), or null when it cannot. */
export type CameraViewReader = (track: CameraTrack, u: number) => CameraView | null;

/** A caption's element, as far as placing it goes. */
export interface CaptionSlot {
  readonly offsetWidth: number;
  readonly offsetHeight: number;
  readonly dataset: Record<string, string | undefined>;
  readonly style: { visibility: string; transform: string };
}

/** The window, as far as following the camera goes (a fake in tests). */
export interface LayoutHost {
  requestAnimationFrame(callback: () => void): number;
  cancelAnimationFrame(handle: number): void;
  addEventListener(type: string, listener: () => void, options?: AddEventListenerOptions): void;
  removeEventListener(type: string, listener: () => void, options?: EventListenerOptions): void;
  now(): number;
  viewport(): { readonly width: number; readonly height: number };
}

/** What the component knows at each render: the slots and where the tour is. */
export interface LayoutInput {
  readonly slots: ReadonlyMap<PullbackCaptionId, CaptionSlot>;
  readonly u: number;
  readonly safeTopPx: number;
}

/**
 * How long the captions follow the camera on every frame after the visitor's last input: past
 * OrbitControls' damping and the elevation's settling (`CAMERA_ELEVATION_SETTLE_SEC`).
 */
export const VIEW_FOLLOW_MS = 3000;

const INPUTS = ["pointerdown", "pointermove", "pointerup", "wheel", "keydown", "resize"] as const;

/**
 * Beat 2's desktop captions placed by where things are drawn (guided-tour 02). Keeps which way
 * the camera looks, read from the camera itself (a drag turns it and it stays turned, whenever
 * the drag was), and places every caption slot from it.
 *
 * The camera is read on the animation frame after each move of the track is published (the track
 * layer publishes before it moves the camera, so a read at the publish would be a frame old), and
 * on every frame for `VIEW_FOLLOW_MS` after the visitor's last pointer, wheel or key input or a
 * resize. Until the reader has loaded (it pulls in react-three-fiber, loaded apart from the first
 * page), the view is unknown.
 */
export function createPullbackCaptionLayout(options: {
  readonly store: SceneStore;
  readonly track: CameraTrack;
  readonly host: LayoutHost;
  readonly loadReader: () => Promise<CameraViewReader>;
}) {
  const { store, track, host } = options;
  let reader: CameraViewReader | null = null;
  let view: CameraView | null = null;
  let input: LayoutInput | null = null;
  let disposed = false;
  let frame = 0;
  let until = 0;

  const place = () => {
    if (!input) return;
    const viewport = host.viewport();
    const { distanceMode } = store.getState();
    for (const [id, el] of input.slots) {
      const placement = placePullbackCaption({
        id,
        track,
        u: input.u,
        viewport,
        size: { width: el.offsetWidth, height: el.offsetHeight },
        safeTopPx: input.safeTopPx,
        view,
        distanceMode,
      });
      // The attribute says where it went: beside its thing, the bottom edge, or nowhere.
      el.dataset.placement = placement.kind;
      el.dataset.side = placement.kind === "beside" ? placement.side : "";
      el.style.visibility = placement.kind === "hidden" ? "hidden" : "";
      if (placement.kind !== "hidden") {
        el.style.transform = `translate(${Math.round(placement.box.x0)}px, ${Math.round(placement.box.y0)}px)`;
      }
    }
  };

  const read = () => {
    if (disposed) return;
    const next = reader ? reader(track, store.getState().trackPosition) : null;
    const same =
      next === view ||
      (next !== null && view !== null && next.azimuth === view.azimuth && next.elevationOffset === view.elevationOffset);
    if (same) return;
    view = next;
    place();
  };

  const tick = () => {
    frame = 0;
    read();
    if (host.now() < until) frame = host.requestAnimationFrame(tick);
  };
  /** Read on the next frame (once the camera has moved), and keep reading until `until`. */
  const readNextFrame = () => {
    if (!frame && !disposed) frame = host.requestAnimationFrame(tick);
  };
  const follow = () => {
    until = host.now() + VIEW_FOLLOW_MS;
    readNextFrame();
  };

  const unsubscribe = store.subscribe(readNextFrame);
  for (const type of INPUTS) host.addEventListener(type, follow, { capture: true, passive: true });
  void options.loadReader().then(
    (loaded) => {
      if (disposed) return;
      reader = loaded;
      readNextFrame();
    },
    () => {},
  );

  return {
    /** Place every slot for this render (from the component's layout effect). */
    layout(next: LayoutInput) {
      input = next;
      place();
    },
    /** The view the captions are placed from (null: unknown). */
    view: () => view,
    dispose() {
      disposed = true;
      unsubscribe();
      for (const type of INPUTS) host.removeEventListener(type, follow, { capture: true });
      if (frame) host.cancelAnimationFrame(frame);
      frame = 0;
    },
  };
}

export type PullbackCaptionLayout = ReturnType<typeof createPullbackCaptionLayout>;

/** The browser window as a `LayoutHost`. */
export function windowHost(): LayoutHost {
  return {
    requestAnimationFrame: (cb) => window.requestAnimationFrame(cb),
    cancelAnimationFrame: (h) => window.cancelAnimationFrame(h),
    addEventListener: (type, fn, opts) => window.addEventListener(type, fn, opts),
    removeEventListener: (type, fn, opts) => window.removeEventListener(type, fn, opts),
    now: () => performance.now(),
    viewport: () => ({ width: window.innerWidth, height: window.innerHeight }),
  };
}

/** The camera reader, loaded apart from the first page (it pulls in react-three-fiber and three). */
export function loadSceneCameraViewReader(): Promise<CameraViewReader> {
  return import("./sceneCameraView").then((m) => m.readSceneCameraView);
}
