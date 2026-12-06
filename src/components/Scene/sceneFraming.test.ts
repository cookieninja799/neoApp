import { describe, expect, it } from "vitest";
import { sceneFraming } from "@/components/Scene/sceneFraming";
import { CAMERA_FOV } from "@/components/Scene/constants";
import {
  EARTH_RADII_PER_LUNAR_DISTANCE,
  mapNeosToSpace,
} from "@/lib/scene/space";
import { CLOSE_PASS_DAY, FAR_DAY } from "@/lib/scene/space.fixtures";

type Vec3 = readonly [number, number, number];

const VIEWPORTS = [
  { name: "1280 by 800", width: 1280, height: 800 },
  { name: "390 by 844", width: 390, height: 844 },
] as const;

const MOON_ORBIT = EARTH_RADII_PER_LUNAR_DISTANCE;

function sub(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
function cross(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}
function norm(a: Vec3): Vec3 {
  const l = Math.hypot(...a);
  return [a[0] / l, a[1] / l, a[2] / l];
}

/** Normalized device coordinates of a world point for a camera at `position` looking at the origin. */
function project(
  point: Vec3,
  position: Vec3,
  fovDeg: number,
  aspect: number,
): { x: number; y: number; depth: number } {
  const forward = norm(sub([0, 0, 0], position));
  const right = norm(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  const rel = sub(point, position);
  const depth = dot(rel, forward);
  const t = Math.tan((fovDeg * Math.PI) / 360);
  return {
    x: dot(rel, right) / (depth * t * aspect),
    y: dot(rel, up) / (depth * t),
    depth,
  };
}

describe("sceneFraming", () => {
  const days = [
    { name: "far day", neos: FAR_DAY },
    { name: "close-pass day", neos: CLOSE_PASS_DAY },
  ] as const;

  for (const day of days) {
    for (const vp of VIEWPORTS) {
      it(`keeps every NEO and the Moon's orbit in frame: ${day.name}, ${vp.name}`, () => {
        const space = mapNeosToSpace(day.neos);
        const framing = sceneFraming({
          aspect: vp.width / vp.height,
          fovDeg: CAMERA_FOV,
          neoDistances: space.map((s) => s.distance),
        });
        const aspect = vp.width / vp.height;

        for (const s of space) {
          const p: Vec3 = [
            s.invented.direction.x * s.distance,
            s.invented.direction.y * s.distance,
            s.invented.direction.z * s.distance,
          ];
          const ndc = project(p, framing.position, CAMERA_FOV, aspect);
          expect(ndc.depth).toBeGreaterThan(0);
          expect(Math.abs(ndc.x)).toBeLessThan(1);
          expect(Math.abs(ndc.y)).toBeLessThan(1);
        }

        // The Moon's orbit is a circle in the x-z plane: sample it.
        for (let i = 0; i < 64; i++) {
          const a = (i / 64) * Math.PI * 2;
          const p: Vec3 = [Math.cos(a) * MOON_ORBIT, 0, Math.sin(a) * MOON_ORBIT];
          const ndc = project(p, framing.position, CAMERA_FOV, aspect);
          expect(Math.abs(ndc.x)).toBeLessThan(1);
          expect(Math.abs(ndc.y)).toBeLessThan(1);
        }
      });
    }
  }

  it("keeps the Moon's orbit in frame on an empty day", () => {
    const framing = sceneFraming({
      aspect: 390 / 844,
      fovDeg: CAMERA_FOV,
      neoDistances: [],
    });
    const ndc = project([MOON_ORBIT, 0, 0], framing.position, CAMERA_FOV, 390 / 844);
    expect(Math.abs(ndc.x)).toBeLessThan(1);
  });

  it("puts the camera at the reported distance and allows zooming out past it", () => {
    const framing = sceneFraming({
      aspect: 1280 / 800,
      fovDeg: CAMERA_FOV,
      neoDistances: [500, 6000],
    });
    expect(Math.hypot(...framing.position)).toBeCloseTo(framing.distance, 6);
    expect(framing.maxDistance).toBeGreaterThan(framing.distance);
    expect(framing.minDistance).toBeLessThan(framing.distance);
  });

  it("holds the far plane past the farthest NEO and the near plane inside the closest zoom", () => {
    const framing = sceneFraming({
      aspect: 1,
      fovDeg: CAMERA_FOV,
      neoDistances: [6000],
    });
    expect(framing.far).toBeGreaterThan(framing.maxDistance + 6000);
    expect(framing.near).toBeLessThan(framing.minDistance);
  });

  it("returns finite numbers for bad input", () => {
    const framing = sceneFraming({
      aspect: Number.NaN,
      fovDeg: Number.NaN,
      neoDistances: [Number.NaN, Number.POSITIVE_INFINITY, -3],
    });
    for (const n of [...framing.position, framing.distance, framing.near, framing.far]) {
      expect(Number.isFinite(n)).toBe(true);
    }
  });
});
