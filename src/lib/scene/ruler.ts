/**
 * The light ruler's numbers. Pure: no DOM, no `three`.
 *
 * The ruler is the track's pull-back played at a labeled multiple of light
 * speed: at 1x the camera passes one lunar distance every 1.2822 seconds
 * (`LIGHT_SECONDS_PER_LUNAR_DISTANCE`). Nothing here has a geometry of its own;
 * the camera's distance from Earth is the one length, and the pulse, the
 * arrival markers and the clock all read it.
 */
import {
  EARTH_RADII_PER_LUNAR_DISTANCE,
  LIGHT_SECONDS_PER_LUNAR_DISTANCE,
} from "@/lib/scene/space";
import type { CameraTrack } from "@/lib/scene/track";

/** The fixed presets, as multiples of light speed. 1x is opt-in: nothing starts at it. */
export const LIGHT_SPEED_RATES: readonly number[] = [1, 20, 200];

/** The track's pull-back crosses the day in about this many seconds. */
export const DAY_CROSSING_SECONDS = 6;

/** Lunar distances at which the ruler draws a ring and its label. */
export const RING_LUNAR_DISTANCES: readonly number[] = [1, 10, 100];

/** A cap that keeps products finite for absurd inputs. */
const MAX_VALUE = 1e300;

function clean(value: number): number {
  if (!(value > 0)) return 0; // zero, negatives and NaN
  return Math.min(value, MAX_VALUE);
}

/** Lunar distances the camera passes in `elapsedSeconds` at `multiple` times light speed. */
export function travelDistanceLunar(
  elapsedSeconds: number,
  multiple: number,
): number {
  const lightSeconds = lightSecondsTraveled(elapsedSeconds, multiple);
  return lightSeconds / LIGHT_SECONDS_PER_LUNAR_DISTANCE;
}

/** The same distance in Earth radii. */
export function travelDistanceEarthRadii(
  elapsedSeconds: number,
  multiple: number,
): number {
  return Math.min(
    travelDistanceLunar(elapsedSeconds, multiple) *
      EARTH_RADII_PER_LUNAR_DISTANCE,
    MAX_VALUE,
  );
}

/** The light time the visitor has "traveled": elapsed seconds times the multiple. */
export function lightSecondsTraveled(
  elapsedSeconds: number,
  multiple: number,
): number {
  const elapsed = clean(elapsedSeconds);
  const rate = clean(multiple);
  if (elapsed === 0 || rate === 0) return 0;
  return Math.min(elapsed * rate, MAX_VALUE);
}

/** Add one frame (`frameSeconds`, real time) at `multiple` to the light time traveled. */
export function stepTraveled(
  traveledLightSeconds: number,
  frameSeconds: number,
  multiple: number,
): number {
  return Math.min(
    clean(traveledLightSeconds) + lightSecondsTraveled(frameSeconds, multiple),
    MAX_VALUE,
  );
}

export interface DistancedNeo {
  readonly id: string;
  /** Distance from Earth's center, in Earth radii. */
  readonly distance: number;
}

/** The ids of the NEOs the traveling camera (or the pulse) has reached, in the order given. */
export function reachedNeoIds(
  neos: readonly DistancedNeo[],
  cameraDistanceEarthRadii: number,
): string[] {
  if (!(cameraDistanceEarthRadii > 0)) return [];
  return neos
    .filter((neo) => neo.distance <= cameraDistanceEarthRadii)
    .map((neo) => neo.id);
}

/**
 * The multiple that crosses `distanceEarthRadii` (the Today stop) in about
 * `DAY_CROSSING_SECONDS`, matching the track's pull-back. Rounded to two
 * significant figures so its label reads as a number; never below 1.
 */
export function dayPaceMultiple(distanceEarthRadii: number): number {
  const lunar = clean(distanceEarthRadii) / EARTH_RADII_PER_LUNAR_DISTANCE;
  const raw = (lunar * LIGHT_SECONDS_PER_LUNAR_DISTANCE) / DAY_CROSSING_SECONDS;
  if (!Number.isFinite(raw) || raw <= 1) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const rounded = Math.round(raw / (magnitude / 10)) * (magnitude / 10);
  return Math.min(Math.max(rounded, 1), MAX_VALUE);
}

/** The presets plus the day pace, ascending, each multiple once. */
export function rulerRates(dayMultiple: number): number[] {
  const all = [...LIGHT_SPEED_RATES, dayMultiple].filter(
    (rate) => Number.isFinite(rate) && rate >= 1,
  );
  return [...new Set(all)].sort((a, b) => a - b);
}

/** Where a ring at `lunarDistances` sits: Earth radii from Earth's center. */
export function ringRadiusEarthRadii(lunarDistances: number): number {
  return clean(lunarDistances) * EARTH_RADII_PER_LUNAR_DISTANCE;
}

/** The track position (0 to 1) whose camera distance is `distanceEarthRadii`; clamped. */
export function trackPositionAtDistance(
  track: CameraTrack,
  distanceEarthRadii: number,
): number {
  if (!(distanceEarthRadii > 0)) return 0;
  const span = track.logMax - track.logMin;
  if (!(span > 0)) return 0;
  const u = (Math.log(distanceEarthRadii) - track.logMin) / span;
  if (Number.isNaN(u)) return 0;
  return Math.min(Math.max(u, 0), 1);
}
