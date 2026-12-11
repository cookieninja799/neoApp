/**
 * The space module: what is true about distances and sizes in the Scene.
 *
 * Pure. No `three`, no DOM, no GPU, no server-only import. Every later piece of
 * the connected system (the true-proportion Scene, the track, the text lines,
 * the compressed view) leans on this one source.
 *
 * Unit: one Earth radius. Earth's radius is 1.
 *
 * Two layouts live here, and a blend between them:
 * - the TRUE layout: distance = Miss distance in lunar distances times
 *   `EARTH_RADII_PER_LUNAR_DISTANCE`, no curve;
 * - the COMPRESSED layout: today's curve (Earth 1, Moon's orbit 6, farthest NEO
 *   at most 18), moved here from `values.ts` with no change in behavior. It is
 *   always labeled "compressed" wherever it is shown.
 *
 * Distances come from NASA's Miss distance in lunar distances (the Neo's
 * `missDistanceLunar`); kilometers are derived from it, never the other way.
 */
import type { Neo } from "@/lib/neo/types";

// ---------------------------------------------------------------------------
// Physical constants. Each carries its source.
// ---------------------------------------------------------------------------

/**
 * Earth's mean radius, 6,371 km. Source: NASA Earth Fact Sheet
 * (nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html), volumetric mean
 * radius 6,371.0 km.
 */
export const EARTH_RADIUS_KM = 6371;

/**
 * One lunar distance, the Moon's mean distance from Earth, 384,400 km. Source:
 * NASA Moon Fact Sheet (nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html),
 * "Semimajor axis (10^6 km) 0.3844". It is also NASA's own definition of the
 * unit in the NeoWs "lunar" field.
 */
export const LUNAR_DISTANCE_KM = 384_400;

/**
 * The Moon's mean radius, 1,737.4 km. Source: NASA Moon Fact Sheet, "Volumetric
 * mean radius 1737.4 km".
 */
export const MOON_RADIUS_KM = 1737.4;

/**
 * The speed of light in vacuum, 299,792.458 km/s. Source: exact by the SI
 * definition of the meter (BIPM, SI Brochure, 9th ed., Table 1).
 */
export const SPEED_OF_LIGHT_KM_PER_SEC = 299_792.458;

/**
 * The full Moon's apparent diameter at its mean distance, 0.518 degrees. Source:
 * worked from the two NASA Moon Fact Sheet values above, 2 * atan(1737.4 /
 * 384400) = 0.5186 degrees (the test checks this), and equal to the figure the
 * spec and the prototype use.
 */
export const MOON_APPARENT_DIAMETER_DEG = 0.518;

/** Where the Moon's ring sits in the true layout: 60.336 Earth radii. */
export const EARTH_RADII_PER_LUNAR_DISTANCE =
  LUNAR_DISTANCE_KM / EARTH_RADIUS_KM;

/** How long light takes to cross one lunar distance: about 1.2822 s. */
export const LIGHT_SECONDS_PER_LUNAR_DISTANCE =
  LUNAR_DISTANCE_KM / SPEED_OF_LIGHT_KM_PER_SEC;

const EARTH_RADIUS_METERS = EARTH_RADIUS_KM * 1000;

// ---------------------------------------------------------------------------
// Layout parameter
// ---------------------------------------------------------------------------

/** Layout parameter value for the true layout. */
export const TRUE_LAYOUT = 0;
/** Layout parameter value for the compressed layout. */
export const COMPRESSED_LAYOUT = 1;

// ---------------------------------------------------------------------------
// Pixel floor: spec defaults, to be tuned by eye. Change them here only.
// ---------------------------------------------------------------------------

/** Smallest drawn size of a NEO marker, in CSS pixels across (spec default 4). */
export const MARKER_FLOOR_PX = 4;
/** Largest a marker grows to before the true size takes over (spec default 10). */
export const MARKER_CAP_PX = 10;

// ---------------------------------------------------------------------------
// Compressed layout (moved from values.ts, behavior unchanged)
// ---------------------------------------------------------------------------

export const EARTH_RADIUS = 1;
export const MIN_NEO_DISTANCE = 1.6;
export const MOON_ORBIT_RADIUS = 6;
export const MAX_NEO_DISTANCE = 18;

export const MIN_NEO_SIZE = 0.08;
export const MAX_NEO_SIZE = 0.42;

export const MIN_NEO_SPEED = 0.08;
export const MAX_NEO_SPEED = 0.65;

const OUTER_DISTANCE_HALF_POINT = 3; // ln(20) ≈ 3.0 -> 20 LD sits halfway between Moon's orbit and outer bound
const SIZE_HALF_POINT = 4.6; // ln(1 + 100) ≈ 4.6 -> 100 m sits at midpoint of size range
const SPEED_HALF_POINT = 2.7; // ln(1 + 14) ≈ 2.7 -> 14 km/s sits at midpoint of speed range

export const MIN_GLOW = 0.25;
export const MAX_GLOW = 0.85;
// Ticket 15: a flat spread (was 0.65, the prototype squashed y by 0.28), so the Today view from about 55
// degrees up reads as NEOs around Earth. Directions are invented, so no number a visitor reads changes.
export const MAX_DIRECTION_Y = 0.25;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface SceneDirection {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface SceneEuler {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface NeoInventedValues {
  readonly shapeSeed: number;
  readonly glow: number;
  readonly direction: SceneDirection;
  readonly orbitPlaneRoll: number;
  readonly spinAxis: SceneDirection;
  readonly haloTilt: SceneEuler;
  readonly shapeScale: SceneDirection;
}

/** What the space module knows about one NEO. Ordered by Miss distance then id. */
export interface NeoSpaceValue {
  readonly id: string;
  /** The NEO's name, as NASA gives it. */
  readonly name: string;
  /** Position distance from Earth's center in Earth radii, in the chosen layout. */
  readonly distance: number;
  /** Position distance in Earth radii in the true layout, whatever the layout. */
  readonly trueDistance: number;
  /** True radius in Earth radii. */
  readonly radius: number;
  /** True angular diameter of Earth as seen from this NEO, in radians. */
  readonly earthAngularDiameterRad: number;
  /** Light travel time from Earth to this NEO, in seconds. */
  readonly lightTravelSeconds: number;
  /** Compressed-view decoration: drawn size. Not a true value. */
  readonly size: number;
  /** Compressed-view decoration: drawn spin rate. Not a true value. */
  readonly speed: number;
  readonly isPotentiallyHazardous: boolean;
  readonly invented: NeoInventedValues;
}

// ---------------------------------------------------------------------------
// Guards
// ---------------------------------------------------------------------------

/** A distance far past anything real (1e12 lunar distances), kept so results stay finite. */
const MAX_LUNAR_DISTANCE = 1e12;
const MAX_KM = MAX_LUNAR_DISTANCE * LUNAR_DISTANCE_KM;
const MAX_EARTH_RADII = MAX_LUNAR_DISTANCE * EARTH_RADII_PER_LUNAR_DISTANCE;
const MAX_METERS = 1e15;

export function sanitizeNonNegative(value: number): number {
  if (Number.isNaN(value) || value <= 0) {
    return 0;
  }
  return value;
}

/** NaN and negatives become 0; anything above `ceiling` (including Infinity) becomes `ceiling`. */
function clampNonNegative(value: number, ceiling: number): number {
  return Math.min(sanitizeNonNegative(value), ceiling);
}

// ---------------------------------------------------------------------------
// True layout and helpers
// ---------------------------------------------------------------------------

/** Position distance in Earth radii of a NEO at `missDistanceLunar`, in true proportion. */
export function trueDistance(missDistanceLunar: number): number {
  return (
    clampNonNegative(missDistanceLunar, MAX_LUNAR_DISTANCE) *
    EARTH_RADII_PER_LUNAR_DISTANCE
  );
}

/** Midpoint of a NEO's estimated diameter range in meters; Infinity when either end is not finite. */
export function diameterMidpointMeters(neo: Neo): number {
  const min = sanitizeNonNegative(neo.estimatedDiameterMeters.min);
  const max = sanitizeNonNegative(neo.estimatedDiameterMeters.max);
  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    return Number.POSITIVE_INFINITY;
  }
  return min / 2 + max / 2;
}

/** A NEO's true radius in Earth radii: half the midpoint of its diameter range, over 6,371,000 m. */
export function trueRadius(neo: Neo): number {
  const midpoint = clampNonNegative(diameterMidpointMeters(neo), MAX_METERS);
  return midpoint / 2 / EARTH_RADIUS_METERS;
}

/**
 * Apparent angular diameter, in radians, of a sphere of `radius` seen from
 * `distance` (same unit, center to eye): `2 * atan(radius / distance)`.
 * At distance 0 a sphere with any size fills the half-sky (pi); no size gives 0.
 */
export function apparentAngularDiameter(
  radius: number,
  distance: number,
): number {
  const r = clampNonNegative(radius, MAX_EARTH_RADII);
  const d = clampNonNegative(distance, MAX_EARTH_RADII);
  if (r === 0) {
    return 0;
  }
  if (d === 0) {
    return Math.PI;
  }
  return 2 * Math.atan(r / d);
}

export function radiansToDegrees(radians: number): number {
  return (radians * 180) / Math.PI;
}

/** An apparent angle (radians) as a ratio to the full Moon's apparent diameter (0.518 degrees). */
export function apparentRatioToFullMoon(angularDiameterRad: number): number {
  const fullMoonRad = (MOON_APPARENT_DIAMETER_DEG * Math.PI) / 180;
  return clampNonNegative(angularDiameterRad, Math.PI) / fullMoonRad;
}

/** Seconds light takes to cross `kilometers`. */
export function lightTravelSeconds(kilometers: number): number {
  return clampNonNegative(kilometers, MAX_KM) / SPEED_OF_LIGHT_KM_PER_SEC;
}

// ---------------------------------------------------------------------------
// Pixel floor
// ---------------------------------------------------------------------------

export interface MarkerSizeInput {
  /** The NEO's true radius, in Earth radii. */
  readonly trueRadius: number;
  /** Camera distance to the NEO, in Earth radii. */
  readonly cameraDistance: number;
  /** Vertical field of view, in radians. */
  readonly fovRad: number;
  /** Viewport height, in CSS pixels. */
  readonly viewportHeightPx: number;
  readonly floorPx?: number;
  readonly capPx?: number;
}

/**
 * The drawn size of a NEO, in CSS pixels across.
 *
 * It is the larger of two things:
 * - the marker: `floorPx` plus a share of the way to `capPx` that rises with
 *   the NEO's diameter (same curve as the compressed view's sizes), so a bigger
 *   NEO never gets a smaller marker and relative sizes still read;
 * - the true projected size of the NEO on screen.
 *
 * Both are continuous and neither falls as the NEO grows or the camera nears,
 * so the larger of them is too: when the true size passes the marker the true
 * size takes over with no jump. Below that point the result is in
 * [`floorPx`, `capPx`], and it is the marker that gets the `drawn` tag.
 * Once the true size is above `capPx` the result is the true size (so the cap
 * bounds the marker, not a NEO the camera is next to).
 */
export function markerSizePx(input: MarkerSizeInput): number {
  const floorPx = clampNonNegative(input.floorPx ?? MARKER_FLOOR_PX, 1e6);
  const capPx = Math.max(
    floorPx,
    clampNonNegative(input.capPx ?? MARKER_CAP_PX, 1e6),
  );

  const radius = clampNonNegative(input.trueRadius, MAX_EARTH_RADII);
  const diameterMeters = 2 * radius * EARTH_RADIUS_METERS;
  const u = Math.log1p(diameterMeters);
  const share = u / (u + SIZE_HALF_POINT);
  const marker = floorPx + (capPx - floorPx) * share;

  const distance = Math.max(
    clampNonNegative(input.cameraDistance, MAX_EARTH_RADII),
    1e-12,
  );
  const fov = Math.min(
    Math.max(
      Number.isNaN(input.fovRad) ? 0 : input.fovRad,
      1e-6,
    ),
    Math.PI - 1e-6,
  );
  const heightPx = clampNonNegative(input.viewportHeightPx, 1e7);
  // Diameter on screen: 2r over the visible height 2 d tan(fov / 2), times the pixel height.
  const projected = (radius * heightPx) / (distance * Math.tan(fov / 2));

  return Math.max(marker, projected);
}

// ---------------------------------------------------------------------------
// Compressed layout (today's curve)
// ---------------------------------------------------------------------------

/** Drawn size in the compressed view, from a diameter in meters. */
export function compressedSize(diameterMeters: number): number {
  const d = sanitizeNonNegative(diameterMeters);
  if (!Number.isFinite(d)) {
    return MAX_NEO_SIZE;
  }
  const u = Math.log1p(d);
  const t = u / (u + SIZE_HALF_POINT);
  return MIN_NEO_SIZE + (MAX_NEO_SIZE - MIN_NEO_SIZE) * t;
}

/** Drawn spin rate in the compressed view, from a relative speed in km/s. */
export function compressedSpeed(speedKmPerSec: number): number {
  const s = sanitizeNonNegative(speedKmPerSec);
  if (!Number.isFinite(s)) {
    return MAX_NEO_SPEED;
  }
  const u = Math.log1p(s);
  const t = u / (u + SPEED_HALF_POINT);
  return MIN_NEO_SPEED + (MAX_NEO_SPEED - MIN_NEO_SPEED) * t;
}

/** Position distance in the compressed view (Earth 1, Moon's orbit 6, at most 18). */
export function compressedDistance(missDistanceLunar: number): number {
  const d = sanitizeNonNegative(missDistanceLunar);
  if (!Number.isFinite(d)) {
    return MAX_NEO_DISTANCE;
  }
  if (d === 1) {
    return MOON_ORBIT_RADIUS;
  }
  if (d < 1) {
    return MIN_NEO_DISTANCE + (MOON_ORBIT_RADIUS - MIN_NEO_DISTANCE) * d;
  }
  const u = Math.log(d);
  const t = u / (u + OUTER_DISTANCE_HALF_POINT);
  return MOON_ORBIT_RADIUS + (MAX_NEO_DISTANCE - MOON_ORBIT_RADIUS) * t;
}

// ---------------------------------------------------------------------------
// Blend
// ---------------------------------------------------------------------------

/**
 * Position distance for a layout parameter from 0 (true) to 1 (compressed).
 * Exactly the true layout at 0 and exactly the compressed layout at 1; between,
 * a straight mix of the two, which moves one way only and keeps NEOs in order of
 * Miss distance. The parameter is clamped to [0, 1]; NaN counts as 0.
 */
export function blendedDistance(
  missDistanceLunar: number,
  layout: number,
): number {
  const t = Number.isNaN(layout) ? 0 : Math.min(Math.max(layout, 0), 1);
  const real = trueDistance(missDistanceLunar);
  if (t === 0) {
    return real;
  }
  const compressed = compressedDistance(missDistanceLunar);
  if (t === 1) {
    return compressed;
  }
  return real + (compressed - real) * t;
}

// ---------------------------------------------------------------------------
// Invented values (moved from values.ts, behavior unchanged)
// ---------------------------------------------------------------------------

function hashId(id: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function createSeededPrng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normalizeDirection(x: number, y: number, z: number): SceneDirection {
  const length = Math.hypot(x, y, z);
  if (length === 0 || !Number.isFinite(length)) {
    return { x: 0, y: 1, z: 0 };
  }
  return { x: x / length, y: y / length, z: z / length };
}

/** Shape, spin, glow and approach direction, all from a stable hash of the NEO id. */
export function deriveInventedValues(id: string): NeoInventedValues {
  const shapeSeed = hashId(id);
  const next = createSeededPrng(shapeSeed);

  const glow = MIN_GLOW + next() * (MAX_GLOW - MIN_GLOW);
  const theta = next() * Math.PI * 2;
  const y = (next() * 2 - 1) * MAX_DIRECTION_Y;
  const radial = Math.sqrt(1 - y * y);

  const orbitPlaneRoll = (next() - 0.5) * Math.PI * 0.7;
  const spinAxis = normalizeDirection(
    next() * 2 - 1,
    next() * 2 - 1,
    next() * 2 - 1,
  );
  const haloTilt: SceneEuler = {
    x: 0.45 + next() * 0.65,
    y: next() * Math.PI,
    z: 0.2 + next() * 0.4,
  };
  const shapeScale: SceneDirection = {
    x: 0.88 + next() * 0.28,
    y: 0.85 + next() * 0.3,
    z: 0.88 + next() * 0.28,
  };

  return {
    shapeSeed,
    glow,
    direction: {
      x: radial * Math.cos(theta),
      y,
      z: radial * Math.sin(theta),
    },
    orbitPlaneRoll,
    spinAxis,
    haloTilt,
    shapeScale,
  };
}

// ---------------------------------------------------------------------------
// The whole day
// ---------------------------------------------------------------------------

/** Order by Miss distance, then id (the order every list and layout uses). */
export function compareNeosByMissDistanceThenId(a: Neo, b: Neo): number {
  const distA = sanitizeNonNegative(a.missDistanceLunar);
  const distB = sanitizeNonNegative(b.missDistanceLunar);
  if (distA !== distB) {
    return distA < distB ? -1 : 1;
  }
  if (a.id < b.id) return -1;
  if (a.id > b.id) return 1;
  return 0;
}

/**
 * Everything the Scene and its text lines need to know about each NEO, ordered
 * by Miss distance then id. `layout` runs from `TRUE_LAYOUT` (0, the default) to
 * `COMPRESSED_LAYOUT` (1) and changes only `distance`; every other number is
 * true whatever the layout.
 */
export function mapNeosToSpace(
  neos: readonly Neo[],
  layout: number = TRUE_LAYOUT,
): NeoSpaceValue[] {
  if (neos.length === 0) {
    return [];
  }

  return [...neos].sort(compareNeosByMissDistanceThenId).map((neo) => {
    const real = trueDistance(neo.missDistanceLunar);
    return {
      id: neo.id,
      name: neo.name,
      distance: blendedDistance(neo.missDistanceLunar, layout),
      trueDistance: real,
      radius: trueRadius(neo),
      earthAngularDiameterRad: apparentAngularDiameter(EARTH_RADIUS, real),
      lightTravelSeconds: lightTravelSeconds(
        clampNonNegative(neo.missDistanceLunar, MAX_LUNAR_DISTANCE) *
          LUNAR_DISTANCE_KM,
      ),
      size: compressedSize(diameterMidpointMeters(neo)),
      speed: compressedSpeed(neo.relativeSpeedKmPerSec),
      isPotentiallyHazardous: neo.isPotentiallyHazardous,
      invented: deriveInventedValues(neo.id),
    };
  });
}
