"use client";

import { type ReactNode, type Ref, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { effectiveLayout } from "@/lib/scene/compressedFit";
import {
  DIM_LINE_LABEL,
  LIGHT_SPEED_LABEL,
  READOUT_FOLD_LABEL,
} from "@/lib/scene/copy.dimLine";
import { TRUE_ONLY_CONTROL_NOTE } from "@/lib/scene/copy.mode";
import { KEY_LABEL, MORE_LABEL, STOPS_GROUP_LABEL, stopDisplayName } from "@/lib/scene/copy.opening";
import { RESTART_TOUR_LABEL } from "@/lib/scene/copy.tour";
import { AT_STOP_TOLERANCE } from "@/lib/scene/readout";
import type { ClosestNeo } from "@/lib/scene/sceneState";
import type { CameraTrack } from "@/lib/scene/track";
import { tourController, type TourController } from "@/lib/scene/tourController";
import {
  EARTH_TARGET,
  rulerHoldsLine,
  tourVisibility,
  type TourVisibility,
} from "@/lib/scene/tourVisibility";
import { sceneController, type TrackController } from "@/lib/scene/trackController";
import { useRulerState } from "@/lib/scene/useRulerState";
import { useSceneState } from "@/lib/scene/useSceneState";
import { useSceneTier } from "@/lib/scene/useSceneTier";
import { useTourState } from "@/lib/scene/useTourState";
import { DistanceModeControl } from "./DistanceModeControl";
import { LINE_TEXT, REST_STYLE } from "./dimLineStyle";
import { NeoViewHud } from "./NeoViewHud";
import { RulerHud } from "./RulerHud";
import SceneLegend from "./SceneLegend";
import { TrackReadout } from "./TrackReadout";

/**
 * Free exploration's controls: one dim line on the bottom edge (guided-tour 03; the HUD
 * prototype's captioned variant, A, on `prototype-hud` at `3d1fd5d`). Text on the Scene with a
 * soft shadow, no boxes; quiet at rest (by color, still WCAG AA), bright on hover, focus or an
 * open fold. On the full line, what a hidden card held is one press away in a fold above the
 * line: the readout under "Distance from Earth", the legend under "Key", the light run's
 * controls under "Light speed".
 *
 * The line folds by whether it fits, not by a breakpoint: it is measured, and when its full
 * width is more than the screen gives it, it becomes the compact line. The compact line (ticket
 * 16's rule: stay, fold or drop, never overlap or shrink), at 390 by 844 and at any width the
 * full line does not fit:
 *
 * | Part                                   | Compact line                      | Its true number, one tap away        |
 * |----------------------------------------|-----------------------------------|--------------------------------------|
 * | Stops (Earth, Closest NEO, Moon's      | stay, a row of 44 px buttons; a   | not applicable                       |
 * |   orbit, All of today's NEOs)          |   long name wraps to two lines    |                                      |
 * | Distance from Earth (the readout)      | in More, shown as soon as More    | km, lunar distances, light time,     |
 * |                                        |   opens (one tap)                 |   Closest today                      |
 * | Key (the legend)                       | in More, shown as soon as More    | each legend line                     |
 * |                                        |   opens (one tap)                 |                                      |
 * | Light speed                            | in More; opens its strip above    | the ruler's clock, in its strip      |
 * |                                        |   the line, focus moves into it   |                                      |
 * | Distances: True / Compressed           | in More (stays mounted)           | the compressed label shows whenever  |
 * |                                        |                                   |   the picture is compressed          |
 * | "Earth and NEO views are always in     | in More                           | not a number                         |
 * |   true proportion" (where the control  |                                   |                                      |
 * |   does not apply)                      |                                   |                                      |
 * | View from a NEO…                       | in More                           | the NEO view's card                  |
 * | Start the tour again                   | in More                           | not a number                         |
 * | Today's NEOs list                      | stays in the title card's row     | every NEO's numbers                  |
 *
 * Every button on the compact line and in More has a 44 px tap area; so does every button on a
 * touch screen (`touch`).
 */

export type DimLineFold = "light" | "readout" | "key" | "more";

/** Text on the Scene with no box: a soft shadow keeps it readable (the prototype's). */
const TEXT_SHADOW = "[text-shadow:0_1px_3px_rgba(0,0,0,0.95),0_0_12px_rgba(0,0,0,0.8)]";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-sky-300";

function itemClass(large: boolean): string {
  return `shrink-0 rounded px-1.5 text-[11px] leading-tight ${LINE_TEXT} hover:!text-white focus-visible:!text-white aria-[current=true]:!text-sky-200 aria-[expanded=true]:!text-white ${FOCUS_RING} ${
    large ? "min-h-11 min-w-11" : "min-h-9"
  }`;
}

/** A fold shown above the line, centered on it. */
const FOLD_CLASS =
  "absolute bottom-full left-1/2 mb-2 w-max whitespace-normal max-w-[calc(100vw-1.5rem)] -translate-x-1/2 justify-center [text-shadow:none]";

/** The toggle that opened each fold: where focus goes back when the fold closes. */
export const FOLD_BUTTON: Record<DimLineFold, string> = {
  light: "dim-line-light",
  readout: "dim-line-readout",
  key: "dim-line-key",
  more: "dim-line-more",
};

function Divider() {
  return (
    <span aria-hidden="true" className="shrink-0 select-none px-0.5 text-[11px] text-slate-600">
      |
    </span>
  );
}

export interface DimLineSlots {
  /** The distance control (True | Compressed), mounted always: it sets and moves the layout. */
  readonly distance: ReactNode;
  /** "Earth and NEO views are always in true proportion", where the control does not apply. */
  readonly trueOnlyNote: ReactNode;
  /** "View from a NEO…". */
  readonly picker: ReactNode;
  /** The ruler's controls (Run at light speed, the rates, the clock), mounted always. */
  readonly ruler: ReactNode;
  /** The readout, whole: distance from Earth to your view, light time, Closest today, slider. */
  readonly readout: ReactNode;
  /** The legend, whole. */
  readonly legend: ReactNode;
}

export interface DimLineBarProps {
  readonly track: CameraTrack | null;
  readonly trackPosition: number;
  /** At a NEO view: no stop is current. */
  readonly offTrack: boolean;
  /** The full line does not fit: the compact line (stops and More). */
  readonly compact: boolean;
  /** A touch screen: 44 px tap areas on the full line too. */
  readonly touch: boolean;
  readonly visibility: Pick<
    TourVisibility,
    "showDistanceControl" | "showTrueOnlyNote" | "showLightRun" | "showNeoPicker"
  >;
  readonly fold: DimLineFold | null;
  /** The light run holds the line open (`rulerHoldsLine`): its clock stays on screen, naming the rate. */
  readonly rulerActive: boolean;
  /** False for the first frame, so the line fades in at the end of beat 5. */
  readonly appeared: boolean;
  readonly reducedMotion: boolean;
  readonly onToggleFold: (fold: DimLineFold) => void;
  readonly onGoToStop: (stopId: string) => void;
  readonly onRestart: () => void;
  readonly slots: DimLineSlots;
  /** The row, measured by `DimLine` to decide whether the full line fits. */
  readonly rowRef?: Ref<HTMLDivElement>;
}

/** The line itself, with no hooks (the tests press its buttons). `DimLine` wires it. */
export function DimLineBar({
  track,
  trackPosition,
  offTrack,
  compact,
  touch,
  visibility,
  fold,
  rulerActive,
  appeared,
  reducedMotion,
  onToggleFold,
  onGoToStop,
  onRestart,
  slots,
  rowRef,
}: DimLineBarProps) {
  const item = itemClass(compact || touch);
  const fade = reducedMotion
    ? ""
    : `transition-opacity duration-700 ${appeared ? "opacity-100" : "opacity-0"}`;
  // One panel above the line at a time: while another fold is open the light run's strip gives
  // way (the run goes on; its clock is back when that fold closes), and Light speed says so.
  const rulerShown = fold === "light" || (rulerActive && fold === null);

  const toggle = (which: "light" | "readout" | "key", label: string, expanded: boolean) => (
    <button
      type="button"
      data-testid={FOLD_BUTTON[which]}
      aria-expanded={expanded}
      // Points only at a fold that is in the page.
      aria-controls={which === "light" || expanded ? `dim-line-${which}-fold` : undefined}
      onClick={() => onToggleFold(which)}
      className={compact ? `${item} text-left` : item}
    >
      {label}
    </button>
  );

  // The light run's strip: always in the page (the ruler keeps its keys and reduced-motion sync),
  // shown while opened or while the light run holds the line.
  const lightFold = (
    <div
      id="dim-line-light-fold"
      hidden={!rulerShown}
      data-testid="dim-line-light-fold"
      className={`${FOLD_CLASS} ${rulerShown ? "flex" : "hidden"}`}
    >
      {slots.ruler}
    </div>
  );

  const stops = track && (
    <div
      role="group"
      aria-label={STOPS_GROUP_LABEL}
      data-testid="track-stops"
      className={`flex items-center ${compact ? "min-w-0 flex-1 gap-0.5" : "gap-0.5"}`}
    >
      {track.trackStops.map((stop) => {
        const here =
          !offTrack && Math.abs(stop.trackPosition - trackPosition) <= AT_STOP_TOLERANCE;
        return (
          <button
            key={stop.id}
            type="button"
            data-testid={`stop-${stop.id}`}
            data-reveals={stop.kind === "earth" ? EARTH_TARGET : undefined}
            aria-current={here ? "true" : undefined}
            onClick={() => onGoToStop(stop.id)}
            // Compact: each stop takes an equal share and a long name wraps (never overlaps).
            className={`${item} ${compact ? "min-w-0 flex-1 whitespace-normal text-center" : ""}`}
          >
            {stopDisplayName(stop.kind)}
          </button>
        );
      })}
    </div>
  );

  const lightButton =
    visibility.showLightRun && toggle("light", LIGHT_SPEED_LABEL, rulerShown);
  const distance = (
    <>
      <div hidden={!visibility.showDistanceControl} className="shrink-0">
        {slots.distance}
      </div>
      {visibility.showTrueOnlyNote && slots.trueOnlyNote}
    </>
  );
  const picker = visibility.showNeoPicker && slots.picker;
  const restart = (
    <button
      type="button"
      data-testid="tour-restart"
      onClick={onRestart}
      className={compact ? `${item} text-left` : item}
    >
      {RESTART_TOUR_LABEL}
    </button>
  );

  const moreOpen = fold === "more";
  const row = compact ? (
    <>
      {stops}
      <button
        type="button"
        data-testid="dim-line-more"
        aria-expanded={moreOpen}
        aria-controls="dim-line-more-fold"
        onClick={() => onToggleFold("more")}
        className={item}
      >
        {MORE_LABEL}
      </button>
      {/* Kept in the page while closed (`hidden`: off screen, out of the tab order), so the
          distance control in it keeps its own effects. Opened, it shows the numbers at once (the
          readout and the legend: one tap), then the controls. Every control in it is 44 px. */}
      <div
        id="dim-line-more-fold"
        data-testid="dim-line-more-fold"
        hidden={!moreOpen}
        className={`absolute bottom-full right-0 mb-2 max-h-[70vh] w-[min(22rem,calc(100vw-1.5rem))] overflow-y-auto whitespace-normal ${moreOpen ? "flex" : "hidden"} flex-col items-stretch gap-1.5 rounded-lg border border-slate-700/80 bg-slate-950/95 p-2 backdrop-blur-md [text-shadow:none] [&_button]:min-h-11 [&_label]:min-h-11 [&_label]:min-w-11 [&_select]:min-h-11 [&_input[type=range]]:h-11`}
      >
        {moreOpen && (
          <div data-testid="dim-line-more-numbers" className="flex flex-col gap-1.5">
            <div className="[&_section]:w-full">{slots.readout}</div>
            <div className="[&_aside]:px-3">{slots.legend}</div>
          </div>
        )}
        <div className="flex flex-col items-stretch">
          {lightButton}
          {distance}
          {picker}
          {restart}
        </div>
      </div>
      {lightFold}
    </>
  ) : (
    <>
      {stops}
      {lightButton && (
        <>
          <Divider />
          {lightButton}
        </>
      )}
      {lightFold}
      <Divider />
      {distance}
      {picker && (
        <>
          <Divider />
          {picker}
        </>
      )}
      <Divider />
      {toggle("readout", READOUT_FOLD_LABEL, fold === "readout")}
      {fold === "readout" && (
        <div id="dim-line-readout-fold" data-testid="dim-line-readout-fold" className={`${FOLD_CLASS} flex`}>
          {slots.readout}
        </div>
      )}
      {toggle("key", KEY_LABEL, fold === "key")}
      {fold === "key" && (
        <div id="dim-line-key-fold" data-testid="dim-line-key-fold" className={`${FOLD_CLASS} flex`}>
          <div className="w-80 max-w-full">{slots.legend}</div>
        </div>
      )}
      <Divider />
      {restart}
    </>
  );

  return (
    <div
      data-dim-line=""
      data-testid="dim-line"
      data-layout={compact ? "compact" : "full"}
      style={REST_STYLE}
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center px-3 pb-1.5 sm:px-4 ${fade}`}
    >
      <nav aria-label={DIM_LINE_LABEL} className={compact ? "w-full" : ""}>
        <div
          ref={rowRef}
          data-testid="dim-line-row"
          data-lit={fold !== null || rulerActive ? "true" : "false"}
          className={`group/line pointer-events-auto relative flex items-center whitespace-nowrap ${TEXT_SHADOW} ${
            compact ? "w-full gap-0.5" : "gap-1"
          }`}
        >
          {row}
        </div>
      </nav>
    </div>
  );
}

/** What the line's buttons do: the existing controllers, nothing of their own. */
export function createDimLineActions(input: {
  readonly tour: Pick<TourController, "restart">;
  readonly track: Pick<TrackController, "goToStop">;
  /** Focus Skip once it is back (ticket 01: the tour starts with focus on its controls). */
  readonly focusSkip: () => void;
}) {
  return {
    restart: () => {
      input.tour.restart();
      input.focusSkip();
    },
    goToStop: (stopId: string) => input.track.goToStop(stopId),
  };
}

/**
 * The next fold when `which` is pressed, and where focus should go after (a test id), so focus
 * always lands on something visible. Light speed pressed inside More closes More around it and
 * opens the light strip: focus moves into the strip. Closing a fold returns focus to its button.
 */
export function nextFold(
  open: DimLineFold | null,
  which: DimLineFold,
  compact: boolean,
): { readonly fold: DimLineFold | null; readonly focus: string | null } {
  if (open === which) return { fold: null, focus: null };
  if (compact && which === "light" && open === "more") {
    return { fold: "light", focus: "dim-line-light-fold" };
  }
  return { fold: which, focus: null };
}

/** Where focus goes when Esc closes `fold`: its button, or More when that button is folded. */
export function focusAfterEscape(fold: DimLineFold, compact: boolean): string {
  if (compact && fold !== "more") return FOLD_BUTTON.more;
  return FOLD_BUTTON[fold];
}

/**
 * Focus a test id, or the first button, select or input inside it, on the next frame; when it is
 * not in the page yet, try again for up to `frames` frames (a card that mounts with the change).
 */
function focusSoon(testId: string, frames = 1): void {
  window.requestAnimationFrame(() => {
    const el = document.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
    if (!el) {
      if (frames > 1) focusSoon(testId, frames - 1);
      return;
    }
    const target = el.matches("button, select, input")
      ? el
      : el.querySelector<HTMLElement>("button, select, input");
    target?.focus();
  });
}

function focusSkipNextFrame(): void {
  if (typeof window === "undefined") return;
  focusSoon("tour-skip");
}

/** The line's real actions (the tests press these too). */
export const DIM_LINE_ACTIONS = createDimLineActions({
  tour: tourController,
  track: sceneController,
  focusSkip: focusSkipNextFrame,
});

/** What the line's full width depends on: which controls it holds (not where the camera is). */
export function fitKey(content: {
  readonly stops: number;
  readonly lightRun: boolean;
  readonly distanceControl: boolean;
  readonly trueOnlyNote: boolean;
  readonly picker: boolean;
  readonly touch: boolean;
}): string {
  const flag = (b: boolean) => (b ? "1" : "0");
  return `${content.stops}|${flag(content.lightRun)}${flag(content.distanceControl)}${flag(
    content.trueOnlyNote,
  )}${flag(content.picker)}${flag(content.touch)}`;
}

/**
 * What the line knows about fitting: the room it has, and the full line's measured width for
 * each content it has shown in full (`fitKey`). Measured whenever the window or the content
 * changes, so it decides both ways: a content's own width, not the widest seen.
 */
export interface LineFit {
  readonly room: number;
  readonly needed: Readonly<Record<string, number>>;
}

export const INITIAL_FIT: LineFit = { room: Number.POSITIVE_INFINITY, needed: {} };

/** A new measurement: the room, or a content's full width. The same object when nothing moved. */
export function measureFit(
  fit: LineFit,
  event: { readonly room: number } | { readonly key: string; readonly fullWidth: number },
): LineFit {
  if ("room" in event) {
    return Math.abs(event.room - fit.room) <= 0.5 ? fit : { ...fit, room: event.room };
  }
  const before = fit.needed[event.key];
  if (before !== undefined && Math.abs(before - event.fullWidth) <= 0.5) return fit;
  return { ...fit, needed: { ...fit.needed, [event.key]: event.fullWidth } };
}

/**
 * Compact when this content's full width is known and more than the room. Never measured, it is
 * drawn in full once to be measured (before the frame is painted; see `DimLine`).
 */
export function isCompact(fit: LineFit, key: string): boolean {
  const need = fit.needed[key];
  return need !== undefined && need > fit.room + 0.5;
}

/** Room the line has: the wrapper's width less its padding. */
function availableWidth(wrapper: HTMLElement): number {
  const style = window.getComputedStyle(wrapper);
  return wrapper.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
}

/** The line, wired to the Scene state, the tour, the ruler and the tier. Mounted by `SceneHud`. */
export function DimLine({
  phone,
  onSelectClosest,
}: {
  readonly phone: boolean;
  readonly onSelectClosest?: (closest: ClosestNeo) => void;
}) {
  const { track, trackPosition, neoViewTarget } = useSceneState();
  const { reducedMotion } = useSceneTier();
  const tour = useTourState();
  const ruler = useRulerState();
  const [fold, setFold] = useState<DimLineFold | null>(null);
  const [appeared, setAppeared] = useState(false);
  const rowRef = useRef<HTMLDivElement>(null);
  // Whether focus is somewhere in the line (kept when the focused control is hidden under it).
  const focusInLine = useRef(false);

  const inNeoView = neoViewTarget !== null;
  const canCompress = track
    ? effectiveLayout(track, trackPosition, 1, neoViewTarget) > 0
    : false;
  const visibility = tourVisibility({
    phase: tour.phase,
    beatId: tour.beat?.id ?? null,
    labelException: "none",
    phone,
    canCompress,
    inNeoView,
    reducedMotion,
  });
  // The Distances control sets the layout when it mounts, so it waits until the tour's end has
  // settled the layout (ticket 01's rule; see `SceneHud.tour.test.tsx`).
  const distanceControlReady = !tour.layoutSettling;

  // Whether the full line fits, by measuring it: each content's own full width against the room
  // now (`LineFit`), so the line folds and unfolds as the window or its content changes.
  const key = fitKey({
    stops: track?.trackStops.length ?? 0,
    lightRun: visibility.showLightRun,
    distanceControl: visibility.showDistanceControl && distanceControlReady,
    trueOnlyNote: visibility.showTrueOnlyNote,
    picker: visibility.showNeoPicker,
    touch: phone,
  });
  const [fit, setFit] = useState(INITIAL_FIT);
  const compact = isCompact(fit, key);

  // The line fades in when the tour has ended (none under reduced motion).
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setAppeared(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  // Measure the room, and the full line whenever it is drawn in full. The observer reports
  // before the frame is painted, and `flushSync` folds the line in that same frame, so a content
  // tried in full that does not fit is never seen overflowing. A new content (a new `key`)
  // observes afresh, which measures it at once.
  useLayoutEffect(() => {
    const row = rowRef.current;
    const wrapper = row?.closest<HTMLElement>("[data-dim-line]");
    if (!row || !wrapper || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const room = availableWidth(wrapper);
      const full = wrapper.getAttribute("data-layout") === "full";
      const fullWidth = row.getBoundingClientRect().width;
      flushSync(() =>
        setFit((prev) => {
          const withRoom = measureFit(prev, { room });
          return full ? measureFit(withRoom, { key, fullWidth }) : withRoom;
        }),
      );
    };
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    observer.observe(wrapper);
    return () => observer.disconnect();
  }, [key]);

  // Where focus is: in the line, or not. A control hidden while focused (folded into More, or
  // More gone) loses focus with no new target; that still counts as in the line.
  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const onIn = () => {
      focusInLine.current = true;
    };
    const onOut = (event: FocusEvent) => {
      const to = event.relatedTarget;
      if (to instanceof Node && !row.contains(to)) focusInLine.current = false;
    };
    // A press elsewhere (the Scene, which takes no focus) moves the visitor out of the line.
    const onPress = (event: PointerEvent) => {
      if (!(event.target instanceof Node && row.contains(event.target))) focusInLine.current = false;
    };
    row.addEventListener("focusin", onIn);
    row.addEventListener("focusout", onOut);
    window.addEventListener("pointerdown", onPress, true);
    return () => {
      row.removeEventListener("focusin", onIn);
      row.removeEventListener("focusout", onOut);
      window.removeEventListener("pointerdown", onPress, true);
    };
  }, []);

  // Focus never sits on nothing. When the line folds or unfolds, focus that was in it and is no
  // longer on anything drawn moves to More, or to the line's first control. When a NEO view
  // opens (the picker, which was focused, is gone; on the compact line More closed around it),
  // it moves to the view's card.
  useEffect(() => {
    const row = rowRef.current;
    if (!row || !focusInLine.current) return;
    window.requestAnimationFrame(() => {
      const active = document.activeElement;
      const drawn =
        active instanceof HTMLElement && active !== document.body && active.getClientRects().length > 0;
      if (drawn) return;
      if (inNeoView) {
        focusSoon("neo-view-hud", 10);
        return;
      }
      const next = compact
        ? row.querySelector<HTMLElement>(`[data-testid="${FOLD_BUTTON.more}"]`)
        : row.querySelector<HTMLElement>("button");
      next?.focus();
    });
  }, [compact, inNeoView]);

  // Esc closes an open fold (and is then not also a move along the track), returning focus to
  // its button; a press outside the line closes it too.
  useEffect(() => {
    if (fold === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      const inLine = document.activeElement?.closest("[data-dim-line]");
      setFold(null);
      if (inLine) focusSoon(focusAfterEscape(fold, compact));
    };
    const onPress = (event: Event) => {
      if (event.target instanceof Element && event.target.closest("[data-dim-line]")) return;
      setFold(null);
    };
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("pointerdown", onPress, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("pointerdown", onPress, true);
    };
  }, [fold, compact]);

  // Entering or leaving a NEO view (chosen from the picker, often inside More) closes an open
  // fold, so it never covers the view's card. (React's "adjust state when a prop changes"
  // pattern, during render, not in an effect.)
  const [foldsViewState, setFoldsViewState] = useState(inNeoView);
  if (foldsViewState !== inNeoView) {
    setFoldsViewState(inNeoView);
    setFold(null);
  }

  return (
    <DimLineBar
      track={track}
      trackPosition={trackPosition}
      offTrack={inNeoView}
      compact={compact}
      touch={phone}
      visibility={visibility}
      fold={fold}
      rulerActive={rulerHoldsLine(ruler) && visibility.showLightRun}
      appeared={appeared}
      reducedMotion={reducedMotion}
      rowRef={rowRef}
      onToggleFold={(which) => {
        const next = nextFold(fold, which, compact);
        setFold(next.fold);
        if (next.focus) focusSoon(next.focus);
      }}
      onGoToStop={DIM_LINE_ACTIONS.goToStop}
      onRestart={DIM_LINE_ACTIONS.restart}
      slots={{
        distance: distanceControlReady && <DistanceModeControl />,
        trueOnlyNote: (
          <span
            data-testid="dim-line-true-only-note"
            className={`shrink-0 px-1.5 text-[11px] leading-tight ${LINE_TEXT} ${
              compact ? "whitespace-normal py-1" : ""
            }`}
          >
            {TRUE_ONLY_CONTROL_NOTE}
          </span>
        ),
        picker: <NeoViewHud />,
        ruler: <RulerHud />,
        readout: <TrackReadout onSelectClosest={onSelectClosest} />,
        legend: <SceneLegend />,
      }}
    />
  );
}
