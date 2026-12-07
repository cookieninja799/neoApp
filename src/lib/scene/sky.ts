/**
 * The sky's pure parts: the star field generator and the sky tint.
 *
 * Pure. No `three`, no DOM, no React. Art dresses the data and never changes a
 * value (vision principle 2): nothing here reads a NEO.
 */

import { createSeededPrng } from "./space";

/** Stars on a desktop. */
export const STAR_COUNT_DESKTOP = 2600;

/** Stars on the phone tier: a lighter field. */
export const STAR_COUNT_PHONE = 900;

export function starCountFor(phone: boolean): number {
  return phone ? STAR_COUNT_PHONE : STAR_COUNT_DESKTOP;
}

/** Share of stars drawn into the faint band. */
const BAND_SHARE = 0.32;

/** Tilt of the band against the sky's equator, in radians. */
const BAND_TILT_RAD = 0.66;

/** Half thickness of the band, as a share of the shell (sine of its latitude). */
const BAND_HALF_THICKNESS = 0.2;

/** Brightness classes: share of stars, brightness (0 to 1), point size in CSS px. */
const BRIGHTNESS_CLASSES = [
  { upTo: 0.72, brightness: [0.28, 0.5], size: 1.3 },
  { upTo: 0.92, brightness: [0.5, 0.75], size: 1.7 },
  { upTo: 1, brightness: [0.8, 1], size: 2.4 },
] as const;

/** Color classes (calm, no red): blue-white, white, warm white, pale gold, slate. */
const STAR_COLOR_CLASSES: readonly (readonly [number, number, number])[] = [
  [0.72, 0.83, 1],
  [0.9, 0.93, 1],
  [1, 0.96, 0.89],
  [1, 0.86, 0.71],
  [0.62, 0.72, 0.91],
];

/** Dimmest and brightest the band's stars get, so the band reads as a haze. */
const BAND_BRIGHTNESS_SCALE = 0.7;

export interface StarField {
  readonly count: number;
  /** How many of the stars (the first `bandCount`) were drawn into the band. */
  readonly bandCount: number;
  /** xyz per star, on a shell of the given radius. */
  readonly positions: Float32Array;
  /** rgb per star, 0 to 1, already scaled by brightness. */
  readonly colors: Float32Array;
  /** Point size per star in CSS pixels. */
  readonly sizes: Float32Array;
}

export function generateStarField(
  seed: number,
  count: number,
  radius = 100
): StarField {
  const next = createSeededPrng(seed);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const bandCount = Math.floor(count * BAND_SHARE);
  const cosT = Math.cos(BAND_TILT_RAD);
  const sinT = Math.sin(BAND_TILT_RAD);

  for (let i = 0; i < count; i++) {
    const inBand = i < bandCount;
    // Band stars cluster toward the middle of a slab (sum of three uniforms).
    const u = inBand
      ? ((next() + next() + next()) / 1.5 - 1) * BAND_HALF_THICKNESS
      : next() * 2 - 1;
    const theta = next() * Math.PI * 2;
    const r = radius * (0.99 + next() * 0.02);
    const radial = Math.sqrt(Math.max(0, 1 - u * u));

    let x = r * radial * Math.cos(theta);
    let y = r * u;
    let z = r * radial * Math.sin(theta);

    if (inBand) {
      const ny = y * cosT - z * sinT;
      const nz = y * sinT + z * cosT;
      y = ny;
      z = nz;
    }

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    const pick = next();
    const cls =
      BRIGHTNESS_CLASSES.find((c) => pick < c.upTo) ??
      BRIGHTNESS_CLASSES[BRIGHTNESS_CLASSES.length - 1];
    const [lo, hi] = cls.brightness;
    let brightness = lo + next() * (hi - lo);
    if (inBand) brightness *= BAND_BRIGHTNESS_SCALE;

    const color = STAR_COLOR_CLASSES[Math.floor(next() * STAR_COLOR_CLASSES.length)];
    colors[i * 3] = color[0] * brightness;
    colors[i * 3 + 1] = color[1] * brightness;
    colors[i * 3 + 2] = color[2] * brightness;
    sizes[i] = cls.size;
  }

  return { count, bandCount, positions, colors, sizes };
}

// ---------------------------------------------------------------------------
// The sky tint hook (scene-rebuild 17 wires the daily sky signature into it)
// ---------------------------------------------------------------------------

export interface SkyTint {
  /** The sky's background color. */
  readonly sky: string;
  /** The atmosphere's rim color on Earth. */
  readonly rim: string;
}

/** Today's colors. */
export const DEFAULT_SKY_TINT: SkyTint = {
  sky: "#050814",
  rim: "#6aa6e8",
};

/** A tint may carry only the colors it changes. */
export type SkyTintInput = Partial<SkyTint> | null | undefined;

export function resolveSkyTint(tint: SkyTintInput): SkyTint {
  return {
    sky: tint?.sky ?? DEFAULT_SKY_TINT.sky,
    rim: tint?.rim ?? DEFAULT_SKY_TINT.rim,
  };
}
