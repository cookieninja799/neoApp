"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type * as THREE from "three";
import { MOON_ORBIT_RADIUS } from "@/lib/scene/values";
import {
  MOON_ORBIT_RAD_PER_SEC,
  MOON_RADIUS,
  MOON_RING_TUBE_RADIUS,
  SCENE_COLORS,
} from "./constants";

export function MoonOrbitRing() {
  const moonPivotRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (moonPivotRef.current) {
      moonPivotRef.current.rotation.y += delta * MOON_ORBIT_RAD_PER_SEC;
    }
  });

  return (
    <group name="moon-orbit-group">
      {/* Moon's orbit ring at the fixed yardstick radius (1 lunar distance) */}
      <mesh name="moon-orbit-ring" rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry
          args={[MOON_ORBIT_RADIUS, MOON_RING_TUBE_RADIUS, 16, 128]}
        />
        <meshBasicMaterial
          color={SCENE_COLORS.moonOrbitRing}
          transparent
          opacity={0.45}
          depthWrite={false}
        />
      </mesh>

      {/* Subtle Moon marker on the ring */}
      <group ref={moonPivotRef} rotation={[0, 0.85, 0]}>
        <mesh name="moon" position={[MOON_ORBIT_RADIUS, 0, 0]}>
          <sphereGeometry args={[MOON_RADIUS, 24, 24]} />
          <meshStandardMaterial
            color={SCENE_COLORS.moonSurface}
            roughness={0.92}
            metalness={0.02}
          />
        </mesh>
      </group>
    </group>
  );
}
