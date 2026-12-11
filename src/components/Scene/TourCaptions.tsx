"use client";

import { useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { effectiveLayout } from "@/lib/scene/compressedFit";
import { sceneStore as sharedSceneStore, type SceneStore } from "@/lib/scene/sceneState";
import { nextArrivalWords } from "@/lib/scene/rulerController";
import { useRulerState } from "@/lib/scene/useRulerState";
import {
  lightBeatCaption,
  lightClockLine,
  liveCaptionText,
  pullbackCaptionAt,
  pullbackDistanceLine,
  pullbackHasStarted,
  pullbackStillLines,
  type PullbackCaption,
  type PullbackCaptionId,
  type PullbackDistanceLine,
} from "@/lib/scene/tourCaptions";
import {
  tourController as sharedTourController,
  type TourController,
} from "@/lib/scene/tourController";
import { useTourState } from "@/lib/scene/useTourState";
import {
  createPullbackCaptionLayout,
  loadSceneCameraViewReader,
  windowHost,
  type LayoutInput,
  type PullbackCaptionLayout,
} from "./pullbackCaptionLayout";
import { usePhoneLayout, useTitleCardBottom } from "./SceneHud";

/** The drawn layout counts as compressed above this share (as the tour's compressed label does). */
const DRAWN_COMPRESSED_THRESHOLD = 0.01;
/** Between the distance line and Skip, on the desktop's bottom edge. */
const DISTANCE_LINE_GAP_PX = 12;
/** Between the title card and the highest a caption may sit. */
const TITLE_CARD_GAP_PX = 8;
/** No caption held back for want of a clear place. */
const NONE: ReadonlySet<PullbackCaptionId> = new Set();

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

function CaptionWords({
  caption,
  phone = false,
}: {
  readonly caption: PullbackCaption;
  readonly phone?: boolean;
}) {
  if (phone && caption.phoneText) {
    // One line on a phone (guided-tour 04): the short words and the tag; the live region still
    // reads the whole sentence with its note.
    return (
      <span className="whitespace-nowrap">
        {caption.phoneText}
        {caption.tag && <NasaTag />}
      </span>
    );
  }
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
  /** What the line on the bottom edge is: beat 2's distance line, or beat 3's light clock. */
  readonly lineKind?: "distance" | "clock";
  /** Under beat 3's clock: the NEO the light reaches next (guided-tour 26). */
  readonly nextArrival?: string | null;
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
  lineKind = "distance",
  nextArrival = null,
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
    // once, so two are never on screen together, however long a frame takes. "Gone at once" needs
    // transition-property none: with the class merely dropped it falls back to `all`, and a fade
    // already running toward 0 keeps running (its end value has not changed).
    const fade = still ? "" : !shown && shownIds.length > 0 ? "transition-none" : fadeClass;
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
        <CaptionWords caption={caption} phone={phone} />
      </p>
    );
  });

  const distanceLine = distance && (
    <div
      ref={distanceRef}
      role="group"
      aria-labelledby={headingId}
      data-testid={lineKind === "clock" ? "tour-light-clock" : "tour-distance-line"}
      className={
        phone
          ? "pointer-events-none flex max-w-full flex-wrap items-baseline justify-center gap-x-1.5 whitespace-nowrap leading-tight"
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
        data-testid={lineKind === "clock" ? "tour-light-clock-amount" : "tour-distance-amount"}
        className={`${phone ? "text-[11px]" : "text-xs"} tabular-nums text-slate-200`}
      >
        {distance.amount}
      </span>
      {nextArrival && (
        <span
          data-testid="tour-next-arrival"
          // Its own row under the clock on a phone, at the clock's own size.
          className={`${phone ? "w-full text-center text-[11px]" : "text-xs"} tabular-nums text-slate-200`}
        >
          {nextArrival}
        </span>
      )}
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

/**
 * Whether the desktop layout places the captions beside their things (`placing`), and whether
 * the view draws beat 2's stacked still lines (`viewStill`). Beat 3's one caption is placed
 * beside the closest NEO in its still frame too, so it never lands on the bottom edge over a
 * NEO's pill (guided-tour 04).
 */
export function captionMode(input: {
  readonly beat: "pullback" | "light";
  readonly still: boolean;
  readonly phone: boolean;
  readonly hasTrack: boolean;
}): { readonly placing: boolean; readonly viewStill: boolean } {
  const viewStill = input.still && input.beat === "pullback";
  return { placing: !viewStill && !input.phone && input.hasTrack, viewStill };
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
  const ruler = useRulerState();
  const inBeat2 = tour.phase !== "ended" && tour.beat?.id === "pullback";
  // Beat 3 (guided-tour 04): the jet line beside the closest NEO, the light clock on the bottom edge.
  const inBeat3 = tour.phase !== "ended" && tour.beat?.id === "light";
  const inCaptionBeat = inBeat2 || inBeat3;
  // The plan gives a beat no timed part under reduced motion: it cuts to its final still frame.
  const still = inCaptionBeat && (tour.beat?.durationSec ?? 0) <= 0;

  const track = useSyncExternalStore(store.subscribe, () => store.getState().track, () => null);
  const closest = useSyncExternalStore(
    store.subscribe,
    () => store.getState().closestNeo,
    () => null,
  );
  // Beats 2 and 3 follow the camera; null where the track position is not known (off them, and on
  // the server: a null sentinel, since React compares server snapshots with ===).
  const u = useSyncExternalStore<number | null>(
    store.subscribe,
    () => (inCaptionBeat ? store.getState().trackPosition : null),
    () => null,
  );
  const drawnCompressed = useSyncExternalStore(
    store.subscribe,
    () => inBeat2 && readDrawnCompressed(store),
    () => false,
  );

  // A replay from farther out first eases back to Earth: no caption until it is there.
  const [startedSeq, setStartedSeq] = useState<number | null>(null);
  const atEarth = inBeat2 && track !== null && u !== null && pullbackHasStarted(track, u);
  if (atEarth && startedSeq !== tour.stepSeq) setStartedSeq(tour.stepSeq);
  const started = inBeat3 || atEarth || startedSeq === tour.stepSeq;

  // The desktop captions are placed by `pullbackCaptionLayout`, from which way the camera looks
  // (read from the camera itself: a drag turns it and it stays turned, whenever the drag was).
  const mode = captionMode({ beat: inBeat3 ? "light" : "pullback", still, phone, hasTrack: track !== null });
  const placing = inCaptionBeat && mode.placing;
  const layoutRef = useRef<PullbackCaptionLayout | null>(null);
  const lastInput = useRef<LayoutInput | null>(null);
  // Captions with no clear place on screen yet (a small window at the Earth stop): not shown and
  // not read until they are drawn, so they fade in and are read as they appear.
  const [notDrawn, setNotDrawn] = useState<ReadonlySet<PullbackCaptionId>>(NONE);
  useLayoutEffect(() => {
    if (!placing || !track) return;
    const layout = createPullbackCaptionLayout({
      store,
      track,
      host: windowHost(),
      loadReader: loadSceneCameraViewReader,
      onHiddenChange: (hidden) => setNotDrawn(new Set(hidden)),
    });
    layoutRef.current = layout;
    if (lastInput.current) layout.layout(lastInput.current);
    return () => {
      layout.dispose();
      layoutRef.current = null;
    };
  }, [placing, track, store]);

  const pullbackWords = useMemo(
    () => (track ? pullbackStillLines(track, closest) : []),
    [track, closest],
  );
  const lightCaption = useMemo(() => lightBeatCaption(closest), [closest]);
  const words = inBeat3 ? (lightCaption ? [lightCaption] : []) : pullbackWords;
  const atU = inBeat3
    ? lightCaption
    : inBeat2 && !still && started && track && u !== null
      ? pullbackCaptionAt(track, u, closest)
      : null;
  const current = atU && !(placing && notDrawn.has(atU.id)) ? atU : null;
  const shownIds: PullbackCaptionId[] = still
    ? words.map((caption) => caption.id)
    : current
      ? [current.id]
      : [];
  const liveText = still ? liveCaptionText(words) : current ? liveCaptionText([current]) : "";
  // Beat 3's clock replaces the distance line; under reduced motion no clock runs (06's rule).
  const distance = inBeat3
    ? still
      ? null
      : lightClockLine(ruler)
    : inBeat2 && track && u !== null && Number.isFinite(u)
      ? pullbackDistanceLine(track, u, drawnCompressed)
      : null;

  // `!still` is only a guard: under reduced motion no run starts, so `rulerHoldsLine` (inside
  // `nextArrivalWords`) is what keeps the line off.
  const nextArrival =
    inBeat3 && !still && track ? nextArrivalWords(ruler, track.neoStops) : null;

  // Place each caption on screen beside its thing, from its measured size, before paint. A
  // caption fading out is placed too, so it stays with its thing as the camera moves on.
  const slots = useRef(new Map<PullbackCaptionId, HTMLParagraphElement>());
  const distanceEl = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    if (placing && u !== null) {
      lastInput.current = { slots: slots.current, u, safeTopPx: titleBottom + TITLE_CARD_GAP_PX, shown: new Set(shownIds) };
      layoutRef.current?.layout(lastInput.current);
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
      captions={inCaptionBeat ? words : []}
      shownIds={shownIds}
      still={mode.viewStill}
      distance={distance}
      lineKind={inBeat3 ? "clock" : "distance"}
      nextArrival={nextArrival}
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
