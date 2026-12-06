/**
 * FIXTURES. Two invented days of NEOs for tests and for runtime checks of the
 * Scene. They are not NASA data and never ship as a day's real content.
 *
 * - FAR_DAY: every NEO beyond 100 lunar distances. Its distances (104.59,
 *   104.96, 107.33, 123.78) mirror the repo's own snapshot
 *   (`src/lib/neo/snapshot-2026-12-06.json`), which is a far day; the other
 *   fields are written by hand.
 * - CLOSE_PASS_DAY: nearest under 0.5 lunar distances, farthest under 10.
 *   Written by hand: the repo's snapshot has no close pass.
 *
 * Kilometers are the lunar distance times 384,400, rounded.
 */
import type { Neo } from "@/lib/neo/types";

const LUNAR_KM = 384_400;

function fixtureNeo(
  id: string,
  name: string,
  lunar: number,
  diameterMin: number,
  diameterMax: number,
  speedKmPerSec: number,
  isPotentiallyHazardous = false,
): Neo {
  return {
    id,
    name,
    nasaJplUrl: `https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=${id}`,
    isPotentiallyHazardous,
    estimatedDiameterMeters: { min: diameterMin, max: diameterMax },
    relativeSpeedKmPerSec: speedKmPerSec,
    missDistanceKm: Math.round(lunar * LUNAR_KM),
    missDistanceLunar: lunar,
    closeApproachDate: "2026-12-06",
    closeApproachEpochMs: 1796588940000,
  };
}

/** Fixture: a far day, every NEO beyond 100 lunar distances. */
export const FAR_DAY: readonly Neo[] = [
  fixtureNeo("fx-far-1", "(fixture far 1)", 104.59, 120, 270, 9.4),
  fixtureNeo("fx-far-2", "(fixture far 2)", 104.96, 18, 40, 14.1, true),
  fixtureNeo("fx-far-3", "(fixture far 3)", 107.33, 310, 690, 6.8),
  fixtureNeo("fx-far-4", "(fixture far 4)", 123.78, 45, 100, 21.3),
];

/** Fixture: a close-pass day, nearest under 0.5 and farthest under 10 lunar distances. */
export const CLOSE_PASS_DAY: readonly Neo[] = [
  fixtureNeo("fx-close-1", "(fixture close 1)", 0.3, 6, 14, 12.2),
  fixtureNeo("fx-close-2", "(fixture close 2)", 1.8, 40, 90, 8.1),
  fixtureNeo("fx-close-3", "(fixture close 3)", 4.4, 150, 340, 17.6, true),
  fixtureNeo("fx-close-4", "(fixture close 4)", 8.2, 22, 50, 5.3),
];
