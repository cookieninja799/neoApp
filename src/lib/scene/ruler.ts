/**
 * The light ruler's numbers. Pure: no DOM, no `three`.
 *
 * Light leaves Earth at a labeled multiple of light speed while the camera holds still
 * (guided-tour 04, reversal 1): at 1x the front passes one lunar distance every 1.2822 seconds
 * (`LIGHT_SECONDS_PER_LUNAR_DISTANCE`). The light time traveled is the one length: the pulse's
 * radius, the arrival countdowns and the clock all read it.
 */
import { fitCompressedOverview, tightenedCompressedDistance } from "@/lib/scene/compressedFit";
import {
  EARTH_RADII_PER_LUNAR_DISTANCE,
  LIGHT_SECONDS_PER_LUNAR_DISTANCE,
} from "@/lib/scene/space";

/** The fixed presets, as multiples of light speed. */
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

// ---------------------------------------------------------------------------
// The pulse and the run (guided-tour 04): the camera holds still and the light
// leaves Earth. Its front is the distance light has traveled, from Earth.
// ---------------------------------------------------------------------------

/** Light seconds to cover `earthRadii` from Earth's center. */
export function lightSecondsAtEarthRadii(earthRadii: number): number {
  return (
    (clean(earthRadii) / EARTH_RADII_PER_LUNAR_DISTANCE) *
    LIGHT_SECONDS_PER_LUNAR_DISTANCE
  );
}

/** The pulse's radius (Earth radii from Earth's center): the light time traveled, at light speed. */
export function pulseRadiusEarthRadii(traveledLightSeconds: number): number {
  return travelDistanceEarthRadii(traveledLightSeconds, 1);
}

/** A run ends once its front is this far past the farthest NEO, so it is seen to pass it. */
export const RUN_END_PAST_FARTHEST = 1.1;

/**
 * The light time at which a run ends: past the farthest NEO (`neoDistances`, Earth radii), and
 * never before the Moon's orbit (a day with no NEOs runs to the Moon's orbit only).
 */
export function runEndLightSeconds(neoDistances: readonly number[]): number {
  let farthest = EARTH_RADII_PER_LUNAR_DISTANCE;
  for (const distance of neoDistances) {
    if (Number.isFinite(distance) && distance > farthest) farthest = distance;
  }
  return lightSecondsAtEarthRadii(farthest) * RUN_END_PAST_FARTHEST;
}

/** In the tour, 1x holds all the way when it reaches the farthest NEO within about this. */
export const TOUR_LIGHT_ONE_X_LIMIT_SECONDS = 12;

/** The tour's rate over its run: `initial`, then `stepTo` once the light time passes `stepAtLightSeconds`. */
export interface LightRatePlan {
  readonly initial: number;
  /** Null when the run stays at `initial` the whole way. */
  readonly stepAtLightSeconds: number | null;
  readonly stepTo: number;
}

/**
 * The light beat's rate (spec, beat 3): 1x from the step that starts it, so the light crosses the
 * Moon's orbit at true speed. When 1x would not reach the farthest NEO within about 12 s, the rate
 * steps to the day pace once the front has passed the Moon's orbit.
 */
export function tourLightRatePlan(input: {
  readonly farthestNeoLightSeconds: number;
  readonly dayMultiple: number;
}): LightRatePlan {
  const steps =
    input.farthestNeoLightSeconds > TOUR_LIGHT_ONE_X_LIMIT_SECONDS &&
    Number.isFinite(input.dayMultiple) &&
    input.dayMultiple > 1;
  return {
    initial: 1,
    stepAtLightSeconds: steps ? LIGHT_SECONDS_PER_LUNAR_DISTANCE : null,
    stepTo: steps ? input.dayMultiple : 1,
  };
}

/** The plan's multiple once `traveledLightSeconds` of light time have passed. */
export function multipleAtTraveled(plan: LightRatePlan, traveledLightSeconds: number): number {
  if (plan.stepAtLightSeconds === null) return plan.initial;
  return traveledLightSeconds > plan.stepAtLightSeconds ? plan.stepTo : plan.initial;
}

/**
 * Where a distance from Earth is drawn, in Earth radii: in the true layout (`layout` 0) its own
 * radius; compressed (1) where `DistanceModeLayer` draws a NEO at that Miss distance (the Moon's
 * ring at 6); between, the same straight blend. So the pulse's front, the rings and the NEOs all
 * meet where the light really meets them.
 */
export function drawnRadiusEarthRadii(
  lunarDistances: number,
  layout: number,
  farthestCompressed: number,
): number {
  const t = Number.isFinite(layout) ? Math.min(Math.max(layout, 0), 1) : 0;
  const real = ringRadiusEarthRadii(lunarDistances);
  if (t === 0) return real;
  const compressed = tightenedCompressedDistance(clean(lunarDistances), farthestCompressed);
  return real + (compressed - real) * t;
}

/**
 * The compressed layout's farthest radius for the day's NEOs (as `DistanceModeLayer` fits it:
 * the NEOs' true places, the viewport's aspect).
 */
export function compressedFarthestForStops(
  stops: readonly { readonly neoCenter: { readonly x: number; readonly y: number; readonly z: number } }[],
  aspect: number,
): number {
  const neos = stops.map((stop) => {
    const { x, y, z } = stop.neoCenter;
    const length = Math.hypot(x, y, z);
    return {
      missDistanceLunar: length / EARTH_RADII_PER_LUNAR_DISTANCE,
      direction: length > 0 ? { x: x / length, y: y / length, z: z / length } : { x: 0, y: 1, z: 0 },
    };
  });
  return fitCompressedOverview({ neos, aspect }).farthest;
}

/** What a NEO's arrival label says. */
export type ArrivalState =
  | { readonly kind: "countdown"; readonly remainingSeconds: number }
  | { readonly kind: "reached" }
  | { readonly kind: "still"; readonly seconds: number };

/**
 * A NEO `neoLightSeconds` of light away: counting down until the front reaches it, then reached.
 * With no light run to count against (`traveledLightSeconds` null: reduced motion, a label shown
 * at rest), its light time, still.
 */
export function arrivalState(
  neoLightSeconds: number,
  traveledLightSeconds: number | null,
): ArrivalState {
  if (traveledLightSeconds === null) return { kind: "still", seconds: neoLightSeconds };
  if (traveledLightSeconds >= neoLightSeconds) return { kind: "reached" };
  return { kind: "countdown", remainingSeconds: neoLightSeconds - traveledLightSeconds };
}

/**
 * Whether a NEO's arrival label is wanted (the labels layer still decides whether arrival labels
 * show at all, and places them under the name): on every NEO for the tour's light beat and while
 * the light run holds the line; otherwise only on the revealed NEO (hover, focus, a tap).
 */
export function arrivalWanted(
  input: {
    readonly inTourLightBeat: boolean;
    readonly runHolds: boolean;
    readonly revealed: string | null;
  },
  neoId: string,
): boolean {
  return input.inTourLightBeat || input.runHolds || input.revealed === neoId;
}

/** A screen box, in px. */
export interface ScreenRect {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}

/** Ring labels keep this far from the screen's edges... */
export const RING_LABEL_EDGE_PX = 8;
/** ...and this far above the bottom edge, clear of Skip and Next and the captions' row. */
export const RING_LABEL_SAFE_BOTTOM_PX = 96;

/**
 * The first of a ring label's spots (the ring's far side first, then round it) that is on screen,
 * above the bottom controls, and clear of every obstacle (NEO name stacks, named labels, inner
 * rings' labels), or null: the label then gives way (guided-tour 04).
 */
export function pickRingLabelSpot(
  candidates: readonly ScreenRect[],
  obstacles: readonly ScreenRect[],
  viewport: { readonly width: number; readonly height: number },
): number | null {
  const overlaps = (a: ScreenRect, b: ScreenRect) =>
    a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  for (let i = 0; i < candidates.length; i += 1) {
    const c = candidates[i];
    if (![c.x0, c.y0, c.x1, c.y1].every(Number.isFinite)) continue;
    if (c.x0 < RING_LABEL_EDGE_PX || c.y0 < RING_LABEL_EDGE_PX) continue;
    if (c.x1 > viewport.width - RING_LABEL_EDGE_PX) continue;
    if (c.y1 > viewport.height - RING_LABEL_SAFE_BOTTOM_PX) continue;
    if (obstacles.some((o) => overlaps(c, o))) continue;
    return i;
  }
  return null;
}

/**
 * Round a ring from its far side: the angles, in degrees, a ring label tries in turn (whole ring:
 * on the phone's far day the far side and its shoulders are where the NEOs' stacks sit).
 */
export const RING_LABEL_ANGLES_DEG = [0, 20, -20, 40, -40, 60, -60, 80, -80, 100, -100, 120, -120, 140, -140, 160, -160, 180];

/**
 * The world points, in the orbital plane, a ring label of `radius` tries in turn: from the far
 * side of the ring from the camera at (cameraX, cameraZ), round by `RING_LABEL_ANGLES_DEG`.
 */
export function ringLabelSpotPoints(
  cameraX: number,
  cameraZ: number,
  radius: number,
): { readonly x: number; readonly y: number; readonly z: number }[] {
  if (Math.hypot(cameraX, cameraZ) <= 1e-9 || !(radius > 0)) return [];
  const farAngle = Math.atan2(-cameraZ, -cameraX);
  return RING_LABEL_ANGLES_DEG.map((deg) => {
    const a = farAngle + (deg * Math.PI) / 180;
    return { x: Math.cos(a) * radius, y: 0, z: Math.sin(a) * radius };
  });
}
