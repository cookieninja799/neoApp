/**
 * The readout's numbers and text for a camera on the track. Pure.
 *
 * Distances come from the camera's place on the track (Earth radii from
 * Earth's center); kilometers, lunar distances and light time are worked from
 * it with the space module's constants and functions, and the words are in
 * `copy.opening.ts` and `copy.ts`.
 */
import { lightTravelTimeLine } from "@/lib/scene/copy";
import {
  beyondLabel,
  betweenLabel,
  closerThanLabel,
  distanceFromEarthLine,
  sliderValueText,
} from "@/lib/scene/copy.opening";
import {
  EARTH_RADIUS_KM,
  LUNAR_DISTANCE_KM,
  lightTravelSeconds,
} from "@/lib/scene/space";
import type { CameraTrack } from "@/lib/scene/track";

/** How close (in track position) the camera is to a stop to be "at" it. */
export const AT_STOP_TOLERANCE = 0.01;

export interface CameraReadout {
  readonly kilometers: number;
  readonly lunarDistances: number;
  readonly lightSeconds: number;
  readonly distanceLine: string;
  readonly lightLine: string;
}

/** The camera's distance from Earth's center, in Earth radii, at a track position. */
export function distanceAtTrackPosition(track: CameraTrack, u: number): number {
  const clamped = Number.isFinite(u) ? Math.min(Math.max(u, 0), 1) : 0;
  return Math.exp(track.logMin + (track.logMax - track.logMin) * clamped);
}

export function cameraReadout(distanceEarthRadii: number): CameraReadout {
  const radii =
    Number.isFinite(distanceEarthRadii) && distanceEarthRadii > 0
      ? distanceEarthRadii
      : 0;
  const kilometers = radii * EARTH_RADIUS_KM;
  const lunarDistances = kilometers / LUNAR_DISTANCE_KM;
  const lightSeconds = lightTravelSeconds(kilometers);
  return {
    kilometers,
    lunarDistances,
    lightSeconds,
    distanceLine: distanceFromEarthLine(kilometers, lunarDistances),
    lightLine: lightTravelTimeLine(lightSeconds),
  };
}

/** The stop's name when the camera is at one; otherwise where it is between. */
export function currentStopLabel(track: CameraTrack, u: number): string {
  const stops = track.trackStops;
  if (stops.length === 0) return "";
  const at = stops.find(
    (stop) => Math.abs(stop.trackPosition - u) <= AT_STOP_TOLERANCE,
  );
  if (at) return at.name;

  const before = [...stops].reverse().find((stop) => stop.trackPosition < u);
  const after = stops.find((stop) => stop.trackPosition > u);
  if (before && after) return betweenLabel(before.name, after.name);
  if (after) return closerThanLabel(after.name);
  return beyondLabel(stops[stops.length - 1].name);
}

/** The slider's spoken value: stop name, kilometers, lunar distances. */
export function sliderText(track: CameraTrack, u: number): string {
  const readout = cameraReadout(distanceAtTrackPosition(track, u));
  return sliderValueText(
    currentStopLabel(track, u),
    readout.kilometers,
    readout.lunarDistances,
  );
}
