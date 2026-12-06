import type { Neo } from "@/lib/neo/types";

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
export const MAX_DIRECTION_Y = 0.65;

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

export interface NeoSceneValue {
  readonly id: string;
  readonly size: number;
  readonly speed: number;
  readonly distance: number;
  readonly isPotentiallyHazardous: boolean;
  readonly invented: NeoInventedValues;
}

function sanitizeNonNegative(value: number): number {
  if (Number.isNaN(value) || value <= 0) {
    return 0;
  }
  return value;
}

function diameterMidpointMeters(neo: Neo): number {
  const min = sanitizeNonNegative(neo.estimatedDiameterMeters.min);
  const max = sanitizeNonNegative(neo.estimatedDiameterMeters.max);
  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    return Number.POSITIVE_INFINITY;
  }
  return min / 2 + max / 2;
}

function mapSize(diameterMeters: number): number {
  const d = sanitizeNonNegative(diameterMeters);
  if (!Number.isFinite(d)) {
    return MAX_NEO_SIZE;
  }
  const u = Math.log1p(d);
  const t = u / (u + SIZE_HALF_POINT);
  return MIN_NEO_SIZE + (MAX_NEO_SIZE - MIN_NEO_SIZE) * t;
}

function mapSpeed(speedKmPerSec: number): number {
  const s = sanitizeNonNegative(speedKmPerSec);
  if (!Number.isFinite(s)) {
    return MAX_NEO_SPEED;
  }
  const u = Math.log1p(s);
  const t = u / (u + SPEED_HALF_POINT);
  return MIN_NEO_SPEED + (MAX_NEO_SPEED - MIN_NEO_SPEED) * t;
}

function mapDistance(missDistanceLunar: number): number {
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

function deriveInventedValues(id: string): NeoInventedValues {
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

function compareNeosByMissDistanceThenId(a: Neo, b: Neo): number {
  const distA = sanitizeNonNegative(a.missDistanceLunar);
  const distB = sanitizeNonNegative(b.missDistanceLunar);
  if (distA !== distB) {
    return distA < distB ? -1 : 1;
  }
  if (a.id < b.id) return -1;
  if (a.id > b.id) return 1;
  return 0;
}

export function mapNeosToSceneValues(neos: readonly Neo[]): NeoSceneValue[] {
  if (neos.length === 0) {
    return [];
  }

  const ordered = [...neos].sort(compareNeosByMissDistanceThenId);

  return ordered.map((neo) => ({
    id: neo.id,
    size: mapSize(diameterMidpointMeters(neo)),
    speed: mapSpeed(neo.relativeSpeedKmPerSec),
    distance: mapDistance(neo.missDistanceLunar),
    isPotentiallyHazardous: neo.isPotentiallyHazardous,
    invented: deriveInventedValues(neo.id),
  }));
}
