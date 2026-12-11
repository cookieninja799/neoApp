/**
 * How strongly the Scene's distance rings are drawn for a camera distance: the Moon's orbit ring
 * (ticket 15) and the ruler's rings at 10 and 100 lunar distances (ticket 27). Pure. No `three`.
 *
 * At the opening the camera is a few Earth radii out and nearly level with the ring, which then
 * reads as a line drawn across Earth; so the ring is hidden close in and fades in as the camera
 * pulls back, as in the prototype. Far out it stays at full strength: there it is a small ellipse
 * and the one scale a visitor has for today's distances, so it is not dimmed.
 */

/** The ring's opacity once it is fully in. */
export const MOON_RING_OPACITY = 0.55;

/** A ruler ring's opacity once it is fully in. */
export const RULER_RING_OPACITY = 0.28;

/** Within this camera distance from Earth (Earth radii, true layout) the ring is not drawn. */
export const MOON_RING_FADE_START_EARTH_RADII = 12;

/** From this camera distance from Earth (Earth radii, true layout) the ring is at full opacity. */
export const MOON_RING_FADE_FULL_EARTH_RADII = 36;

/**
 * The ring's opacity for a camera `cameraDistance` from Earth's center: 0 within 12 Earth radii,
 * `MOON_RING_OPACITY` from 36, a smoothstep between. `ringScale` is how large the ring is drawn
 * against its true size (1 in the true layout, smaller in the compressed one): the distances are
 * measured against the ring as drawn, so the compressed overview, whose camera stands closer to a
 * smaller ring, shows it as the true one does. A number that is not usable shows the ring.
 */
export function moonRingOpacity(cameraDistance: number, ringScale = 1): number {
  if (!Number.isFinite(cameraDistance) || !Number.isFinite(ringScale) || !(ringScale > 0)) {
    return MOON_RING_OPACITY;
  }
  const d = cameraDistance / ringScale;
  if (d <= MOON_RING_FADE_START_EARTH_RADII) return 0;
  if (d >= MOON_RING_FADE_FULL_EARTH_RADII) return MOON_RING_OPACITY;
  const t =
    (d - MOON_RING_FADE_START_EARTH_RADII) /
    (MOON_RING_FADE_FULL_EARTH_RADII - MOON_RING_FADE_START_EARTH_RADII);
  return MOON_RING_OPACITY * t * t * (3 - 2 * t);
}

/**
 * A ruler ring's opacity: the Moon ring's fade at the same camera distance and drawn scale, up to
 * `RULER_RING_OPACITY`, so the three rings come in together. Seen from close in, the far larger
 * rings are edge-on and draw one straight line behind Earth.
 */
export function rulerRingOpacity(cameraDistance: number, moonRingScale = 1): number {
  return RULER_RING_OPACITY * (moonRingOpacity(cameraDistance, moonRingScale) / MOON_RING_OPACITY);
}
