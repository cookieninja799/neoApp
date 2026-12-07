/**
 * Pure helpers for the bloom path's background.
 *
 * With the effects layer on, the whole frame (background included) goes through
 * the output pass's tone mapping. Without it, the background clear color is
 * never tone-mapped. To keep the sky the same color on both paths, the bloom
 * path draws a background that the curve maps back to the wanted color.
 *
 * Pure. No `three`, no DOM. The curve is three's ACES filmic (exposure 1), the
 * tone mapping the Scene's canvas uses.
 */

type Vec3 = [number, number, number];

// three's ACESFilmicToneMapping: input matrix, fit, output matrix (column-major
// in GLSL, written here as rows of the same matrices).
const INPUT_ROWS: readonly Vec3[] = [
  [0.59719, 0.35458, 0.04823],
  [0.076, 0.90834, 0.01566],
  [0.0284, 0.13383, 0.83777],
];
const OUTPUT_ROWS: readonly Vec3[] = [
  [1.60475, -0.53108, -0.07367],
  [-0.10208, 1.10813, -0.00605],
  [-0.00327, -0.07276, 1.07602],
];
const EXPOSURE_SCALE = 1 / 0.6;

function mul(rows: readonly Vec3[], v: Vec3): Vec3 {
  return [
    rows[0][0] * v[0] + rows[0][1] * v[1] + rows[0][2] * v[2],
    rows[1][0] * v[0] + rows[1][1] * v[1] + rows[1][2] * v[2],
    rows[2][0] * v[0] + rows[2][1] * v[1] + rows[2][2] * v[2],
  ];
}

function fit(v: number): number {
  const a = v * (v + 0.0245786) - 0.000090537;
  const b = v * (0.983729 * v + 0.432951) + 0.238081;
  return a / b;
}

/** Linear color in, tone-mapped linear color out (three's ACES filmic, exposure 1). */
export function acesFilmic(color: Vec3): Vec3 {
  const scaled: Vec3 = [
    color[0] * EXPOSURE_SCALE,
    color[1] * EXPOSURE_SCALE,
    color[2] * EXPOSURE_SCALE,
  ];
  const mixed = mul(INPUT_ROWS, scaled);
  const mapped: Vec3 = [fit(mixed[0]), fit(mixed[1]), fit(mixed[2])];
  const out = mul(OUTPUT_ROWS, mapped);
  return [
    Math.min(1, Math.max(0, out[0])),
    Math.min(1, Math.max(0, out[1])),
    Math.min(1, Math.max(0, out[2])),
  ];
}

function solve3(m: readonly Vec3[], b: Vec3): Vec3 | null {
  const det =
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  if (Math.abs(det) < 1e-18) return null;
  const col = (i: number, v: Vec3): Vec3[] =>
    m.map((row, r) => row.map((x, c) => (c === i ? v[r] : x)) as Vec3);
  const d = (x: readonly Vec3[]) =>
    x[0][0] * (x[1][1] * x[2][2] - x[1][2] * x[2][1]) -
    x[0][1] * (x[1][0] * x[2][2] - x[1][2] * x[2][0]) +
    x[0][2] * (x[1][0] * x[2][1] - x[1][1] * x[2][0]);
  return [d(col(0, b)) / det, d(col(1, b)) / det, d(col(2, b)) / det];
}

/**
 * The linear color that `acesFilmic` maps to `wanted`. Newton's method with a
 * finite-difference Jacobian, starting at the wanted color. Never negative.
 */
export function compensateForAces(wanted: Vec3): Vec3 {
  const raw = (c: Vec3): Vec3 => {
    // acesFilmic without the final clamp, so the solver sees a smooth curve.
    const mixed = mul(INPUT_ROWS, [
      c[0] * EXPOSURE_SCALE,
      c[1] * EXPOSURE_SCALE,
      c[2] * EXPOSURE_SCALE,
    ]);
    return mul(OUTPUT_ROWS, [fit(mixed[0]), fit(mixed[1]), fit(mixed[2])]);
  };

  let x: Vec3 = [wanted[0], wanted[1], wanted[2]];
  const h = 1e-6;
  for (let iter = 0; iter < 40; iter++) {
    const f = raw(x);
    const residual: Vec3 = [wanted[0] - f[0], wanted[1] - f[1], wanted[2] - f[2]];
    if (Math.hypot(...residual) < 1e-9) break;
    const jac: Vec3[] = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let j = 0; j < 3; j++) {
      const xp: Vec3 = [x[0], x[1], x[2]];
      xp[j] += h;
      const fp = raw(xp);
      for (let i = 0; i < 3; i++) jac[i][j] = (fp[i] - f[i]) / h;
    }
    const step = solve3(jac, residual);
    if (!step) break;
    x = [x[0] + step[0], x[1] + step[1], x[2] + step[2]];
  }
  return [Math.max(0, x[0]), Math.max(0, x[1]), Math.max(0, x[2])];
}
