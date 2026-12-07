"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { SceneDirection } from "@/lib/scene/space";
import { SCENE_COLORS } from "./constants";
import {
  TRAIL_OPACITY,
  TRAIL_WIDTH_PX,
  trailLengthPx,
} from "./trailGeometry";

// Drawn, not data: the trail starts this many CSS pixels from the NEO's center, clear of its marker.
const TRAIL_GAP_PX = 6;

/** A soft fade from solid to clear along the trail's length. Static: nothing animates. */
function createFadeTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 4;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.55, "rgba(255,255,255,0.45)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export interface NeoTrailProps {
  id: string;
  /** NASA's relative speed, km/s: it sets only how long the drawn trail is. */
  relativeSpeedKmPerSec: number;
  /** The invented direction of motion (a unit vector); the trail extends behind it. */
  direction: SceneDirection;
  /** Soft fade along the length (desktop). Phones and reduced motion get an even line. */
  fade: boolean;
}

/**
 * A short, thin, soft line behind a NEO, along its invented direction of
 * motion. Drawn, not data: its length is a screen length (24 to 64 CSS pixels,
 * rising with NASA's relative speed), fixed at any camera distance, and not the
 * distance the NEO travels. Not pickable. Nothing about it animates.
 */
export function NeoTrail({
  id,
  relativeSpeedKmPerSec,
  direction,
  fade,
}: NeoTrailProps) {
  const meshRef = useRef<THREE.Mesh>(null);

  const geometry = useMemo(() => {
    const plane = new THREE.PlaneGeometry(1, 1);
    plane.translate(0.5, 0, 0); // x from 0 (at the NEO) to 1 (the tail)
    return plane;
  }, []);

  const fadeTexture = useMemo(() => (fade ? createFadeTexture() : null), [fade]);

  const tail = useMemo(
    () =>
      new THREE.Vector3(-direction.x, -direction.y, -direction.z).normalize(),
    [direction.x, direction.y, direction.z],
  );

  const lengthPx = trailLengthPx(relativeSpeedKmPerSec);

  const scratch = useMemo(
    () => ({
      world: new THREE.Vector3(),
      view: new THREE.Vector3(),
      up: new THREE.Vector3(),
      normal: new THREE.Vector3(),
      matrix: new THREE.Matrix4(),
    }),
    [],
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useEffect(() => {
    return () => {
      fadeTexture?.dispose();
    };
  }, [fadeTexture]);

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh?.parent) return;
    const camera = state.camera as THREE.PerspectiveCamera;
    const fovRad = (camera.fov * Math.PI) / 180;
    const pxToScale = (2 * Math.tan(fovRad / 2)) / Math.max(state.size.height, 1);

    mesh.parent.getWorldPosition(scratch.world);
    const distance = camera.position.distanceTo(scratch.world);
    const worldPerPx = pxToScale * distance;

    // A ribbon along the tail that faces the camera.
    scratch.view.subVectors(camera.position, scratch.world).normalize();
    scratch.up.crossVectors(scratch.view, tail);
    if (scratch.up.lengthSq() < 1e-8) {
      // Seen end-on: any sideways axis will do; the line is a dot there.
      scratch.up.set(0, 1, 0).cross(tail);
      if (scratch.up.lengthSq() < 1e-8) scratch.up.set(1, 0, 0);
    }
    scratch.up.normalize();
    scratch.normal.crossVectors(tail, scratch.up).normalize();
    scratch.matrix.makeBasis(tail, scratch.up, scratch.normal);
    mesh.quaternion.setFromRotationMatrix(scratch.matrix);

    mesh.position.copy(tail).multiplyScalar(TRAIL_GAP_PX * worldPerPx);
    mesh.scale.set(
      Math.max(lengthPx * worldPerPx, 1e-9),
      Math.max(TRAIL_WIDTH_PX * worldPerPx, 1e-9),
      1,
    );
  });

  return (
    <mesh
      ref={meshRef}
      name={`neo-trail-${id}`}
      geometry={geometry}
      raycast={() => null}
      renderOrder={1}
    >
      <meshBasicMaterial
        key={fade ? "fade" : "even"}
        map={fadeTexture ?? undefined}
        color={SCENE_COLORS.neoStandard}
        transparent
        opacity={TRAIL_OPACITY}
        depthWrite={false}
        side={THREE.DoubleSide}
        toneMapped={false}
      />
    </mesh>
  );
}
