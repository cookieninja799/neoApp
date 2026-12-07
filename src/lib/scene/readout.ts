/**
 * The readout's numbers and text for a camera on the track. Pure.
 *
 * Distances come from the camera's place on the track (Earth radii from
 * Earth's center); kilometers, lunar distances and light time are worked from
 * it with the space module's constants and functions, and the words are in
 * `copy.opening.ts` and `copy.ts`. A stop is named by its kind's display name
 * ("Closest NEO", "All of today's NEOs"), never by the track's internal name.
 */
import { formatDuration } from "@/lib/scene/copy";
import {
  beyondLabel,
  betweenLabel,
  closerThanLabel,
  distanceFromEarthLine,
  kilometersAmount,
  lightFromEarthLine,
  lunarDistancesAmount,
  sliderValueText,
  stopDisplayName,
  stopInSentence,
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
  /** The big number's two parts: "17,520 km" and "0.05 lunar distances". */
  readonly kilometersText: string;
  readonly lunarText: string;
  /** "Light from Earth takes 0.06 s to reach your view". */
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
    kilometersText: kilometersAmount(kilometers),
    lunarText: lunarDistancesAmount(lunarDistances),
    lightLine: lightFromEarthLine(formatDuration(lightSeconds)),
  };
}

/** The stop's display name when the camera is at one; otherwise where it is between. */
export function currentStopLabel(track: CameraTrack, u: number): string {
  const stops = track.trackStops;
  if (stops.length === 0) return "";
  const at = stops.find(
    (stop) => Math.abs(stop.trackPosition - u) <= AT_STOP_TOLERANCE,
  );
  if (at) return stopDisplayName(at.kind);

  const before = [...stops].reverse().find((stop) => stop.trackPosition < u);
  const after = stops.find((stop) => stop.trackPosition > u);
  if (before && after) {
    return betweenLabel(stopInSentence(before.kind), stopInSentence(after.kind));
  }
  if (after) return closerThanLabel(stopInSentence(after.kind));
  return beyondLabel(stopInSentence(stops[stops.length - 1].kind));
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
