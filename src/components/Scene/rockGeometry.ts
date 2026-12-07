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

// Subdivision per tier (three's `detail`). Phones get far fewer faces.
const ROUNDED_DETAIL = { desktop: 3, phone: 1 } as const;
// The Potentially hazardous silhouette: bigger, flatter facets (dodecahedron).
const HAZARDOUS_DETAIL = { desktop: 1, phone: 0 } as const;

export interface RockInput {
  readonly shapeSeed: number;
  readonly shapeScale: SceneDirection;
  readonly isPotentiallyHazardous: boolean;
  readonly phone: boolean;
}

function baseGeometry(
  hazardous: boolean,
  phone: boolean,
): THREE.BufferGeometry {
  const tier = phone ? "phone" : "desktop";
  return hazardous
    ? new THREE.DodecahedronGeometry(1, HAZARDOUS_DETAIL[tier])
    : new THREE.IcosahedronGeometry(1, ROUNDED_DETAIL[tier]);
}

/** Triangles in the rock for a silhouette and tier. */
export function rockFaceCount(options: {
  hazardous: boolean;
  phone: boolean;
}): number {
  const geometry = baseGeometry(options.hazardous, options.phone);
  const count = geometry.attributes.position.count / 3;
  geometry.dispose();
  return count;
}

/**
 * A rock at radius 1. The surface is displaced by smooth functions of each
 * vertex's direction, so corners shared by faces move together (no cracks).
 */
export function buildRockGeometry(input: RockInput): THREE.BufferGeometry {
  const geometry = baseGeometry(input.isPotentiallyHazardous, input.phone);
  const position = geometry.attributes.position;
  const next = createSeededPrng(input.shapeSeed);

  const phase1 = next() * Math.PI * 2;
  const phase2 = next() * Math.PI * 2;
  const phase3 = next() * Math.PI * 2;
  // The Potentially hazardous rock keeps its big flat dodecahedron facets, with a lumpier outline.
  const broadAmp = 0.2;
  const mediumAmp = input.isPotentiallyHazardous ? 0.03 : 0.075;
  const fineAmp = input.isPotentiallyHazardous ? 0.01 : 0.03;

  const colors = new Float32Array(position.count * 3);
  const v = new THREE.Vector3();

  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i).normalize();

    const broad =
      Math.sin(v.x * 2.5 + phase1) *
      Math.cos(v.y * 2.2 + phase2) *
      Math.sin(v.z * 2.6 + phase3);
    const medium =
      Math.sin(v.x * 5.8 + phase2) * Math.sin(v.y * 6.3 + phase3) +
      Math.cos(v.z * 6.0 + phase1);
    const fine =
      Math.sin(v.x * 13.5 + phase3) *
      Math.cos(v.y * 12.8 + phase1) *
      Math.sin(v.z * 14.2 + phase2);

    const bump = broad * broadAmp + medium * mediumAmp + fine * fineAmp;
    const length = THREE.MathUtils.clamp(
      1 + bump,
      ROCK_RADIUS_MIN / 1.2,
      ROCK_RADIUS_MAX / 1.2,
    );

    // The invented triaxial stretch, then a final clamp so the bound always holds.
    v.set(
      v.x * length * input.shapeScale.x,
      v.y * length * input.shapeScale.y,
      v.z * length * input.shapeScale.z,
    );
    const final = THREE.MathUtils.clamp(
      v.length(),
      ROCK_RADIUS_MIN,
      ROCK_RADIUS_MAX,
    );
    v.setLength(final);
    position.setXYZ(i, v.x, v.y, v.z);

    // Lower ground a little darker, ridges a little lighter.
    const shade = THREE.MathUtils.clamp(0.68 + bump * 1.6, 0.42, 0.95);
    colors[i * 3] = shade;
    colors[i * 3 + 1] = shade;
    colors[i * 3 + 2] = shade;
  }

  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}
