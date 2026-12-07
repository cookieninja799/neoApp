import * as THREE from "three";
import { describe, expect, it } from "vitest";
import {
  COMPRESSED_EARTH_SHARE_TARGET,
  buildCompressedCameraMap,
  compressedPlacement,
  defaultDistanceMode,
  effectiveLayout,
  fitCompressedOverview,
  shownDistanceMode,
  type CompressedNeoInput,
} from "@/lib/scene/compressedFit";
import {
  blendedDistance,
  compareNeosByMissDistanceThenId,
  deriveInventedValues,
  mapNeosToSpace,
  MOON_ORBIT_RADIUS,
} from "@/lib/scene/space";
import { CLOSE_PASS_DAY, FAR_DAY } from "@/lib/scene/space.fixtures";
import { toTrackInput } from "@/lib/scene/trackAdapter";
import {
  createCameraTrack,
  DEFAULT_CAMERA_ELEVATION_RAD,
} from "@/lib/scene/track";
import type { Neo } from "@/lib/neo/types";

const FOV_DEG = 45;
const SIZES = [
  { name: "desktop 1280x800", width: 1280, height: 800 },
  { name: "phone 390x844", width: 390, height: 844 },
];
const DAYS: { name: string; neos: readonly Neo[] }[] = [
  { name: "far-day fixture", neos: FAR_DAY },
  { name: "near-only fixture", neos: CLOSE_PASS_DAY },
];

function toInput(neos: readonly Neo[]): CompressedNeoInput[] {
  return neos.map((neo) => ({
    missDistanceLunar: neo.missDistanceLunar,
    direction: deriveInventedValues(neo.id).direction,
  }));
}

/** An independent projection with three's own camera, not the module's maths. */
function project(
  camera: THREE.PerspectiveCamera,
  point: THREE.Vector3,
): { x: number; y: number } {
  const ndc = point.clone().project(camera);
  return { x: ndc.x, y: ndc.y };
}

function cameraAt(distance: number, width: number, height: number) {
  const camera = new THREE.PerspectiveCamera(FOV_DEG, width / height, 0.01, 1e6);
  camera.position.set(
    0,
    distance * Math.sin(DEFAULT_CAMERA_ELEVATION_RAD),
    distance * Math.cos(DEFAULT_CAMERA_ELEVATION_RAD),
  );
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  return camera;
}

describe("compressed overview: Earth's share and the frame", () => {
  for (const size of SIZES) {
    for (const day of DAYS) {
      it(`${day.name} at ${size.name}: Earth is at least 15% of the shorter side, everything in frame`, () => {
        const aspect = size.width / size.height;
        const fit = fitCompressedOverview({ neos: toInput(day.neos), aspect });
        expect(fit.fits).toBe(true);

        const camera = cameraAt(fit.cameraDistance, size.width, size.height);

        // Earth's silhouette: project the two ends of its screen-facing diameter.
        const toEarth = camera.position.clone().negate().normalize();
        const side = new THREE.Vector3(1, 0, 0);
        const lateral = side
          .clone()
          .sub(toEarth.clone().multiplyScalar(side.dot(toEarth)))
          .normalize();
        // The tangent points of a sphere of radius 1 seen from distance D.
        const D = fit.cameraDistance;
        const alpha = Math.asin(1 / D);
        const tangentDir = toEarth
          .clone()
          .multiplyScalar(Math.cos(alpha))
          .add(lateral.clone().multiplyScalar(Math.sin(alpha)));
        const tangentDir2 = toEarth
          .clone()
          .multiplyScalar(Math.cos(alpha))
          .sub(lateral.clone().multiplyScalar(Math.sin(alpha)));
        const t = Math.sqrt(D * D - 1);
        const p1 = camera.position.clone().add(tangentDir.multiplyScalar(t));
        const p2 = camera.position.clone().add(tangentDir2.multiplyScalar(t));
        const a = project(camera, p1);
        const b = project(camera, p2);
        const diameterPx =
          Math.hypot(((a.x - b.x) * size.width) / 2, ((a.y - b.y) * size.height) / 2);
        const share = diameterPx / Math.min(size.width, size.height);
        expect(share).toBeGreaterThanOrEqual(COMPRESSED_EARTH_SHARE_TARGET);

        // Every NEO is inside the frame.
        const placed = compressedPlacement(toInput(day.neos), fit.farthest);
        for (const neo of placed) {
          const p = project(
            camera,
            new THREE.Vector3(neo.position.x, neo.position.y, neo.position.z),
          );
          expect(Math.abs(p.x)).toBeLessThanOrEqual(1);
          expect(Math.abs(p.y)).toBeLessThanOrEqual(1);
        }

        // The whole Moon's orbit is inside the frame.
        for (let i = 0; i < 128; i += 1) {
          const angle = (i / 128) * Math.PI * 2;
          const p = project(
            camera,
            new THREE.Vector3(
              Math.cos(angle) * MOON_ORBIT_RADIUS,
              0,
              Math.sin(angle) * MOON_ORBIT_RADIUS,
            ),
          );
          expect(Math.abs(p.x)).toBeLessThanOrEqual(1);
          expect(Math.abs(p.y)).toBeLessThanOrEqual(1);
        }
      });
    }
  }

  it("keeps NEOs in order of Miss distance by distance from Earth, and no NEO inside Earth", () => {
    for (const day of DAYS) {
      for (const size of SIZES) {
        const fit = fitCompressedOverview({
          neos: toInput(day.neos),
          aspect: size.width / size.height,
        });
        const placed = compressedPlacement(toInput(day.neos), fit.farthest);
        const byMiss = [...day.neos].sort(compareNeosByMissDistanceThenId);
        const distances = byMiss.map((neo) => {
          const found = placed.find(
            (p) => p.missDistanceLunar === neo.missDistanceLunar,
          );
          return found!.distance;
        });
        for (let i = 1; i < distances.length; i += 1) {
          expect(distances[i]).toBeGreaterThanOrEqual(distances[i - 1]);
        }
        for (const d of distances) expect(d).toBeGreaterThan(1);
      }
    }
  });

  it("never lays a NEO beyond the old compressed bound of 18", () => {
    const fit = fitCompressedOverview({
      neos: toInput(FAR_DAY),
      aspect: 1280 / 800,
    });
    expect(fit.farthest).toBeLessThanOrEqual(18);
    expect(fit.farthest).toBeGreaterThanOrEqual(MOON_ORBIT_RADIUS);
  });

  it("reports that it does not fit instead of weakening the share", () => {
    // A NEO on the Moon's orbit straight up, in a square frame, cannot hold 15% in frame from a
    // camera about 23 degrees up. The case names that angle (ticket 15 raised the overview's own
    // elevation to about 55 degrees, from where straight up is in frame).
    const fit = fitCompressedOverview({
      neos: [
        { missDistanceLunar: 1, direction: { x: 0, y: 1, z: 0 } },
      ],
      aspect: 1,
      elevationRad: Math.atan2(0.62, 1.48),
    });
    expect(fit.fits).toBe(false);
  });
});

describe("the blend and the order of NEOs", () => {
  it("is the true layout at 0 and the compressed layout at 1, and never reorders", () => {
    for (const day of DAYS) {
      const byMiss = [...day.neos].sort(compareNeosByMissDistanceThenId);
      for (const layout of [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1]) {
        const distances = byMiss.map((neo) =>
          blendedDistance(neo.missDistanceLunar, layout),
        );
        for (let i = 1; i < distances.length; i += 1) {
          expect(distances[i]).toBeGreaterThanOrEqual(distances[i - 1]);
        }
      }
    }
  });
});

describe("where the mode applies on the track", () => {
  function trackFor(neos: readonly Neo[], aspect: number) {
    const space = mapNeosToSpace(neos, 0);
    return createCameraTrack(toTrackInput(space, aspect));
  }

  it("is 0 at the Earth stop and at a NEO view, whatever the control says", () => {
    for (const day of DAYS) {
      const track = trackFor(day.neos, 1.6);
      const earth = track.trackStops.find((s) => s.kind === "earth")!;
      expect(effectiveLayout(track, earth.trackPosition, 1, null)).toBe(0);
      expect(effectiveLayout(track, 1, 1, "fx-far-1")).toBe(0);
    }
  });

  it("is the control's value at the overview stops, and 0 when the control says true", () => {
    for (const day of DAYS) {
      const track = trackFor(day.neos, 1.6);
      for (const stop of track.trackStops) {
        if (stop.kind === "earth") continue;
        expect(effectiveLayout(track, stop.trackPosition, 1, null)).toBeCloseTo(1, 6);
        expect(effectiveLayout(track, stop.trackPosition, 0.5, null)).toBeCloseTo(0.5, 6);
        expect(effectiveLayout(track, stop.trackPosition, 0, null)).toBe(0);
      }
    }
  });

  it("rises one way from Earth to the first overview stop", () => {
    const track = trackFor(FAR_DAY, 1.6);
    let last = 0;
    for (let i = 0; i <= 100; i += 1) {
      const value = effectiveLayout(track, i / 100, 1, null);
      expect(value).toBeGreaterThanOrEqual(last - 1e-12);
      last = value;
    }
  });

  it("maps the camera's true distance to the compressed overview's, and Earth's to itself", () => {
    for (const size of SIZES) {
      for (const day of DAYS) {
        const aspect = size.width / size.height;
        const track = trackFor(day.neos, aspect);
        const fit = fitCompressedOverview({ neos: toInput(day.neos), aspect });
        const map = buildCompressedCameraMap(track, fit, toInput(day.neos));
        const earth = track.trackStops.find((s) => s.kind === "earth")!;
        const today = track.trackStops[track.trackStops.length - 1];
        expect(map(earth.distance)).toBeCloseTo(earth.distance, 6);
        expect(map(today.distance)).toBeCloseTo(fit.cameraDistance, 6);
        let last = 0;
        for (let i = 0; i <= 200; i += 1) {
          const d =
            track.minDistance * (track.maxDistance / track.minDistance) ** (i / 200);
          const m = map(d);
          expect(m).toBeGreaterThanOrEqual(last - 1e-9);
          last = m;
        }
      }
    }
  });
});

describe("the option the picture is drawn in (ticket 18)", () => {
  it("is True below half and Compressed from half up", () => {
    expect(shownDistanceMode(0)).toBe(0);
    expect(shownDistanceMode(0.49)).toBe(0);
    expect(shownDistanceMode(0.5)).toBe(1);
    expect(shownDistanceMode(1)).toBe(1);
  });

  it("is True for a value that is not a number, like the legend's reading of it", () => {
    expect(shownDistanceMode(Number.NaN)).toBe(0);
    expect(shownDistanceMode(Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe("the default mode by tier", () => {
  it("opens compressed on the phone tier and true on the desktop tier", () => {
    expect(defaultDistanceMode({ phone: true, reducedMotion: false })).toBe(1);
    expect(defaultDistanceMode({ phone: false, reducedMotion: false })).toBe(0);
  });

  it("leaves reduced motion out of it: it changes how the mode switches, not the default", () => {
    expect(defaultDistanceMode({ phone: true, reducedMotion: true })).toBe(1);
    expect(defaultDistanceMode({ phone: false, reducedMotion: true })).toBe(0);
  });
});
