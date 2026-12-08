"use client";

import { type ReactNode, useEffect, useState } from "react";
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
import { NeoViewHud } from "./NeoViewHud";
import { RulerHud } from "./RulerHud";
import SceneLegend from "./SceneLegend";
import { TrackReadout } from "./TrackReadout";

/**
 * Free exploration's controls: one dim line on the bottom edge (guided-tour 03; the HUD
 * prototype's captioned variant, A, on `prototype-hud` at `3d1fd5d`). Text on the Scene with a
 * soft shadow, no boxes; dim at rest, full brightness on hover or focus. What a hidden card held
 * is one press away, in a fold shown above the line: the readout under "Distance from Earth",
 * the legend under "Key", the light run's controls under "Light speed".
 *
 * The phone rule (ticket 16: stay, fold or drop, never shrink), at 390 by 844:
 *
 * | Part                                   | On a phone                        | Its true number, one tap away        |
 * |----------------------------------------|-----------------------------------|--------------------------------------|
 * | Stops (Earth, Moon's orbit, Closest    | stay, a row of four 44 px buttons | not applicable                       |
 * |   NEO, All of today's NEOs)            |                                   |                                      |
 * | Light speed                            | folds under More                  | the ruler's clock, in its fold       |
 * | Distances: True / Compressed           | folds under More (stays mounted)  | the compressed label shows whenever  |
 * |                                        |                                   | the picture is compressed, at rest   |
 * | "Earth and NEO views are always in     | folds under More                  | not a number                         |
 * |   true proportion" (where the control  |                                   |                                      |
 * |   does not apply)                      |                                   |                                      |
 * | View from a NEO…                       | folds under More                  | the NEO view's card                  |
 * | Distance from Earth (the readout)      | folds under More, opens above     | km, lunar distances, light time,     |
 * |                                        |   the line                        |   Closest today                      |
 * | Key (the legend)                       | folds under More, opens above     | each legend line                     |
 * | Start the tour again                   | folds under More                  | not a number                         |
 * | Today's NEOs list                      | stays in the title card's row     | every NEO's numbers                  |
 *
 * Desktop shows every part on the line, with no More.
 */

export type DimLineFold = "light" | "readout" | "key" | "more";

/** Text on the Scene with no box: a soft shadow keeps it readable (the prototype's). */
const TEXT_SHADOW = "[text-shadow:0_1px_3px_rgba(0,0,0,0.95),0_0_12px_rgba(0,0,0,0.8)]";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-sky-300";

function itemClass(phone: boolean): string {
  return `shrink-0 rounded px-1.5 text-[11px] leading-tight text-slate-300 hover:text-white focus-visible:text-white aria-[current=true]:text-sky-200 aria-[expanded=true]:text-white ${FOCUS_RING} ${
    phone ? "min-h-11 min-w-11" : "min-h-9"
  }`;
}

/** A fold shown above the line, centered on it. */
const FOLD_CLASS =
  "absolute bottom-full left-1/2 mb-2 w-max whitespace-normal max-w-[calc(100vw-1.5rem)] -translate-x-1/2 justify-center [text-shadow:none]";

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
  readonly phone: boolean;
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
}

/** The line itself, with no hooks (the tests press its buttons). `DimLine` wires it. */
export function DimLineBar({
  track,
  trackPosition,
  offTrack,
  phone,
  visibility,
  fold,
  rulerActive,
  appeared,
  reducedMotion,
  onToggleFold,
  onGoToStop,
  onRestart,
  slots,
}: DimLineBarProps) {
  const item = itemClass(phone);
  const fade = reducedMotion
    ? ""
    : `transition-opacity duration-700 ${appeared ? "opacity-100" : "opacity-0"}`;

  const toggle = (which: Exclude<DimLineFold, "more">, label: string) => (
    <button
      type="button"
      data-testid={`dim-line-${which}`}
      aria-expanded={fold === which}
      aria-controls={`dim-line-${which}-fold`}
      onClick={() => onToggleFold(which)}
      className={item}
    >
      {label}
    </button>
  );

  // The folds: each just after its button in the page's order (on a phone, after More), so Tab
  // goes from a button into what it opened; drawn above the line.
  const rulerShown = fold === "light" || rulerActive;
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
  const readoutFold = fold === "readout" && (
    <div id="dim-line-readout-fold" data-testid="dim-line-readout-fold" className={`${FOLD_CLASS} flex`}>
      {slots.readout}
    </div>
  );
  const keyFold = fold === "key" && (
    <div id="dim-line-key-fold" data-testid="dim-line-key-fold" className={`${FOLD_CLASS} flex`}>
      <div className="w-80 max-w-full">{slots.legend}</div>
    </div>
  );

  const stops = track && (
    <div
      role="group"
      aria-label={STOPS_GROUP_LABEL}
      data-testid="track-stops"
      className={`flex items-center ${phone ? "min-w-0 flex-1 justify-between" : "gap-0.5"}`}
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
            className={`${item} ${phone ? "min-w-0 flex-1 text-center" : ""}`}
          >
            {stopDisplayName(stop.kind)}
          </button>
        );
      })}
    </div>
  );

  const lightButton = visibility.showLightRun && toggle("light", LIGHT_SPEED_LABEL);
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
      className={item}
    >
      {RESTART_TOUR_LABEL}
    </button>
  );

  const row = phone ? (
    <>
      {stops}
      <button
        type="button"
        data-testid="dim-line-more"
        aria-expanded={fold === "more"}
        aria-controls="dim-line-more-fold"
        onClick={() => onToggleFold("more")}
        className={item}
      >
        {MORE_LABEL}
      </button>
      {/* Kept in the page while closed (`hidden`: off screen, out of the tab order), so the
          distance control folded into it keeps its own effects. */}
      <div
        id="dim-line-more-fold"
        data-testid="dim-line-more-fold"
        hidden={fold !== "more"}
        className={`absolute bottom-full right-0 mb-2 w-56 whitespace-normal ${fold === "more" ? "flex" : "hidden"} flex-col items-stretch gap-1 rounded-lg border border-slate-700/80 bg-slate-950/90 p-2 backdrop-blur-md [text-shadow:none]`}
      >
        {lightButton}
        {distance}
        {picker}
        {toggle("readout", READOUT_FOLD_LABEL)}
        {toggle("key", KEY_LABEL)}
        {restart}
      </div>
      {lightFold}
      {readoutFold}
      {keyFold}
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
      {toggle("readout", READOUT_FOLD_LABEL)}
      {readoutFold}
      {toggle("key", KEY_LABEL)}
      {keyFold}
      <Divider />
      {restart}
    </>
  );

  return (
    <div
      data-dim-line=""
      data-testid="dim-line"
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center px-3 pb-1.5 sm:px-4 ${fade}`}
    >
      <nav aria-label={DIM_LINE_LABEL} className={phone ? "w-full" : ""}>
        <div
          data-testid="dim-line-row"
          className={`pointer-events-auto relative flex items-center whitespace-nowrap opacity-60 transition-opacity hover:opacity-100 focus-within:opacity-100 motion-reduce:transition-none ${TEXT_SHADOW} ${
            phone ? "w-full gap-0.5" : "gap-1"
          } ${fold !== null || rulerActive ? "opacity-100" : ""}`}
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

function focusSkipNextFrame(): void {
  if (typeof window === "undefined") return;
  window.requestAnimationFrame(() => {
    document.querySelector<HTMLElement>('[data-testid="tour-skip"]')?.focus();
  });
}

const ACTIONS = createDimLineActions({
  tour: tourController,
  track: sceneController,
  focusSkip: focusSkipNextFrame,
});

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

  // The line fades in when the tour has ended (none under reduced motion).
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setAppeared(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  // Esc closes an open fold (and is then not also a move along the track); a press outside the
  // line closes it too.
  useEffect(() => {
    if (fold === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      setFold(null);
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
  }, [fold]);

  const inNeoView = neoViewTarget !== null;
  // Entering or leaving a NEO view (chosen from the picker, often inside More) closes an open
  // fold, so it never covers the view's card.
  // (React's "adjust state when a prop changes" pattern, during render, not in an effect.)
  const [foldsViewState, setFoldsViewState] = useState(inNeoView);
  if (foldsViewState !== inNeoView) {
    setFoldsViewState(inNeoView);
    setFold(null);
  }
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

  return (
    <DimLineBar
      track={track}
      trackPosition={trackPosition}
      offTrack={inNeoView}
      phone={phone}
      visibility={visibility}
      fold={fold}
      rulerActive={rulerHoldsLine(ruler) && visibility.showLightRun}
      appeared={appeared}
      reducedMotion={reducedMotion}
      onToggleFold={(which) => setFold((open) => (open === which ? null : which))}
      onGoToStop={ACTIONS.goToStop}
      onRestart={ACTIONS.restart}
      slots={{
        distance: distanceControlReady && <DistanceModeControl />,
        trueOnlyNote: (
          <span
            data-testid="dim-line-true-only-note"
            className={`shrink-0 px-1.5 text-[11px] leading-tight text-slate-400 ${
              phone ? "whitespace-normal py-1" : ""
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
