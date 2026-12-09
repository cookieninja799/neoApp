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
  /** The captions on screen now (the Moon holds its place through input only while it shows). */
  readonly shown?: ReadonlySet<PullbackCaptionId>;
}

/**
 * How long the captions follow the camera on every frame after the visitor's last input: past
 * OrbitControls' damping and the elevation's settling (`CAMERA_ELEVATION_SETTLE_SEC`).
 */
export const VIEW_FOLLOW_MS = 3000;
/** Below this change between two reads (radians) the camera counts as still. */
const VIEW_STILL_RAD = 1e-4;

const INPUTS = ["pointerdown", "pointermove", "pointerup", "wheel", "keydown", "resize"] as const;

/**
 * Beat 2's desktop captions placed by where things are drawn (guided-tour 02). Keeps which way
 * the camera looks, read from the camera itself (a drag turns it and it stays turned, whenever
 * the drag was), and places every caption slot from it.
 *
 * The camera is read on the animation frame after each move of the track is published (the track
 * layer publishes before it moves the camera, so a read at the publish would be a frame old), and
 * on every frame for `VIEW_FOLLOW_MS` after the visitor's last pointer, wheel or key input or a
 * resize, and after the last frame on which the turned view still changed (a drag easing out). Until the reader has loaded (it pulls in react-three-fiber, loaded apart from the first
 * page), the view is unknown.
 */
export function createPullbackCaptionLayout(options: {
  readonly store: SceneStore;
  readonly track: CameraTrack;
  readonly host: LayoutHost;
  readonly loadReader: () => Promise<CameraViewReader>;
  /**
   * Told which captions have no clear place on screen (not drawn), each time that changes: the
   * component neither shows nor reads one until it is drawn, so it fades in and is read then.
   */
  readonly onHiddenChange?: (hidden: ReadonlySet<PullbackCaptionId>) => void;
}) {
  const { store, track, host } = options;
  let reader: CameraViewReader | null = null;
  let view: CameraView | null = null;
  let input: LayoutInput | null = null;
  let disposed = false;
  let frame = 0;
  let until = 0;
  // The Moon's place round the ring this showing (null: the bottom edge; undefined: none yet).
  let moonPlace: number | null | undefined;
  let moonShownAtInput = false;
  let hiddenKey = "";

  const place = () => {
    if (!input) return;
    const viewport = host.viewport();
    const { distanceMode } = store.getState();
    // While the visitor's input moves the camera the Moon's caption, if it was on screen when the
    // input began, keeps its place; it may choose again once, after. Not yet on screen, it simply
    // takes the place for the view as it is.
    const holding = host.now() < until && moonShownAtInput;
    const hidden = new Set<PullbackCaptionId>();
    for (const [id, el] of input.slots) {
      // Measured as it is with no side: the side's accent must not change the size it is placed by.
      el.dataset.side = "";
      const placement = placePullbackCaption({
        id,
        track,
        u: input.u,
        viewport,
        size: { width: el.offsetWidth, height: el.offsetHeight },
        safeTopPx: input.safeTopPx,
        view,
        distanceMode,
        moonHold: id === "moon" && moonPlace !== undefined ? { place: moonPlace, hold: holding } : undefined,
      });
      if (id === "moon") {
        moonPlace = placement.kind === "beside" ? (placement.place ?? null) : null;
        // Appearing during the input: placed for the view as it is, then held from here.
        if (host.now() < until && input.shown?.has("moon")) moonShownAtInput = true;
      }
      // The attribute says where it went: beside its thing, the bottom edge, or nowhere.
      el.dataset.placement = placement.kind;
      el.dataset.side = placement.kind === "beside" ? placement.side : "";
      el.style.visibility = placement.kind === "hidden" ? "hidden" : "";
      if (placement.kind === "hidden") hidden.add(id);
      else el.style.transform = `translate(${Math.round(placement.box.x0)}px, ${Math.round(placement.box.y0)}px)`;
    }
    const key = [...hidden].sort().join(",");
    if (key !== hiddenKey) {
      hiddenKey = key;
      options.onHiddenChange?.(hidden);
    }
  };

  const read = () => {
    if (disposed) return;
    const next = reader ? reader(track, store.getState().trackPosition) : null;
    const same =
      next === view ||
      (next !== null && view !== null && next.azimuth === view.azimuth && next.elevationOffset === view.elevationOffset);
    if (same) return;
    // A turned view that keeps changing with no input is the drag still easing out: it counts as
    // the drag, so the Moon keeps holding, and chooses again only once the camera is still.
    const easing =
      next !== null &&
      view !== null &&
      Math.max(Math.abs(next.azimuth - view.azimuth), Math.abs(next.elevationOffset - view.elevationOffset)) > VIEW_STILL_RAD;
    view = next;
    if (easing) startFollowing();
    place();
  };

  let following = false;
  const tick = () => {
    frame = 0;
    read();
    if (host.now() < until) {
      frame = host.requestAnimationFrame(tick);
    } else if (following) {
      // The input has settled: place once more, no longer holding (the Moon may choose again).
      following = false;
      place();
    }
  };
  /** Read on the next frame (once the camera has moved), and keep reading until `until`. */
  const readNextFrame = () => {
    if (!frame && !disposed) frame = host.requestAnimationFrame(tick);
  };
  /** The camera is moving (input, or a drag easing out): follow it for `VIEW_FOLLOW_MS` more. */
  function startFollowing() {
    // Held from input that starts while it shows (a drag), not from input that merely goes on.
    if (host.now() >= until) moonShownAtInput = input?.shown?.has("moon") ?? false;
    following = true;
    until = host.now() + VIEW_FOLLOW_MS;
  }
  const follow = () => {
    startFollowing();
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
