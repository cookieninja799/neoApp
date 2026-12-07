/**
 * Pure radial intensity profile and shaders for the light ruler's expanding
 * wavefront (ticket 17, prototype B's look in true proportion).
 *
 * Widths are expressed as a share of the pulse's radius so the wavefront reads
 * at every distance from 1 lunar distance to the Today stop. Calm blue-white,
 * additive, constant brightness (never flashes, no time modulation).
 *
 * Includes three.js logarithmic depth buffer chunks because the Scene canvas
 * uses `logarithmicDepthBuffer: true`.
 */

/** Leading-edge Gaussian sigma as a share of the pulse's radius. */
export const PULSE_LEADING_SIGMA = 0.025;
/** Inward trailing glow width as a share of the pulse's radius. */
export const PULSE_TRAIL_WIDTH = 0.28;
/** Peak contribution of the bright leading edge. */
export const PULSE_LEADING_PEAK = 0.62;
/** Peak contribution of the soft inward trail. */
export const PULSE_TRAIL_PEAK = 0.23;
/** Maximum opacity at any point on the wavefront (calm, never a flash). */
export const PULSE_ALPHA_CAP = 0.85;

/**
 * Pure intensity at `normalizedRadius` (r / pulseRadius).
 * Brightest at 1.0, soft trail inward to `1 - PULSE_TRAIL_WIDTH`, strictly 0
 * outside `1.0` and inside the trail's inner edge, never above `PULSE_ALPHA_CAP`.
 */
export function pulseIntensity(normalizedRadius: number): number {
  if (!Number.isFinite(normalizedRadius)) return 0;
  if (normalizedRadius > 1 || normalizedRadius <= 1 - PULSE_TRAIL_WIDTH) {
    return 0;
  }
  const distBehind = 1 - normalizedRadius;
  const leading =
    Math.exp(-((distBehind / PULSE_LEADING_SIGMA) ** 2)) * PULSE_LEADING_PEAK;
  const u = 1 - distBehind / PULSE_TRAIL_WIDTH;
  const smooth = u * u * (3 - 2 * u);
  const trail = smooth * PULSE_TRAIL_PEAK;
  return Math.min(leading + trail, PULSE_ALPHA_CAP);
}

export const PULSE_VERTEX = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>

  varying vec2 vPlanePos;

  void main() {
    vPlanePos = position.xz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    #include <logdepthbuf_vertex>
  }
`;

export const PULSE_FRAGMENT = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>

  varying vec2 vPlanePos;

  void main() {
    #include <logdepthbuf_fragment>

    float r = length(vPlanePos);
    if (r > 1.0 || r <= ${1 - PULSE_TRAIL_WIDTH}) discard;

    float distBehind = 1.0 - r;
    float leading = exp(-pow(distBehind / ${PULSE_LEADING_SIGMA}, 2.0)) * ${PULSE_LEADING_PEAK};
    float trail = smoothstep(${PULSE_TRAIL_WIDTH}, 0.0, distBehind) * ${PULSE_TRAIL_PEAK};
    float alpha = min(leading + trail, ${PULSE_ALPHA_CAP});

    float edgeMix = clamp(leading / ${PULSE_LEADING_PEAK}, 0.0, 1.0);
    vec3 col = mix(vec3(0.38, 0.76, 1.0), vec3(0.90, 0.97, 1.0), edgeMix);
    gl_FragColor = vec4(col, alpha);
  }
`;
