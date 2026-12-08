"use client";

import { type ReactNode, useId, useState } from "react";
import {
  KEYS_HINT,
  MORE_LABEL,
  READOUT_HEADING,
  SKIP_DESCRIPTION,
  SKIP_LABEL,
  SLIDER_LABEL,
  STOPS_GROUP_LABEL,
  closestTodayLine,
  neoViewStretchLabel,
  stopDisplayName,
} from "@/lib/scene/copy.opening";
import { getKnownNeo } from "@/lib/scene/neoViewControl";
import { effectiveLayout } from "@/lib/scene/compressedFit";
import {
  COMPRESSED_READOUT_LINE,
  isCompressedShown,
} from "@/lib/scene/copy.mode";
import { CAPTION_WINDOW, captionAt } from "@/lib/scene/opening";
import {
  AT_STOP_TOLERANCE,
  cameraReadout,
  currentStopLabel,
  distanceAtTrackPosition,
  sliderText,
} from "@/lib/scene/readout";
import type { ClosestNeo } from "@/lib/scene/sceneState";
import type { CameraTrack } from "@/lib/scene/track";
import { useSceneState } from "@/lib/scene/useSceneState";
import { sceneController } from "@/lib/scene/trackController";

const SLIDER_STEPS = 1000;

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950";

function NasaTag() {
  return (
    <span className="ml-1.5 inline-block rounded border border-sky-700 bg-sky-950 px-1.5 py-0.5 text-[10px] font-medium uppercase leading-none tracking-wide text-sky-200">
      NASA
    </span>
  );
}

export interface TrackReadoutProps {
  /** The phone layout (stay, fold or drop): see `SceneHud.tsx`'s table. */
  readonly phone: boolean;
  /** Opens the closest NEO's panel (SceneLoader's select handler). */
  readonly onSelectClosest?: (closest: ClosestNeo) => void;
  /** Phone only: controls folded under "More", kept mounted while folded. */
  readonly foldedControls?: ReactNode;
}

/** The readout, wired to the Scene state. */
export function TrackReadout({
  phone,
  onSelectClosest,
  foldedControls,
}: TrackReadoutProps) {
  const {
    track,
    trackPosition,
    closestNeo,
    pullbackActive,
    distanceMode,
    neoViewTarget,
  } = useSceneState();
  if (!track) return null;

  // In the compressed view a camera distance would be read off a picture that
  // is not to scale: the line says "compressed" and names the rings instead.
  const compressed = isCompressedShown(
    effectiveLayout(track, trackPosition, distanceMode, neoViewTarget),
  );
  // At a NEO view the camera is beside that NEO, off the track: name it, not a stop.
  const viewStop = track.neoStops.find((stop) => stop.neoId === neoViewTarget);
  const neoViewName = viewStop
    ? (getKnownNeo(viewStop.neoId)?.name ?? viewStop.name)
    : null;

  return (
    <ReadoutPanel
      neoViewName={neoViewName}
      track={track}
      trackPosition={trackPosition}
      closestNeo={closestNeo}
      pullbackActive={pullbackActive}
      compressed={compressed}
      phone={phone}
      onSelectClosest={onSelectClosest}
      foldedControls={foldedControls}
    />
  );
}

export interface ReadoutPanelProps extends TrackReadoutProps {
  readonly track: CameraTrack;
  readonly trackPosition: number;
  readonly closestNeo: ClosestNeo | null;
  readonly pullbackActive: boolean;
  readonly compressed: boolean;
  /** The NEO a NEO view is beside, or null on the track. */
  readonly neoViewName?: string | null;
  /** For tests: the phone's More fold starts open. */
  readonly initialMoreOpen?: boolean;
}

/**
 * The compact readout (real text, not canvas text): a visible heading, the
 * camera's distance from Earth (kilometers large, lunar distances beside),
 * the light line, the name of the stretch, the stop's caption, the slider
 * that is the track, "Closest today" (a button that opens that NEO's panel)
 * and Skip while the opening pull-back runs.
 *
 * On a phone the light line, the caption and the `foldedControls` (the ruler
 * and the distance control, measured: see `SceneHud.tsx`) are behind "More" (a
 * real button with `aria-expanded`), the slider is dropped and the stops are
 * a row of short buttons inside the panel. On desktop every line shows, with
 * the slider, and the stops are their own column at the right edge
 * (`StopsList`).
 */
export function ReadoutPanel({
  track,
  trackPosition,
  closestNeo,
  pullbackActive,
  compressed,
  phone,
  onSelectClosest,
  foldedControls,
  neoViewName = null,
  initialMoreOpen = false,
}: ReadoutPanelProps) {
  const headingId = useId();
  const hintId = useId();
  const foldId = useId();
  const [moreOpen, setMoreOpen] = useState(initialMoreOpen);

  const readout = cameraReadout(distanceAtTrackPosition(track, trackPosition));
  const offTrack = neoViewName !== null;
  const stopLabel = currentStopLabel(track, trackPosition);
  const stretchText = offTrack ? neoViewStretchLabel(neoViewName) : stopLabel;
  const caption = captionAt(track, trackPosition, closestNeo);
  // At the Today stop the caption names the closest NEO, which "Closest today" already does.
  const todayStop = track.trackStops.find((stop) => stop.kind === "today");
  // At a NEO view the track's caption would describe a place the camera is not at.
  const captionRepeatsClosest =
    offTrack ||
    (closestNeo !== null &&
    todayStop !== undefined &&
      Math.abs(todayStop.trackPosition - trackPosition) <= CAPTION_WINDOW);

  const skip = pullbackActive && (
    <button
      type="button"
      data-testid="skip-opening"
      data-skip=""
      aria-label={SKIP_DESCRIPTION}
      onClick={() => sceneController.skip()}
      className={`min-h-9 shrink-0 rounded border border-slate-500 bg-slate-900 px-3 py-1 text-xs font-medium text-slate-50 hover:bg-slate-800 ${FOCUS_RING}`}
    >
      {SKIP_LABEL}
    </button>
  );

  // The second-level lines: on desktop always shown, on a phone behind "More".
  const lightLine = !compressed && (
    <p data-testid="readout-light" className="mt-1 leading-snug text-slate-200">
      {readout.lightLine}
    </p>
  );
  const captionLine = !captionRepeatsClosest && (
    <p data-testid="track-caption" className="mt-1 leading-snug text-slate-300">
      {caption.text}
      {caption.tag && <NasaTag />}
      {caption.note && <span className="ml-1.5">({caption.note})</span>}
    </p>
  );

  const heading = (
    <h2 id={headingId} className="text-[11px] font-medium leading-tight text-slate-300">
      {READOUT_HEADING}
    </h2>
  );
  const distance = (
    <p data-testid="track-readout-distance" className="mt-0.5 leading-tight text-slate-200">
      {compressed ? (
        <span data-testid="track-readout-compressed">{COMPRESSED_READOUT_LINE}</span>
      ) : (
        <>
          <span
            className={`font-semibold tabular-nums text-slate-50 ${
              phone ? "text-base" : "block text-2xl"
            }`}
          >
            {readout.kilometersText}
          </span>
          <span className="sr-only">, </span>
          <span className={phone ? "ml-1.5" : ""}>{readout.lunarText}</span>
        </>
      )}
    </p>
  );
  const stretch = (
    <p
      data-testid="readout-stretch"
      className="mt-0.5 font-medium leading-snug text-slate-50"
    >
      {stretchText}
    </p>
  );
  const keysHint = (
    <p id={hintId} className="sr-only">
      {KEYS_HINT}
    </p>
  );
  const closestRow = (closestNeo || skip) && (
    <div className="mt-1 flex items-center justify-between gap-2">
      {closestNeo ? (
        <ClosestTodayButton closest={closestNeo} onSelect={onSelectClosest} />
      ) : (
        <span />
      )}
      {skip}
    </div>
  );

  if (phone) {
    return (
      <section
        aria-labelledby={headingId}
        data-testid="track-readout"
        className="pointer-events-auto w-full rounded-lg border border-slate-700/80 bg-slate-950/90 px-2.5 py-1 text-xs text-slate-100 backdrop-blur-md"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            {heading}
            {distance}
          </div>
          <button
            type="button"
            data-testid="readout-more"
            aria-expanded={moreOpen}
            aria-controls={foldId}
            onClick={() => setMoreOpen((open) => !open)}
            className={`min-h-11 min-w-11 shrink-0 rounded border border-slate-500 bg-slate-900 px-3 text-xs font-medium text-slate-50 hover:bg-slate-800 ${FOCUS_RING}`}
          >
            {MORE_LABEL}
          </button>
        </div>
        {/* Under More, at the panel's full width: the longest label ("Between the Moon's orbit
            and all of today's NEOs") then fits on one line at 390 px. */}
        {stretch}
        {/* The fold stays in the page while closed (`hidden`: off screen and out of the tab
            order), so the controls folded into it keep running their own effects. */}
        <div
          id={foldId}
          data-testid="readout-more-fold"
          hidden={!moreOpen}
          className="space-y-1.5 pb-1"
        >
          {moreOpen && lightLine}
          {moreOpen && captionLine}
          {foldedControls}
        </div>
        {keysHint}
        {closestRow}
        <div className="mt-1">
          <StopsList
            track={track}
            trackPosition={trackPosition}
            layout="row"
            offTrack={offTrack}
          />
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby={headingId}
      data-testid="track-readout"
      className="pointer-events-auto w-64 rounded-lg border border-slate-700/80 bg-slate-950/90 px-3 py-2.5 text-xs text-slate-100 backdrop-blur-md"
    >
      {heading}
      {distance}
      {lightLine}
      {stretch}
      {captionLine}
      <input
        type="range"
        data-testid="track-slider"
        aria-label={SLIDER_LABEL}
        aria-describedby={hintId}
        aria-valuetext={
          compressed
            ? `${stopLabel}, ${COMPRESSED_READOUT_LINE}`
            : sliderText(track, trackPosition)
        }
        min={0}
        max={SLIDER_STEPS}
        step={1}
        value={Math.round(trackPosition * SLIDER_STEPS)}
        onChange={(event) =>
          sceneController.setPosition(Number(event.target.value) / SLIDER_STEPS)
        }
        className="mt-1.5 block h-6 w-full cursor-pointer accent-sky-300"
      />
      {keysHint}
      {closestRow}
    </section>
  );
}

/** "Closest today: <name>, 0.3 lunar distances": opens that NEO's panel. No hooks, so a test can press it. */
export function ClosestTodayButton({
  closest,
  onSelect,
}: {
  closest: ClosestNeo;
  onSelect?: (closest: ClosestNeo) => void;
}) {
  return (
    <button
      type="button"
      data-testid="closest-today"
      onClick={() => onSelect?.(closest)}
      className={`min-h-8 min-w-0 rounded text-left font-medium leading-snug text-sky-200 underline decoration-sky-700 underline-offset-2 hover:text-sky-100 ${FOCUS_RING}`}
    >
      {closestTodayLine(closest.name, closest.lunarDistances)}
      <NasaTag />
    </button>
  );
}

/** The stops, wired to the Scene state (the desktop column at the right edge). */
export function TrackStops({ layout }: { layout: "column" | "row" }) {
  const { track, trackPosition, neoViewTarget } = useSceneState();
  if (!track) return null;
  return (
    <StopsList
      track={track}
      trackPosition={trackPosition}
      layout={layout}
      offTrack={neoViewTarget !== null}
    />
  );
}

/**
 * A button per stop, by its display name. As a column (desktop, at the right
 * edge) a thin bar beside the buttons fills down to the camera's place on the
 * track; as a row (phone) the buttons are short. At a NEO view (`offTrack`)
 * the camera is at no stop, so none is marked current.
 */
export function StopsList({
  track,
  trackPosition,
  layout,
  offTrack = false,
}: {
  track: CameraTrack;
  trackPosition: number;
  layout: "column" | "row";
  offTrack?: boolean;
}) {
  const column = layout === "column";
  const buttons = track.trackStops.map((stop) => {
    const here =
      !offTrack && Math.abs(stop.trackPosition - trackPosition) <= AT_STOP_TOLERANCE;
    return (
      <button
        key={stop.id}
        type="button"
        data-testid={`stop-${stop.id}`}
        aria-current={here ? "true" : undefined}
        onClick={() => sceneController.goToStop(stop.id)}
        className={`rounded border font-medium ${FOCUS_RING} ${
          column
            ? "min-h-9 w-full px-3 py-1 text-left text-xs"
            : "min-h-9 min-w-0 flex-auto px-1 py-0.5 text-center text-[11px] leading-tight"
        } ${
          here
            ? "border-sky-400 bg-sky-950 text-sky-100"
            : "border-slate-600 bg-slate-900/90 text-slate-100 hover:bg-slate-800"
        }`}
      >
        {stopDisplayName(stop.kind)}
      </button>
    );
  });

  if (!column) {
    return (
      <div
        role="group"
        aria-label={STOPS_GROUP_LABEL}
        data-testid="track-stops"
        className="flex gap-1"
      >
        {buttons}
      </div>
    );
  }

  const filled = Math.min(Math.max(trackPosition, 0), 1) * 100;
  return (
    <div
      role="group"
      aria-label={STOPS_GROUP_LABEL}
      data-testid="track-stops"
      className="pointer-events-auto flex gap-2 rounded-lg border border-slate-700/80 bg-slate-950/80 p-2 backdrop-blur-md"
    >
      <div
        aria-hidden="true"
        data-testid="track-progress"
        className="relative w-1 shrink-0 overflow-hidden rounded-full bg-slate-700"
      >
        <div
          className="absolute inset-x-0 top-0 rounded-full bg-sky-300"
          style={{ height: `${filled}%` }}
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">{buttons}</div>
    </div>
  );
}
