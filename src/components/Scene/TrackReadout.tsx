"use client";

import { useId } from "react";
import {
  KEYS_HINT,
  READOUT_REGION_LABEL,
  SKIP_DESCRIPTION,
  SKIP_LABEL,
  SLIDER_LABEL,
  STOPS_GROUP_LABEL,
} from "@/lib/scene/copy.opening";
import { effectiveLayout } from "@/lib/scene/compressedFit";
import {
  COMPRESSED_READOUT_LINE,
  isCompressedShown,
} from "@/lib/scene/copy.mode";
import { captionAt } from "@/lib/scene/opening";
import {
  cameraReadout,
  currentStopLabel,
  distanceAtTrackPosition,
  sliderText,
} from "@/lib/scene/readout";
import { useSceneState } from "@/lib/scene/useSceneState";
import { sceneController } from "@/lib/scene/trackController";

const SLIDER_STEPS = 1000;

function NasaTag() {
  return (
    <span className="ml-1.5 inline-block rounded border border-sky-700 bg-sky-950 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-sky-200">
      NASA
    </span>
  );
}

/**
 * The always-visible readout (real text, not canvas text): the caption for
 * where the camera is, how far it is from Earth in kilometers and lunar
 * distances, light travel time for that distance, the current stop's name, and
 * the slider that is the track, with a tick and a button per stop. Skip shows
 * while the opening pull-back runs.
 */
export function TrackReadout() {
  const {
    track,
    trackPosition,
    closestNeo,
    pullbackActive,
    distanceMode,
    neoViewTarget,
  } = useSceneState();
  const hintId = useId();
  if (!track) return null;

  // In the compressed view a camera distance would be read off a picture that
  // is not to scale: the line says "compressed" and names the rings instead.
  const compressed = isCompressedShown(
    effectiveLayout(track, trackPosition, distanceMode, neoViewTarget),
  );

  const readout = cameraReadout(distanceAtTrackPosition(track, trackPosition));
  const stopLabel = currentStopLabel(track, trackPosition);
  const caption = captionAt(track, trackPosition, closestNeo);

  return (
    <section
      aria-label={READOUT_REGION_LABEL}
      data-testid="track-readout"
      className="pointer-events-auto w-full max-w-xl rounded-lg border border-slate-700/80 bg-slate-950/90 px-3 py-2 text-xs text-slate-100 backdrop-blur-md sm:px-4 sm:py-2.5"
    >
      <div className="flex items-start justify-between gap-3">
        <p
          data-testid="track-caption"
          className="min-h-[2.5em] leading-snug text-slate-50 sm:text-sm"
        >
          {caption.text}
          {caption.tag && <NasaTag />}
          {caption.note && (
            <span className="ml-1.5 text-slate-300">({caption.note})</span>
          )}
        </p>
        {pullbackActive && (
          <button
            type="button"
            data-testid="skip-opening"
            data-skip=""
            aria-label={SKIP_DESCRIPTION}
            onClick={() => sceneController.skip()}
            className="min-h-11 shrink-0 rounded border border-slate-500 bg-slate-900 px-3 py-1 text-xs font-medium text-slate-50 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 sm:min-h-8"
          >
            {SKIP_LABEL}
          </button>
        )}
      </div>

      <p
        data-testid="track-readout-distance"
        className="mt-1 leading-snug text-slate-200"
      >
        <span className="font-medium text-slate-50">{stopLabel}</span>
        <span className="sr-only">: </span>
        <span aria-hidden="true" className="px-1.5 text-slate-400">
          ·
        </span>
        {compressed ? (
          <span data-testid="track-readout-compressed">
            {COMPRESSED_READOUT_LINE}
          </span>
        ) : (
          <>
            <span>{readout.distanceLine}</span>
            <span className="sr-only">; </span>
            <span aria-hidden="true" className="px-1.5 text-slate-400">
              ·
            </span>
            <span>{readout.lightLine}</span>
          </>
        )}
      </p>

      <div className="relative mt-2 px-2">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-2 top-1/2 h-0">
          {track.trackStops.map((stop) => (
            <span
              key={stop.id}
              className="absolute -top-2 h-4 w-px bg-slate-400"
              style={{ left: `${stop.trackPosition * 100}%` }}
            />
          ))}
        </div>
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
          className="relative block h-8 w-full cursor-pointer accent-sky-300"
        />
      </div>
      <p id={hintId} className="sr-only">
        {KEYS_HINT}
      </p>

      <div
        role="group"
        aria-label={STOPS_GROUP_LABEL}
        className="mt-1 flex flex-wrap gap-1.5"
      >
        {track.trackStops.map((stop) => {
          const here = Math.abs(stop.trackPosition - trackPosition) <= 0.01;
          return (
            <button
              key={stop.id}
              type="button"
              data-testid={`stop-${stop.id}`}
              aria-current={here ? "true" : undefined}
              onClick={() => sceneController.goToStop(stop.id)}
              className={`min-h-9 rounded border px-2.5 py-1 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 ${
                here
                  ? "border-sky-400 bg-sky-950 text-sky-100"
                  : "border-slate-600 bg-slate-900 text-slate-100 hover:bg-slate-800"
              }`}
            >
              {stop.name}
            </button>
          );
        })}
      </div>
    </section>
  );
}
