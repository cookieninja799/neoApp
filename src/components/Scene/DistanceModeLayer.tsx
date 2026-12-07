"use client";

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  buildCompressedCameraMap,
  compressedPlacement,
  effectiveLayout,
  fitCompressedOverview,
  tightenedCompressedDistance,
  type CompressedFit,
  type CompressedNeoInput,
} from "@/lib/scene/compressedFit";
import { distanceAtTrackPosition } from "@/lib/scene/readout";
import { sceneStore } from "@/lib/scene/sceneState";
import {
  EARTH_RADII_PER_LUNAR_DISTANCE,
  MOON_ORBIT_RADIUS,
  trueDistance,
} from "@/lib/scene/space";
import type { CameraTrack } from "@/lib/scene/track";

/** A NEO's true place, read once from the Scene as it was built. */
interface Placed {
  readonly object: THREE.Object3D;
  readonly missDistanceLunar: number;
  readonly direction: THREE.Vector3;
  readonly trueDistance: number;
}

const NEOS_GROUP = "neos-group";
const MOON_GROUP = "moon-orbit-group";
const MOON_RING_TRUE_RADIUS = 60.336;

/**
 * The compressed view as a named mode (ticket 10). It leaves the Scene as it
 * was built, true in proportion, and each frame, while the layout parameter
 * (`distanceMode`, 0 true to 1 compressed, shaped by where the camera is on the
 * track) is above zero:
 *
 * - places every NEO along its own direction at the blend of its true distance
 *   and its compressed one, so order by Miss distance never changes;
 * - scales the Moon's orbit toward Earth 1 : 6;
 * - stands the camera where the compressed picture is framed (Earth at least 15%
 *   of the shorter side, every NEO and the whole orbit in frame).
 *
 * At the Earth stop and in a NEO view the parameter is 0 and nothing here
 * touches the Scene or the camera. Runs after the track layer (priority -2) and
 * before the orbit controls.
 */
export function DistanceModeLayer() {
  const scene = useThree((state) => state.scene);
  const size = useThree((state) => state.size);
  const placedRef = useRef<Placed[]>([]);
  const lastLayoutRef = useRef(0);
  const fitKeyRef = useRef("");
  const fitRef = useRef<{ fit: CompressedFit; neos: CompressedNeoInput[] } | null>(
    null,
  );
  const mapRef = useRef<{
    track: CameraTrack;
    map: (distance: number) => number;
  } | null>(null);
  const scratch = useMemo(() => new THREE.Vector3(), []);

  const aspect = size.height > 0 ? size.width / size.height : 0;

  useFrame((state) => {
    const published = sceneStore.getState();
    const track: CameraTrack | null = published.track;
    const layout = track
      ? effectiveLayout(
          track,
          published.trackPosition,
          published.distanceMode,
          published.neoViewTarget,
        )
      : 0;

    const group = scene.getObjectByName(NEOS_GROUP);
    const moon = scene.getObjectByName(MOON_GROUP);

    // Read the NEOs as built (true places) whenever the set of objects changes.
    if (group) {
      const children = group.children;
      const known = placedRef.current;
      const same =
        known.length === children.length &&
        known.every((entry, i) => entry.object === children[i]);
      if (!same) {
        // Objects created since the last frame still sit at their true place.
        placedRef.current = children.map((object) => {
          const length = object.position.length();
          const direction =
            length > 0
              ? object.position.clone().divideScalar(length)
              : new THREE.Vector3(0, 1, 0);
          return {
            object,
            trueDistance: length,
            direction,
            missDistanceLunar: length / EARTH_RADII_PER_LUNAR_DISTANCE,
          };
        });
        fitKeyRef.current = "";
        mapRef.current = null;
        lastLayoutRef.current = -1;
      }
    }
    const placed = placedRef.current;

    if (layout === 0 && lastLayoutRef.current === 0) return;

    const fitKey = `${placed.length}:${aspect.toFixed(4)}`;
    if (fitKey !== fitKeyRef.current && aspect > 0) {
      const neos: CompressedNeoInput[] = placed.map((entry) => ({
        missDistanceLunar: entry.missDistanceLunar,
        direction: entry.direction,
      }));
      fitRef.current = { fit: fitCompressedOverview({ neos, aspect }), neos };
      fitKeyRef.current = fitKey;
      mapRef.current = null;
    }
    const fitted = fitRef.current;
    if (!fitted) return;

    // NEO places and the Moon's orbit, at this layout.
    if (layout !== lastLayoutRef.current) {
      for (const entry of placed) {
        const compressed = tightenedCompressedDistance(
          entry.missDistanceLunar,
          fitted.fit.farthest,
        );
        const real = trueDistance(entry.missDistanceLunar);
        const distance = real + (compressed - real) * layout;
        entry.object.position.copy(entry.direction).multiplyScalar(distance);
      }
      if (moon) {
        const scale = 1 + (MOON_ORBIT_RADIUS / MOON_RING_TRUE_RADIUS - 1) * layout;
        moon.scale.setScalar(scale);
      }
      lastLayoutRef.current = layout;
    }

    // The camera, from the true track position to the compressed framing.
    if (layout > 0 && track && published.neoViewTarget === null) {
      if (!mapRef.current || mapRef.current.track !== track) {
        mapRef.current = {
          track,
          map: buildCompressedCameraMap(track, fitted.fit, fitted.neos),
        };
      }
      const camera = state.camera as THREE.PerspectiveCamera;
      const distanceTrue = distanceAtTrackPosition(track, published.trackPosition);
      const distanceCompressed = mapRef.current.map(distanceTrue);
      const distance = Math.exp(
        Math.log(distanceTrue) +
          (Math.log(distanceCompressed) - Math.log(distanceTrue)) * layout,
      );
      scratch.copy(camera.position);
      if (scratch.lengthSq() > 1e-12) {
        scratch.setLength(distance);
        camera.position.copy(scratch);
      }
      // Planes for the distance the camera is really at.
      const near = Math.max(distance * 1e-3, 1e-3);
      const far = distance * 4 + MOON_RING_TRUE_RADIUS;
      if (layout > 0.999) {
        if (camera.near !== near || camera.far !== far) {
          camera.near = near;
          camera.far = far;
          camera.updateProjectionMatrix();
        }
      } else {
        const blendedNear = Math.min(camera.near, near);
        const blendedFar = Math.max(camera.far, far);
        if (camera.near !== blendedNear || camera.far !== blendedFar) {
          camera.near = blendedNear;
          camera.far = blendedFar;
          camera.updateProjectionMatrix();
        }
      }
    }
  }, -1.5);

  return null;
}
