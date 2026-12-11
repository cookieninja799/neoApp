"use client";

import { type ComponentRef, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import * as THREE from "three";
import { MOON_RING_OPACITY, moonRingOpacity } from "@/lib/scene/ringFade";
import { autoMotionDelta } from "@/lib/scene/tier";
import { useSceneTier } from "@/lib/scene/useSceneTier";
import {
  MOON_ORBIT_RAD_PER_SEC,
  MOON_ORBIT_RADIUS_TRUE,
  MOON_RADIUS,
  MOON_RING_LINE_WIDTH_PX,
  MOON_RING_SEGMENTS,
  SCENE_COLORS,
} from "./constants";

/** Earth's group, or the plain sphere shown while its texture loads. */
const EARTH_OBJECT_NAMES = ["earth-group", "earth-fallback"] as const;

/**
 * The Moon's orbit at its true size: 60.336 Earth radii from Earth's center,
 * drawn as a line of constant screen width (not a tube), so it stays visible
 * from any distance. Close to Earth the ring is hidden and it fades in as the
 * camera pulls back (ticket 15, `moonRingOpacity`), so the opening Earth has
 * no line across it. The Moon itself is always drawn.
 */
export function MoonOrbitRing() {
  const moonPivotRef = useRef<THREE.Group>(null);
  const tier = useSceneTier();
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<ComponentRef<typeof Line>>(null);
  const earthRef = useRef<THREE.Object3D | null>(null);
  const earthPosition = useMemo(() => new THREE.Vector3(), []);
  const ringScale = useMemo(() => new THREE.Vector3(), []);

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

  useFrame((state, delta) => {
    if (moonPivotRef.current) {
      moonPivotRef.current.rotation.y +=
        autoMotionDelta(tier, delta) * MOON_ORBIT_RAD_PER_SEC;
    }

    const ring = ringRef.current;
    const group = groupRef.current;
    if (!ring || !group) return;

    // The camera's distance from Earth's world position (the Scene may be
    // re-centered), measured against the ring as drawn (the compressed layout
    // draws it smaller).
    let earth = earthRef.current;
    if (!earth || !earth.parent) {
      earth = null;
      for (const name of EARTH_OBJECT_NAMES) {
        earth = state.scene.getObjectByName(name) ?? null;
        if (earth) break;
      }
      earthRef.current = earth;
    }
    if (earth) {
      earth.getWorldPosition(earthPosition);
    } else {
      earthPosition.set(0, 0, 0);
    }
    group.getWorldScale(ringScale);
    const opacity = moonRingOpacity(
      state.camera.position.distanceTo(earthPosition),
      ringScale.x,
    );

    const material = ring.material as THREE.Material;
    if (material.opacity !== opacity) {
      material.opacity = opacity;
    }
    ring.visible = opacity > 0;
  });

  return (
    <group ref={groupRef} name="moon-orbit-group">
      <Line
        ref={ringRef}
        name="moon-orbit-ring"
        points={points}
        color={SCENE_COLORS.moonOrbitRing}
        lineWidth={MOON_RING_LINE_WIDTH_PX}
        transparent
        opacity={MOON_RING_OPACITY}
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
