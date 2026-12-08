/**
 * The rocky NEO shape. Invented, not data: sculpted from a stable hash of the
 * NEO's id (the same id gives the same rock on every visit and device of the
 * same tier). Only its size is true: the mesh is built at radius 1 and the
 * caller scales it to the NEO's true radius, so every vertex stays within
 * [ROCK_RADIUS_MIN, ROCK_RADIUS_MAX] of that radius.
 *
 * Uses a welded geodesic icosahedron (no poles, no UV seam, nearly equilateral
 * triangles everywhere) so crater rims never pinch into pole flanges or bead
 * along a meridian grid.
 */
import * as THREE from "three";
import { createSeededPrng, type SceneDirection } from "@/lib/scene/space";
import { NEO_VIEW_ROCK_REACH } from "@/lib/scene/track";

/** Every vertex sits at least this far from the center, in true radii. */
export const ROCK_RADIUS_MIN = 0.6;
/** Every vertex sits at most this far from the center, in true radii. */
export const ROCK_RADIUS_MAX = 1.3;
/**
 * Float32-safe upper clamp just inside NEO_VIEW_ROCK_REACH (and ROCK_RADIUS_MAX)
 * so every rock respects ticket 18's card-clearance bound after Float32 rounding.
 */
const ROCK_VIEW_REACH_CLAMP = NEO_VIEW_ROCK_REACH - 1e-3;

/** Crater rim extends this many crater radii from the center. */
export const CRATER_RIM_OUTER_RATIO = 1.25;
/** Raised rim height as a fraction of crater depth (smooth sin^2 lip, zero slope at edges). */
const CRATER_RIM_HEIGHT_RATIO = 0.28;

// Geodesic IcosahedronGeometry subdivision detail per tier (faces = 20 * (detail + 1)^2).
// Phones get ~43% fewer faces while keeping equilateral triangles everywhere (no pole tears).
const GEODESIC_DETAIL = { desktop: 32, phone: 24 } as const;

// Multi-octave rocky ridge amplitudes (prototype C's recipe).
const BROAD_AMP = { standard: 0.15, hazardous: 0.16 } as const;
const MEDIUM_AMP = 0.042;
const FINE_AMP = 0.018;
const MICRO_AMP = 0.008;

// Varied-size organic craters. Potentially hazardous rocks have fewer, larger, deeper craters.
const CRATER_CONFIG = {
  standard: { count: 18, minRadius: 0.14, radiusSpan: 0.14, minDepth: 0.055, depthSpan: 0.055 },
  hazardous: { count: 14, minRadius: 0.18, radiusSpan: 0.14, minDepth: 0.08, depthSpan: 0.055 },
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
 * of angular `radius` and `depth`. Full depth at the center, a smooth sin^2
 * raised rim from 1 to 1.25 crater radii, and nothing beyond.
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
      displacement: -(1 - t * t) * depth,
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
 * Deterministic seeded craters distributed across the unit sphere via a seeded
 * rotated & jittered Fibonacci lattice with varied sizes, so craters read as
 * organic impact hollows without clumping or bald hemispheres. Potentially
 * hazardous rocks get fewer, larger, deeper craters as their calm shape trait.
 */
export function generateCraters(
  shapeSeed: number,
  isPotentiallyHazardous: boolean,
): CraterSpec[] {
  const cfg = isPotentiallyHazardous
    ? CRATER_CONFIG.hazardous
    : CRATER_CONFIG.standard;
  const next = createSeededPrng((shapeSeed ^ 0x9e3779b9) >>> 0);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const rotY = next() * Math.PI * 2;
  const rotX = (next() - 0.5) * Math.PI;
  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);
  const cosX = Math.cos(rotX);
  const sinX = Math.sin(rotX);

  const craters: CraterSpec[] = [];
  for (let c = 0; c < cfg.count; c++) {
    const baseY = 1 - ((c + 0.5) / cfg.count) * 2;
    const u = THREE.MathUtils.clamp(
      baseY + (next() - 0.5) * (0.7 / cfg.count),
      -0.96,
      0.96,
    );
    const theta = c * goldenAngle + (next() - 0.5) * 0.5;
    const r = Math.sqrt(Math.max(0, 1 - u * u));
    const lx = r * Math.cos(theta);
    const ly = u;
    const lz = r * Math.sin(theta);

    const y1 = ly * cosX - lz * sinX;
    const z1 = ly * sinX + lz * cosX;
    const x2 = lx * cosY + z1 * sinY;
    const z2 = -lx * sinY + z1 * cosY;

    const sizeMix = Math.pow(next(), 1.2);
    craters.push({
      dir: { x: x2, y: y1, z: z2 },
      radius: cfg.minRadius + sizeMix * cfg.radiusSpan,
      depth: cfg.minDepth + next() * cfg.depthSpan,
    });
  }
  return craters;
}

interface GeodesicTemplate {
  readonly positions: Float32Array;
  readonly indices: Uint32Array;
}

const geodesicTemplateCache = new Map<number, GeodesicTemplate>();

function getGeodesicTemplate(detail: number): GeodesicTemplate {
  const cached = geodesicTemplateCache.get(detail);
  if (cached) return cached;

  const raw = new THREE.IcosahedronGeometry(1, detail);
  const rawPos = raw.attributes.position;

  const indexMap = new Map<string, number>();
  const uniquePositions: number[] = [];
  const indices = new Uint32Array(rawPos.count);

  for (let i = 0; i < rawPos.count; i++) {
    const x = rawPos.getX(i);
    const y = rawPos.getY(i);
    const z = rawPos.getZ(i);
    const key = `${Math.round(x * 1e4)},${Math.round(y * 1e4)},${Math.round(z * 1e4)}`;
    let idx = indexMap.get(key);
    if (idx === undefined) {
      idx = uniquePositions.length / 3;
      indexMap.set(key, idx);
      uniquePositions.push(x, y, z);
    }
    indices[i] = idx;
  }
  raw.dispose();

  const template: GeodesicTemplate = {
    positions: new Float32Array(uniquePositions),
    indices,
  };
  geodesicTemplateCache.set(detail, template);
  return template;
}

/**
 * Build a welded, indexed geodesic unit sphere from IcosahedronGeometry.
 * Every shared corner becomes one vertex index, giving a closed watertight
 * manifold with smooth normals and no poles or UV seam. Reuses the cached
 * unit template per detail tier so welding happens at most once per tier.
 */
function buildGeodesicSphere(phone: boolean): THREE.BufferGeometry {
  const detail = phone ? GEODESIC_DETAIL.phone : GEODESIC_DETAIL.desktop;
  const template = getGeodesicTemplate(detail);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute(
    "position",
    new THREE.BufferAttribute(new Float32Array(template.positions), 3),
  );
  geo.setIndex(new THREE.BufferAttribute(template.indices, 1));
  return geo;
}

/** Triangles in the rock for a tier. */
export function rockFaceCount(options: { phone: boolean }): number {
  const detail = options.phone ? GEODESIC_DETAIL.phone : GEODESIC_DETAIL.desktop;
  return 20 * (detail + 1) * (detail + 1);
}

/**
 * A cratered, smooth-shaded rock at radius 1. Four ridge octaves and seeded
 * impact craters displace each vertex direction on a pole-free geodesic mesh,
 * then triaxial stretch and a final clamp keep every vertex inside
 * [ROCK_RADIUS_MIN, ROCK_RADIUS_MAX].
 */
export function buildRockGeometry(input: RockInput): THREE.BufferGeometry {
  const geometry = buildGeodesicSphere(input.phone);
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

    v.set(
      v.x * disp * input.shapeScale.x,
      v.y * disp * input.shapeScale.y,
      v.z * disp * input.shapeScale.z,
    );
    const final = THREE.MathUtils.clamp(
      v.length(),
      ROCK_RADIUS_MIN,
      ROCK_VIEW_REACH_CLAMP,
    );
    v.setLength(final);
    position.setXYZ(i, v.x, v.y, v.z);

    const heightNorm = THREE.MathUtils.clamp((disp - 0.85) / 0.32, 0, 1);
    col.copy(baseDark).lerp(baseMid, heightNorm);
    if (heightNorm > 0.62) {
      col.lerp(baseLight, (heightNorm - 0.62) * 1.45);
    }
    if (rimTint > 0) {
      col.lerp(baseLight, rimTint * 0.25);
    }
    if (craterTint > 0) {
      col.lerp(baseDark, craterTint * 0.4);
    }
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }

  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}
