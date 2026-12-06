"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import type * as THREE from "three";
import {
  MOON_ORBIT_RAD_PER_SEC,
  MOON_ORBIT_RADIUS_TRUE,
  MOON_RADIUS,
  MOON_RING_LINE_WIDTH_PX,
  MOON_RING_SEGMENTS,
  SCENE_COLORS,
} from "./constants";

/**
 * The Moon's orbit at its true size: 60.336 Earth radii from Earth's center,
 * drawn as a line of constant screen width (not a tube), so it stays visible
 * from any distance.
 */
export function MoonOrbitRing() {
  const moonPivotRef = useRef<THREE.Group>(null);

  const points = useMemo(() => {
    const result: [number, number, number][] = [];
    for (let i = 0; i <= MOON_RING_SEGMENTS; i++) {
      const angle = (i / MOON_RING_SEGMENTS) * Math.PI * 2;
      result.push([
        Math.cos(angle) * MOON_ORBIT_RADIUS_TRUE,
        0,
        Math.sin(angle) * MOON_ORBIT_RADIUS_TRUE,
      ]);
    }
    return result;
  }, []);

  useFrame((_, delta) => {
    if (moonPivotRef.current) {
      moonPivotRef.current.rotation.y += delta * MOON_ORBIT_RAD_PER_SEC;
    }
  });

  return (
    <group name="moon-orbit-group">
      <Line
        name="moon-orbit-ring"
        points={points}
        color={SCENE_COLORS.moonOrbitRing}
        lineWidth={MOON_RING_LINE_WIDTH_PX}
        transparent
        opacity={0.55}
        depthWrite={false}
      />

      {/* The Moon at its true radius (0.27 Earth radii): too small to see from far, as it truly is */}
      <group ref={moonPivotRef} rotation={[0, 0.85, 0]}>
        <mesh name="moon" position={[MOON_ORBIT_RADIUS_TRUE, 0, 0]}>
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
