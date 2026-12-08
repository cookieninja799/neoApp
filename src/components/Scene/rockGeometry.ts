/**
 * The rocky NEO shape. Invented, not data: sculpted from a stable hash of the
 * NEO's id (the same id gives the same rock on every visit and device of the
 * same tier). Only its size is true: the mesh is built at radius 1 and the
 * caller scales it to the NEO's true radius, so every vertex stays within
 * [ROCK_RADIUS_MIN, ROCK_RADIUS_MAX] of that radius.
 */
import * as THREE from "three";
import { createSeededPrng, type SceneDirection } from "@/lib/scene/space";

/** Every vertex sits at least this far from the center, in true radii. */
export const ROCK_RADIUS_MIN = 0.6;
/** Every vertex sits at most this far from the center, in true radii. */
export const ROCK_RADIUS_MAX = 1.3;

/** Crater rim extends this many crater radii from the center. */
export const CRATER_RIM_OUTER_RATIO = 1.25;
/** Raised rim height as a fraction of crater depth (smooth sin^2 lip avoids aliasing spikes). */
const CRATER_RIM_HEIGHT_RATIO = 0.34;
/** Bowl wall exponent (smooth parabola catches light cleanly without ragged pit edges). */
const CRATER_BOWL_EXPONENT = 2.0;

// Indexed SphereGeometry segments per tier. Because RockyNeo builds lazily for the
// one rock in view, 96x72 on phones (44% fewer faces than desktop's 128x96) keeps
// crater rims smooth without spikes while costing 0 ms on mount.
const SPHERE_SEGMENTS = {
  desktop: { width: 128, height: 96 },
  phone: { width: 96, height: 72 },
} as const;

// Multi-octave rocky ridge amplitudes (prototype C's recipe; hazardous slightly craggier).
const BROAD_AMP = { standard: 0.14, hazardous: 0.15 } as const;
const MEDIUM_AMP = 0.038;
const FINE_AMP = 0.015;
const MICRO_AMP = 0.007;

// Crater count and size ranges. Potentially hazardous rocks have fewer, larger, deeper craters.
const CRATER_CONFIG = {
  standard: { count: 22, minRadius: 0.12, radiusSpan: 0.06, minDepth: 0.055, depthSpan: 0.035 },
  hazardous: { count: 16, minRadius: 0.19, radiusSpan: 0.08, minDepth: 0.085, depthSpan: 0.045 },
} as const;

// Height-based vertex color palettes (prototype C): cool stone vs warmer ochre-stone.
const PALETTE = {
  standard: { dark: "#3f434a", mid: "#787c84", light: "#aaafb7" },
  hazardous: { dark: "#52483b", mid: "#948168", light: "#c7b08e" },
} as const;

export interface RockInput {
  readonly shapeSeed: number;
  readonly shapeScale: SceneDirection;
  readonly isPotentiallyHazardous: boolean;
  readonly phone: boolean;
}

export interface CraterSpec {
  readonly dir: SceneDirection;
  readonly radius: number;
  readonly depth: number;
}

export interface CraterSample {
  /** Radial displacement (negative inside the bowl, positive on the rim, 0 beyond 1.25 radii). */
  readonly displacement: number;
  /** 1 at the crater center, 0 at the rim and outside; used to darken crater floors. */
  readonly floorFactor: number;
}

/**
 * Pure crater profile at angular distance `angle` (radians) from a crater center
 * of angular `radius` and `depth`. Full depth at the center, a raised rim from
 * 1 to 1.25 crater radii, and nothing beyond.
 */
export function craterProfile(
  angle: number,
  radius: number,
  depth: number,
): CraterSample {
  if (
    !Number.isFinite(angle) ||
    !Number.isFinite(radius) ||
    !Number.isFinite(depth) ||
    radius <= 0 ||
    depth <= 0
  ) {
    return { displacement: 0, floorFactor: 0 };
  }
  const safeAngle = Math.max(0, angle);
  const outer = radius * CRATER_RIM_OUTER_RATIO;
  if (safeAngle >= outer) {
    return { displacement: 0, floorFactor: 0 };
  }
  const t = safeAngle / radius;
  if (t < 1) {
    return {
      displacement: -(1 - Math.pow(t, CRATER_BOWL_EXPONENT)) * depth,
      floorFactor: 1 - t,
    };
  }
  const rimT = (t - 1) / (CRATER_RIM_OUTER_RATIO - 1);
  const rimWave = Math.sin(rimT * Math.PI);
  return {
    displacement: rimWave * rimWave * depth * CRATER_RIM_HEIGHT_RATIO,
    floorFactor: 0,
  };
}

/**
 * Deterministic seeded craters evenly distributed across the unit sphere via a
 * seeded rotated & jittered Fibonacci lattice, so every hemisphere holds several
 * well-spaced craters without clumping. Potentially hazardous rocks get fewer,
 * larger, deeper craters as their calm shape trait.
 */
export function generateCraters(
  shapeSeed: number,
  isPotentiallyHazardous: boolean,
): CraterSpec[] {
  const cfg = isPotentiallyHazardous
    ? CRATER_CONFIG.hazardous
    : CRATER_CONFIG.standard;
  // Separate deterministic stream from the ridge phases so crater specs are pure and reusable.
  const next = createSeededPrng((shapeSeed ^ 0x9e3779b9) >>> 0);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  // Random seeded orientation so every NEO has its own unique crater layout.
  const rotY = next() * Math.PI * 2;
  const rotX = (next() - 0.5) * Math.PI;
  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);
  const cosX = Math.cos(rotX);
  const sinX = Math.sin(rotX);

  const craters: CraterSpec[] = [];
  for (let c = 0; c < cfg.count; c++) {
    const baseY = 1 - ((c + 0.5) / cfg.count) * 2;
    const u = THREE.MathUtils.clamp(baseY + (next() - 0.5) * (0.6 / cfg.count), -0.98, 0.98);
    const theta = c * goldenAngle + (next() - 0.5) * 0.35;
    const r = Math.sqrt(Math.max(0, 1 - u * u));
    const lx = r * Math.cos(theta);
    const ly = u;
    const lz = r * Math.sin(theta);

    // Apply seeded X then Y rotation.
    const y1 = ly * cosX - lz * sinX;
    const z1 = ly * sinX + lz * cosX;
    const x2 = lx * cosY + z1 * sinY;
    const z2 = -lx * sinY + z1 * cosY;

    craters.push({
      dir: { x: x2, y: y1, z: z2 },
      radius: cfg.minRadius + next() * cfg.radiusSpan,
      depth: cfg.minDepth + next() * cfg.depthSpan,
    });
  }
  return craters;
}

function baseGeometry(phone: boolean): THREE.BufferGeometry {
  const seg = phone ? SPHERE_SEGMENTS.phone : SPHERE_SEGMENTS.desktop;
  return new THREE.SphereGeometry(1, seg.width, seg.height);
}

/** Triangles in the rock for a silhouette and tier. */
export function rockFaceCount(options: {
  hazardous: boolean;
  phone: boolean;
}): number {
  const geometry = baseGeometry(options.phone);
  const count = geometry.index
    ? geometry.index.count / 3
    : geometry.attributes.position.count / 3;
  geometry.dispose();
  return count;
}

/**
 * SphereGeometry duplicates vertices along the UV seam (ix = 0 and widthSegments)
 * and at the north/south poles (iy = 0 and heightSegments). Averaging normals
 * across those exact coincident indices eliminates seam creases in O(W + H) time
 * with zero allocations.
 */
function smoothSeamNormals(
  geometry: THREE.BufferGeometry,
  widthSegments: number,
  heightSegments: number,
): void {
  const norm = geometry.attributes.normal;
  const stride = widthSegments + 1;

  // Average the two poles across their ring of coincident vertices.
  for (const row of [0, heightSegments]) {
    const start = row * stride;
    let nx = 0;
    let ny = 0;
    let nz = 0;
    for (let ix = 0; ix <= widthSegments; ix++) {
      const idx = start + ix;
      nx += norm.getX(idx);
      ny += norm.getY(idx);
      nz += norm.getZ(idx);
    }
    const len = Math.hypot(nx, ny, nz);
    if (len > 1e-8) {
      nx /= len;
      ny /= len;
      nz /= len;
      for (let ix = 0; ix <= widthSegments; ix++) {
        norm.setXYZ(start + ix, nx, ny, nz);
      }
    }
  }

  // Average the UV seam (ix = 0 and ix = widthSegments) on every interior row.
  for (let iy = 1; iy < heightSegments; iy++) {
    const first = iy * stride;
    const last = first + widthSegments;
    const nx = norm.getX(first) + norm.getX(last);
    const ny = norm.getY(first) + norm.getY(last);
    const nz = norm.getZ(first) + norm.getZ(last);
    const len = Math.hypot(nx, ny, nz);
    if (len > 1e-8) {
      norm.setXYZ(first, nx / len, ny / len, nz / len);
      norm.setXYZ(last, nx / len, ny / len, nz / len);
    }
  }

  norm.needsUpdate = true;
}

/**
 * A cratered, smooth-shaded rock at radius 1. Four ridge octaves and seeded
 * impact craters displace each vertex direction, then triaxial stretch and a
 * final clamp keep every vertex inside [ROCK_RADIUS_MIN, ROCK_RADIUS_MAX].
 */
export function buildRockGeometry(input: RockInput): THREE.BufferGeometry {
  const geometry = baseGeometry(input.phone);
  const position = geometry.attributes.position;
  const next = createSeededPrng(input.shapeSeed);

  const p1 = next() * Math.PI * 2;
  const p2 = next() * Math.PI * 2;
  const p3 = next() * Math.PI * 2;
  const broadAmp = input.isPotentiallyHazardous
    ? BROAD_AMP.hazardous
    : BROAD_AMP.standard;

  const craters = generateCraters(
    input.shapeSeed,
    input.isPotentiallyHazardous,
  ).map((crater) => ({
    ...crater,
    cosOuter: Math.cos(crater.radius * CRATER_RIM_OUTER_RATIO),
  }));

  const pal = input.isPotentiallyHazardous
    ? PALETTE.hazardous
    : PALETTE.standard;
  const baseDark = new THREE.Color(pal.dark);
  const baseMid = new THREE.Color(pal.mid);
  const baseLight = new THREE.Color(pal.light);
  const col = new THREE.Color();

  const colors = new Float32Array(position.count * 3);
  const v = new THREE.Vector3();

  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i).normalize();

    const n1 =
      Math.sin(v.x * 2.5 + p1) *
      Math.cos(v.y * 2.2 + p2) *
      Math.sin(v.z * 2.6 + p3);
    const n2 =
      Math.sin(v.x * 5.8 + p2) * Math.sin(v.y * 6.3 + p3) +
      Math.cos(v.z * 6.0 + p1);
    const n3 =
      Math.sin(v.x * 13.5 + p3) *
      Math.cos(v.y * 12.8 + p1) *
      Math.sin(v.z * 14.2 + p2);
    const n4 =
      Math.cos(v.x * 26.0 + p1) *
      Math.sin(v.y * 24.5 + p2) *
      Math.cos(v.z * 25.0 + p3);

    let disp =
      1.0 + n1 * broadAmp + n2 * MEDIUM_AMP + n3 * FINE_AMP + n4 * MICRO_AMP;
    let craterTint = 0;
    let rimTint = 0;

    for (const crater of craters) {
      const dot =
        v.x * crater.dir.x + v.y * crater.dir.y + v.z * crater.dir.z;
      if (dot > crater.cosOuter) {
        const angle = Math.acos(THREE.MathUtils.clamp(dot, -1, 1));
        const sample = craterProfile(angle, crater.radius, crater.depth);
        disp += sample.displacement;
        if (sample.floorFactor > craterTint) {
          craterTint = sample.floorFactor;
        }
        if (sample.displacement > 0) {
          const rimStrength = THREE.MathUtils.clamp(
            sample.displacement / (crater.depth * CRATER_RIM_HEIGHT_RATIO),
            0,
            1,
          );
          if (rimStrength > rimTint) rimTint = rimStrength;
        }
      }
    }

    // Apply triaxial stretch, then clamp to [0.6, 1.25] so both the [0.6, 1.3]
    // rock bound and ticket 18's NEO_VIEW_ROCK_REACH (1.25) clearance always hold.
    v.set(
      v.x * disp * input.shapeScale.x,
      v.y * disp * input.shapeScale.y,
      v.z * disp * input.shapeScale.z,
    );
    const final = THREE.MathUtils.clamp(
      v.length(),
      ROCK_RADIUS_MIN,
      Math.min(ROCK_RADIUS_MAX, 1.249),
    );
    v.setLength(final);
    position.setXYZ(i, v.x, v.y, v.z);

    const heightNorm = THREE.MathUtils.clamp((disp - 0.85) / 0.32, 0, 1);
    col.copy(baseDark).lerp(baseMid, heightNorm);
    if (heightNorm > 0.62) {
      col.lerp(baseLight, (heightNorm - 0.62) * 1.45);
    }
    if (rimTint > 0) {
      col.lerp(baseLight, rimTint * 0.3);
    }
    if (craterTint > 0) {
      col.lerp(baseDark, craterTint * 0.35);
    }
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }

  const seg = input.phone ? SPHERE_SEGMENTS.phone : SPHERE_SEGMENTS.desktop;
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  smoothSeamNormals(geometry, seg.width, seg.height);
  return geometry;
}
