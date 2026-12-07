/**
 * Trail helpers: pure. No `three`, no DOM, no React.
 *
 * A trail is drawn, not data. Its length is a screen length in CSS pixels that
 * rises with the NEO's NASA relative speed between a floor and a cap; it is not
 * the distance the NEO travels. Its direction is invented, from the NEO id's
 * hash, and always sideways to the line from Earth, so a trail never points
 * toward or away from Earth and cannot read as a prediction.
 */
import { createSeededPrng, type SceneDirection } from "@/lib/scene/space";

// Drawn, not data: shortest and longest a trail is drawn, in CSS pixels
// (ticket 09 defaults, tuned by eye).
export const TRAIL_FLOOR_PX = 24;
export const TRAIL_CAP_PX = 64;

// Drawn, not data: screen-space width of a trail, in CSS pixels.
export const TRAIL_WIDTH_PX = 1.5;

// Drawn, not data: peak opacity of a trail; it is a soft line, never bright.
export const TRAIL_OPACITY = 0.55;

// ln(1 + 14) is about 2.7: 14 km/s sits halfway between floor and cap (the
// same half point the compressed view uses for speed).
const SPEED_HALF_POINT = 2.7;

/** A trail's drawn length in CSS pixels: rises with relative speed (km/s), from the floor to the cap. */
export function trailLengthPx(relativeSpeedKmPerSec: number): number {
  if (Number.isNaN(relativeSpeedKmPerSec) || relativeSpeedKmPerSec <= 0) {
    return TRAIL_FLOOR_PX;
  }
  if (!Number.isFinite(relativeSpeedKmPerSec)) {
    return TRAIL_CAP_PX;
  }
  const u = Math.log1p(relativeSpeedKmPerSec);
  const share = u / (u + SPEED_HALF_POINT);
  return TRAIL_FLOOR_PX + (TRAIL_CAP_PX - TRAIL_FLOOR_PX) * share;
}

// Distinguishes the trail's random stream from the other invented values.
const TRAIL_SEED_SALT = 0x7a11c0de;

/**
 * The invented direction of motion: a unit vector perpendicular to `radial`
 * (the line from Earth to the NEO), fixed for a seed.
 */
export function trailDirection(
  seed: number,
  radial: SceneDirection,
): SceneDirection {
  const length = Math.hypot(radial.x, radial.y, radial.z);
  const r =
    length > 0 && Number.isFinite(length)
      ? { x: radial.x / length, y: radial.y / length, z: radial.z / length }
      : { x: 0, y: 1, z: 0 };

  const next = createSeededPrng((seed ^ TRAIL_SEED_SALT) >>> 0);
  // Try a few random vectors; remove the part along `r`; keep the first that is not tiny.
  for (let attempt = 0; attempt < 8; attempt++) {
    const x = next() * 2 - 1;
    const y = next() * 2 - 1;
    const z = next() * 2 - 1;
    const along = x * r.x + y * r.y + z * r.z;
    const px = x - along * r.x;
    const py = y - along * r.y;
    const pz = z - along * r.z;
    const plen = Math.hypot(px, py, pz);
    if (plen > 1e-3) {
      return { x: px / plen, y: py / plen, z: pz / plen };
    }
  }
  // Fallback: any unit vector perpendicular to r.
  const px = Math.abs(r.y) < 0.9 ? -r.z : 0;
  const py = Math.abs(r.y) < 0.9 ? 0 : r.z;
  const pz = Math.abs(r.y) < 0.9 ? r.x : -r.y;
  const plen = Math.hypot(px, py, pz) || 1;
  return { x: px / plen, y: py / plen, z: pz / plen };
}
