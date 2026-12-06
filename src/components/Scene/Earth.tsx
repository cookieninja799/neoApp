"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import { EARTH_RADIUS } from "@/lib/scene/values";
import {
  EARTH_ROTATION_RAD_PER_SEC,
  EARTH_TEXTURE_PATH,
  SCENE_COLORS,
} from "./constants";

function TexturedEarthSphere() {
  const meshRef = useRef<THREE.Mesh>(null);
  const texture = useTexture(EARTH_TEXTURE_PATH);

  useFrame((_, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * EARTH_ROTATION_RAD_PER_SEC;
    }
  });

  return (
    <mesh ref={meshRef} name="earth">
      <sphereGeometry args={[EARTH_RADIUS, 64, 64]} />
      <meshStandardMaterial
        map={texture}
        roughness={0.72}
        metalness={0.04}
        emissive="#10284a"
        emissiveIntensity={0.28}
      />
    </mesh>
  );
}

export function EarthFallback() {
  return (
    <mesh name="earth-fallback">
      <sphereGeometry args={[EARTH_RADIUS, 48, 48]} />
      <meshStandardMaterial
        color={SCENE_COLORS.earthFallback}
        roughness={0.85}
        metalness={0.05}
      />
    </mesh>
  );
}

export function Earth() {
  return (
    <group name="earth-group">
      <TexturedEarthSphere />
      {/* Subtle atmospheric rim */}
      <mesh name="earth-atmosphere" scale={[1.04, 1.04, 1.04]}>
        <sphereGeometry args={[EARTH_RADIUS, 48, 48]} />
        <meshBasicMaterial
          color={SCENE_COLORS.earthAtmosphere}
          transparent
          opacity={0.22}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
