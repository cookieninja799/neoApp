"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { effectiveLayout } from "@/lib/scene/compressedFit";
import { sceneStore as sharedSceneStore, type SceneStore } from "@/lib/scene/sceneState";
import {
  liveCaptionText,
  placePullbackCaption,
  pullbackCaptionAt,
  pullbackDistanceLine,
  pullbackHasStarted,
  pullbackStillLines,
  type CameraView,
  type PullbackCaption,
  type PullbackCaptionId,
  type PullbackDistanceLine,
} from "@/lib/scene/tourCaptions";
import {
  tourController as sharedTourController,
  type TourController,
} from "@/lib/scene/tourController";
import { useTourState } from "@/lib/scene/useTourState";
import { readSceneCameraView } from "./sceneCameraView";
import { usePhoneLayout, useTitleCardBottom } from "./SceneHud";

/** The drawn layout counts as compressed above this share (as the tour's compressed label does). */
const DRAWN_COMPRESSED_THRESHOLD = 0.01;
/** Between the distance line and Skip, on the desktop's bottom edge. */
const DISTANCE_LINE_GAP_PX = 12;
/** Between the title card and the highest a caption may sit. */
const TITLE_CARD_GAP_PX = 8;
/**
 * How long the captions follow the camera on every frame after the visitor's last input: past
 * OrbitControls' damping and the elevation's settling (`CAMERA_ELEVATION_SETTLE_SEC`).
 */
const VIEW_FOLLOW_MS = 3000;

function readDrawnCompressed(store: SceneStore): boolean {
  const s = store.getState();
  if (!s.track) return false;
  return (
    effectiveLayout(s.track, s.trackPosition, s.distanceMode, s.neoViewTarget) >
    DRAWN_COMPRESSED_THRESHOLD
  );
}

function NasaTag() {
  return (
    <span className="ml-1.5 inline-block rounded border border-sky-700 bg-sky-950 px-1 py-px align-[1px] text-[9px] font-medium uppercase leading-none tracking-wide text-sky-200">
      NASA
    </span>
  );
}

function CaptionWords({ caption }: { readonly caption: PullbackCaption }) {
  return (
    <>
      {caption.text}
      {caption.tag && <NasaTag />}
      {caption.note && (
        <span className="ml-1 text-[11px] text-slate-400">({caption.note})</span>
      )}
    </>
  );
}

export interface TourCaptionsViewProps {
  readonly phone: boolean;
  /** Every caption of the beat, in order (each has its own slot, so it can fade in and out). */
  readonly captions: readonly PullbackCaption[];
  /** The captions on screen: one at most while the camera moves; all of them when still. */
  readonly shownIds: readonly PullbackCaptionId[];
  /** Reduced motion: the still lines of beat 2's final frame, with no fade. */
  readonly still: boolean;
  readonly distance: PullbackDistanceLine | null;
  /** The polite live region's text (`liveCaptionText`). */
  readonly liveText: string;
  readonly slotRef?: (id: PullbackCaptionId, el: HTMLParagraphElement | null) => void;
  readonly distanceRef?: (el: HTMLDivElement | null) => void;
}

/**
 * The tour's caption layer, drawn (guided-tour 02). The live region is always mounted, so the
 * first caption is read as it appears; the visible captions are hidden from the screen reader,
 * which reads each once from the live region. On the desktop a moving caption is placed beside
 * its thing by its host (`TourCaptions`); on a phone, and under reduced motion, the captions sit
 * on the bottom edge above Skip and Next. The distance line is never live: it counts every frame.
 */
export function TourCaptionsView({
  phone,
  captions,
  shownIds,
  still,
  distance,
  liveText,
  slotRef,
  distanceRef,
}: TourCaptionsViewProps) {
  const headingId = useId();
  const beside = !phone && !still;
  // Shorter than the quiet stretch between two captions, so the old one has gone first.
  const fadeClass = "transition-opacity duration-300 ease-out";

  const slots = captions.map((caption) => {
    const shown = shownIds.includes(caption.id);
    // A caption fades out only into an empty stretch: once the next one shows, it is gone at
    // once, so two are never on screen together, however long a frame takes.
    const fade = still || (!shown && shownIds.length > 0) ? "" : fadeClass;
    return (
      <p
        key={caption.id}
        ref={slotRef ? (el) => slotRef(caption.id, el) : undefined}
        aria-hidden="true"
        data-testid={`tour-caption-${caption.id}`}
        data-shown={shown ? "true" : "false"}
        data-placement={beside ? "beside" : "bottom-edge"}
        className={
          beside
            ? `fixed left-0 top-0 z-[15] w-max max-w-[16rem] rounded-md border border-slate-700/60 bg-slate-950/75 px-2.5 py-1.5 text-[13px] leading-snug text-slate-100 backdrop-blur-sm data-[side=left]:border-r-2 data-[side=left]:border-r-sky-300/70 data-[side=right]:border-l-2 data-[side=right]:border-l-sky-300/70 ${fade} ${
                shown ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
              }`
            : `${still ? "" : "[grid-area:1/1]"} max-w-full justify-self-center rounded-md bg-slate-950/75 px-2.5 py-1 text-center text-xs leading-snug text-slate-100 backdrop-blur-sm ${fade} ${
                shown ? "opacity-100" : "opacity-0"
              }`
        }
      >
        <CaptionWords caption={caption} />
      </p>
    );
  });

  const distanceLine = distance && (
    <div
      ref={distanceRef}
      role="group"
      aria-labelledby={headingId}
      data-testid="tour-distance-line"
      className={
        phone
          ? "pointer-events-none flex max-w-full items-baseline justify-center gap-1.5 whitespace-nowrap leading-tight"
          : "pointer-events-none fixed bottom-4 right-[calc(50%+9.75rem)] z-20 flex h-11 flex-col items-end justify-center leading-tight"
      }
    >
      <span
        id={headingId}
        className={`${phone ? "text-[9px]" : "text-[10px] tracking-wide"} font-medium uppercase text-slate-400`}
      >
        {distance.heading}
      </span>
      <span
        data-testid="tour-distance-amount"
        className={`${phone ? "text-[11px]" : "text-xs"} tabular-nums text-slate-200`}
      >
        {distance.amount}
      </span>
    </div>
  );

  const hasCaptions = captions.length > 0;

  return (
    <>
      <div role="status" aria-live="polite" data-testid="tour-captions-live" className="sr-only">
        {liveText}
      </div>

      {hasCaptions && beside && slots}

      {(hasCaptions || distanceLine) && (phone || still) ? (
        <div
          data-testid="tour-captions-bottom"
          className="pointer-events-none fixed inset-x-3 bottom-[4.25rem] z-20 flex flex-col items-center gap-1.5 sm:inset-x-4 sm:bottom-[4.75rem]"
        >
          {hasCaptions && (
            <div className={still ? "flex flex-col items-center gap-1" : "grid w-full"}>
              {slots}
            </div>
          )}
          {phone && distanceLine}
        </div>
      ) : null}

      {!phone && distanceLine}
    </>
  );
}

export interface TourCaptionsProps {
  /** Optional overrides for tests. */
  readonly controller?: TourController;
  readonly store?: SceneStore;
  readonly forcePhone?: boolean;
}

/**
 * Beat 2's captions and distance line (guided-tour 02), mounted by `TourHud` (the tour's caption
 * layer; ticket 04 adds beat 3's). Reads the tour and the Scene state itself; which caption shows
 * and where is `tourCaptions.ts`.
 */
export function TourCaptions({
  controller = sharedTourController,
  store = sharedSceneStore,
  forcePhone,
}: TourCaptionsProps) {
  const matchedPhone = usePhoneLayout();
  const phone = forcePhone ?? matchedPhone;
  const titleBottom = useTitleCardBottom();
  const tour = useTourState(controller);
  const inBeat2 = tour.phase !== "ended" && tour.beat?.id === "pullback";
  // The plan gives beat 2 no timed part under reduced motion: it cuts to its final still frame.
  const still = inBeat2 && (tour.beat?.durationSec ?? 0) <= 0;

  const track = useSyncExternalStore(store.subscribe, () => store.getState().track, () => null);
  const closest = useSyncExternalStore(
    store.subscribe,
    () => store.getState().closestNeo,
    () => null,
  );
  // Only beat 2 follows the camera every frame.
  const u = useSyncExternalStore(
    store.subscribe,
    () => (inBeat2 ? store.getState().trackPosition : Number.NaN),
    () => Number.NaN,
  );
  const drawnCompressed = useSyncExternalStore(
    store.subscribe,
    () => inBeat2 && readDrawnCompressed(store),
    () => false,
  );

  // A replay from farther out first eases back to Earth: no caption until it is there.
  const [startedSeq, setStartedSeq] = useState<number | null>(null);
  const atEarth = inBeat2 && track !== null && pullbackHasStarted(track, u);
  if (atEarth && startedSeq !== tour.stepSeq) setStartedSeq(tour.stepSeq);
  const started = atEarth || startedSeq === tour.stepSeq;

  // Which way the camera looks, read from the camera itself: a drag turns it and it stays turned,
  // whether the drag was in this beat, before it, or in an earlier play of it. The closest NEO's
  // caption is placed by where its marker is drawn from there. Read when the beat starts, on every
  // move of the track, and on every frame for a while after the visitor's last pointer, wheel or
  // key input (a drag, and the camera's damping and settling after it).
  const [view, setView] = useState<CameraView | null>(null);
  const readView = inBeat2 && !still && !phone && track !== null;
  useEffect(() => {
    if (!readView || !track) return;
    const read = () => {
      const next = readSceneCameraView(track, store.getState().trackPosition);
      setView((prev) =>
        prev === next ||
        (prev && next && prev.azimuth === next.azimuth && prev.elevationOffset === next.elevationOffset)
          ? prev
          : next,
      );
    };
    let frame = 0;
    let until = 0;
    const tick = () => {
      read();
      frame = performance.now() < until ? requestAnimationFrame(tick) : 0;
    };
    const follow = () => {
      until = performance.now() + VIEW_FOLLOW_MS;
      if (!frame) frame = requestAnimationFrame(tick);
    };
    read();
    const unsubscribe = store.subscribe(read);
    const inputs = ["pointerdown", "pointermove", "pointerup", "wheel", "keydown"] as const;
    for (const type of inputs) window.addEventListener(type, follow, { capture: true, passive: true });
    return () => {
      unsubscribe();
      for (const type of inputs) window.removeEventListener(type, follow, { capture: true });
      cancelAnimationFrame(frame);
    };
  }, [readView, track, store]);

  const words = useMemo(
    () => (track ? pullbackStillLines(track, closest) : []),
    [track, closest],
  );
  const current =
    inBeat2 && !still && started && track ? pullbackCaptionAt(track, u, closest) : null;
  const shownIds: PullbackCaptionId[] = still
    ? words.map((caption) => caption.id)
    : current
      ? [current.id]
      : [];
  const liveText = still ? liveCaptionText(words) : current ? liveCaptionText([current]) : "";
  const distance =
    inBeat2 && track && Number.isFinite(u) ? pullbackDistanceLine(track, u, drawnCompressed) : null;

  // Place each caption on screen beside its thing, from its measured size, before paint. A
  // caption fading out is placed too, so it stays with its thing as the camera moves on.
  const slots = useRef(new Map<PullbackCaptionId, HTMLParagraphElement>());
  const distanceEl = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    if (!phone && !still && track && inBeat2) {
      for (const [id, el] of slots.current) {
        const size = { width: el.offsetWidth, height: el.offsetHeight };
        const placement = placePullbackCaption({
          id,
          track,
          u,
          viewport,
          size,
          safeTopPx: titleBottom + TITLE_CARD_GAP_PX,
          view,
        });
        // The attribute says where it went: beside its thing, the bottom edge, or nowhere.
        el.dataset.placement = placement.kind;
        el.dataset.side = placement.kind === "beside" ? placement.side : "";
        el.style.visibility = placement.kind === "hidden" ? "hidden" : "";
        if (placement.kind !== "hidden") {
          const { box } = placement;
          el.style.transform = `translate(${Math.round(box.x0)}px, ${Math.round(box.y0)}px)`;
        }
      }
    }
    // The distance line ends just left of Skip, whatever Skip and Next measure.
    const line = distanceEl.current;
    const skip = document.querySelector<HTMLElement>('[data-testid="tour-skip"]');
    if (line && skip && !phone) {
      line.style.right = `${Math.round(viewport.width - skip.getBoundingClientRect().left + DISTANCE_LINE_GAP_PX)}px`;
    }
  });

  return (
    <TourCaptionsView
      phone={phone}
      captions={inBeat2 ? words : []}
      shownIds={shownIds}
      still={still}
      distance={distance}
      liveText={liveText}
      slotRef={(id, el) => {
        if (el) slots.current.set(id, el);
        else slots.current.delete(id);
      }}
      distanceRef={(el) => {
        distanceEl.current = el;
      }}
    />
  );
}
