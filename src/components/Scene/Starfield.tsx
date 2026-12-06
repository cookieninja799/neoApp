"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { createSeededPrng } from "@/lib/scene/space";
import {
  STARFIELD_SEED,
  STAR_COLOR,
  STAR_COUNT,
  STAR_POINT_SIZE_PX,
  STAR_SKY_RADIUS,
} from "./constants";

/**
 * The sky. Stars sit on a shell that follows the camera and are drawn first
 * with depth testing off, so the shell's radius does not matter to the depth
 * buffer and no star can sit inside the Moon's orbit.
 */
export function Starfield() {
  const groupRef = useRef<THREE.Group>(null);

  const geometry = useMemo(() => {
    const next = createSeededPrng(STARFIELD_SEED);
    const positions = new Float32Array(STAR_COUNT * 3);

    for (let i = 0; i < STAR_COUNT; i++) {
      const u = next() * 2 - 1;
      const theta = next() * Math.PI * 2;
      const radial = Math.sqrt(1 - u * u);

      positions[i * 3] = STAR_SKY_RADIUS * radial * Math.cos(theta);
      positions[i * 3 + 1] = STAR_SKY_RADIUS * u;
      positions[i * 3 + 2] = STAR_SKY_RADIUS * radial * Math.sin(theta);
    }

    const buffer = new THREE.BufferGeometry();
    buffer.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return buffer;
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  // Follow the camera, before the frame is drawn.
  useFrame(({ camera }) => {
    groupRef.current?.position.copy(camera.position);
  });

  return (
    <group ref={groupRef} name="sky">
      <points
        name="starfield"
        geometry={geometry}
        frustumCulled={false}
        renderOrder={-1000}
      >
        <pointsMaterial
          color={STAR_COLOR}
          size={STAR_POINT_SIZE_PX}
          sizeAttenuation={false}
          depthTest={false}
          depthWrite={false}
        />
      </points>
    </group>
  );
}
