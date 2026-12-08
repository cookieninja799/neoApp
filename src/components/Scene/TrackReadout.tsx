"use client";

import { useId } from "react";
import {
  KEYS_HINT,
  READOUT_HEADING,
  SKIP_DESCRIPTION,
  SKIP_LABEL,
  SLIDER_LABEL,
  closestTodayLine,
  neoViewStretchLabel,
} from "@/lib/scene/copy.opening";
import { getKnownNeo } from "@/lib/scene/neoViewControl";
import { effectiveLayout } from "@/lib/scene/compressedFit";
import {
  COMPRESSED_READOUT_LINE,
  isCompressedShown,
} from "@/lib/scene/copy.mode";
import { CAPTION_WINDOW, captionAt } from "@/lib/scene/opening";
import {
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
  /** Opens the closest NEO's panel (SceneLoader's select handler). */
  readonly onSelectClosest?: (closest: ClosestNeo) => void;
}

/** The readout, wired to the Scene state. */
export function TrackReadout({ onSelectClosest }: TrackReadoutProps) {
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
      onSelectClosest={onSelectClosest}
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
}

/**
 * The readout (real text, not canvas text): a visible heading, the camera's
 * distance from Earth (kilometers large, lunar distances beside), the light
 * line, the name of the stretch, the stop's caption, the slider that is the
 * track, "Closest today" (a button that opens that NEO's panel) and Skip while
 * the opening pull-back runs.
 *
 * Since guided-tour 03 it is summoned: it opens above the dim line from
 * "Distance from Earth" (`DimLine`), at every size, and is not on screen at
 * rest. The stops are the line's own buttons.
 */
export function ReadoutPanel({
  track,
  trackPosition,
  closestNeo,
  pullbackActive,
  compressed,
  onSelectClosest,
  neoViewName = null,
}: ReadoutPanelProps) {
  const headingId = useId();
  const hintId = useId();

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

  return (
    <section
      aria-labelledby={headingId}
      data-testid="track-readout"
      className="pointer-events-auto w-64 max-w-full rounded-lg border border-slate-700/80 bg-slate-950/90 px-3 py-2.5 text-xs text-slate-100 backdrop-blur-md"
    >
      <h2 id={headingId} className="text-[11px] font-medium leading-tight text-slate-300">
        {READOUT_HEADING}
      </h2>
      <p data-testid="track-readout-distance" className="mt-0.5 leading-tight text-slate-200">
        {compressed ? (
          <span data-testid="track-readout-compressed">{COMPRESSED_READOUT_LINE}</span>
        ) : (
          <>
            <span className="block text-2xl font-semibold tabular-nums text-slate-50">
              {readout.kilometersText}
            </span>
            <span className="sr-only">, </span>
            <span>{readout.lunarText}</span>
          </>
        )}
      </p>
      {!compressed && (
        <p data-testid="readout-light" className="mt-1 leading-snug text-slate-200">
          {readout.lightLine}
        </p>
      )}
      <p data-testid="readout-stretch" className="mt-0.5 font-medium leading-snug text-slate-50">
        {stretchText}
      </p>
      {!captionRepeatsClosest && (
        <p data-testid="track-caption" className="mt-1 leading-snug text-slate-300">
          {caption.text}
          {caption.tag && <NasaTag />}
          {caption.note && <span className="ml-1.5">({caption.note})</span>}
        </p>
      )}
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
      <p id={hintId} className="sr-only">
        {KEYS_HINT}
      </p>
      {(closestNeo || skip) && (
        <div className="mt-1 flex items-center justify-between gap-2">
          {closestNeo ? (
            <ClosestTodayButton closest={closestNeo} onSelect={onSelectClosest} />
          ) : (
            <span />
          )}
          {skip}
        </div>
      )}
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
