import type { Neo } from "@/lib/neo/types";
import {
  compareNeosByMissDistanceThenId,
  compressedDistance,
  compressedSize,
  compressedSpeed,
  deriveInventedValues,
  diameterMidpointMeters,
  type NeoInventedValues,
} from "@/lib/scene/space";

// The compressed layout, the invented values and their constants now live in
// `space.ts`. They are re-exported here so every existing import keeps working.
export {
  EARTH_RADIUS,
  MAX_DIRECTION_Y,
  MAX_GLOW,
  MAX_NEO_DISTANCE,
  MAX_NEO_SIZE,
  MAX_NEO_SPEED,
  MIN_GLOW,
  MIN_NEO_DISTANCE,
  MIN_NEO_SIZE,
  MIN_NEO_SPEED,
  MOON_ORBIT_RADIUS,
  createSeededPrng,
} from "@/lib/scene/space";
export type {
  NeoInventedValues,
  SceneDirection,
  SceneEuler,
} from "@/lib/scene/space";

export interface NeoSceneValue {
  readonly id: string;
  readonly size: number;
  readonly speed: number;
  readonly distance: number;
  readonly isPotentiallyHazardous: boolean;
  readonly invented: NeoInventedValues;
}

export function mapNeosToSceneValues(neos: readonly Neo[]): NeoSceneValue[] {
  if (neos.length === 0) {
    return [];
  }

  const ordered = [...neos].sort(compareNeosByMissDistanceThenId);

  return ordered.map((neo) => ({
    id: neo.id,
    size: compressedSize(diameterMidpointMeters(neo)),
    speed: compressedSpeed(neo.relativeSpeedKmPerSec),
    distance: compressedDistance(neo.missDistanceLunar),
    isPotentiallyHazardous: neo.isPotentiallyHazardous,
    invented: deriveInventedValues(neo.id),
  }));
}
