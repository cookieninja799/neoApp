/**
 * The light pulse's look (guided-tour 04): prototype B's glowing wavefront, as a pure profile
 * and the fragment shader that draws it. Pure: no DOM, no `three`.
 *
 * A bright leading edge at the front's radius with a soft glow trailing inward, calm blue-white,
 * drawn additive in the orbital plane. Every width is a share of the radius (the choice the ticket
 * leaves open), so the profile has the same shape at every distance and in both layouts: drawn on
 * a disc scaled to the radius, it reads alike as it grows, and its brightness never changes over
 * time. The shader has no time input; nothing flashes.
 */

/** The leading edge's width (its glow's 1/e half-width), as a share of the radius. */
export const PULSE_FRONT_SHARE = 0.03;
/** How far inward the soft trail reaches, as a share of the radius. */
export const PULSE_TRAIL_SHARE = 0.3;
/** Past the front, an edge this wide (a share of the radius) fades to nothing, so it is not jagged. */
export const PULSE_FEATHER_SHARE = 0.006;
/** The leading edge's own peak. */
const PULSE_FRONT_PEAK = 0.55;
/** The trail's peak, at the front. */
const PULSE_TRAIL_PEAK = 0.3;
/** Never brighter than this anywhere: the front's peak plus the trail's. */
export const PULSE_MAX_ALPHA = PULSE_FRONT_PEAK + PULSE_TRAIL_PEAK;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(Math.max((x - edge0) / (edge1 - edge0), 0), 1);
  return t * t * (3 - 2 * t);
}

/** How far behind the front a point at `r` is, as a share of `radius` (negative: outside it). */
function behindShare(r: number, radius: number): number | null {
  if (!(Number.isFinite(radius) && radius > 0) || !Number.isFinite(r)) return null;
  return (radius - r) / radius;
}

function frontTerm(d: number): number {
  return PULSE_FRONT_PEAK * Math.exp(-((d / PULSE_FRONT_SHARE) ** 2));
}

function trailTerm(d: number): number {
  return PULSE_TRAIL_PEAK * (1 - smoothstep(0, PULSE_TRAIL_SHARE, d));
}

/** The pulse's opacity at distance `r` from Earth's center, for a front at `radius`. */
// Written twice: PULSE_FRAGMENT_SHADER below is the same falloff in GLSL. Change both together;
// they share the constants above, and rulerPulse.test.ts checks the shader carries them.
export function pulseAlpha(r: number, radius: number): number {
  const d = behindShare(r, radius);
  if (d === null || r <= 0) return 0;
  if (d < 0) {
    if (d <= -PULSE_FEATHER_SHARE) return 0;
    return PULSE_MAX_ALPHA * (1 + d / PULSE_FEATHER_SHARE);
  }
  if (d >= PULSE_TRAIL_SHARE) return 0;
  return Math.min(frontTerm(d) + trailTerm(d), PULSE_MAX_ALPHA);
}

/** How white (0 sky blue, 1 blue-white) the pulse is at `r`: whitest at the leading edge. */
export function pulseWhiteness(r: number, radius: number): number {
  const d = behindShare(r, radius);
  if (d === null) return 0;
  return frontTerm(Math.max(d, 0)) / PULSE_FRONT_PEAK;
}

const glsl = (value: number): string => value.toFixed(4);

/**
 * The pulse's vertex shader: a disc of radius 1 lying in the orbital plane (its geometry's x and
 * z), scaled to the front's radius.
 */
export const PULSE_VERTEX_SHADER = /* glsl */ `
  varying vec2 vPos;
  void main() {
    vPos = position.xz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** The pulse's fragment shader: `pulseAlpha` and `pulseWhiteness` with the radius at 1. */
// The GPU copy of `pulseAlpha` and `pulseWhiteness` above: change both together.
export const PULSE_FRAGMENT_SHADER = /* glsl */ `
  varying vec2 vPos;
  void main() {
    float d = 1.0 - length(vPos);
    float alpha;
    if (d < 0.0) {
      alpha = ${glsl(PULSE_MAX_ALPHA)} * clamp(1.0 + d / ${glsl(PULSE_FEATHER_SHARE)}, 0.0, 1.0);
    } else {
      float front = ${glsl(PULSE_FRONT_PEAK)} * exp(-pow(d / ${glsl(PULSE_FRONT_SHARE)}, 2.0));
      float trail = ${glsl(PULSE_TRAIL_PEAK)} * (1.0 - smoothstep(0.0, ${glsl(PULSE_TRAIL_SHARE)}, d));
      alpha = min(front + trail, ${glsl(PULSE_MAX_ALPHA)});
    }
    if (alpha <= 0.0) discard;
    float white = exp(-pow(max(d, 0.0) / ${glsl(PULSE_FRONT_SHARE)}, 2.0));
    vec3 col = mix(vec3(0.38, 0.76, 1.0), vec3(0.90, 0.97, 1.0), white);
    gl_FragColor = vec4(col, alpha);
  }
`;
