"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import { EARTH_RADIUS } from "@/lib/scene/values";
import { autoMotionDelta } from "@/lib/scene/tier";
import { useSceneTier } from "@/lib/scene/useSceneTier";
import { resolveSkyTint, type SkyTintInput } from "@/lib/scene/sky";
import { EARTH_ATMOSPHERE_SCALE } from "./artConstants";
import {
  EARTH_ROTATION_RAD_PER_SEC,
  EARTH_TEXTURE_PATH,
  SCENE_COLORS,
} from "./constants";
import {
  ATMOSPHERE_FRAGMENT,
  ATMOSPHERE_VERTEX,
  EARTH_FRAGMENT,
  EARTH_VERTEX,
  SUN_DIRECTION,
} from "./earthShaders";

export interface EarthProps {
  /** Sky tint hook (scene-rebuild 17): tints the atmosphere's rim. Omit for today's colors. */
  tint?: SkyTintInput;
}

function useSharedUniforms(tint: SkyTintInput) {
  const rim = resolveSkyTint(tint).rim;
  const uniforms = useMemo(
    () => ({
      uSunDir: { value: new THREE.Vector3(...SUN_DIRECTION).normalize() },
      uRimColor: { value: new THREE.Color() },
    }),
    []
  );
  uniforms.uRimColor.value.set(rim);
  return uniforms;
}

function TexturedEarthSphere({ uniforms }: { uniforms: ReturnType<typeof useSharedUniforms> }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const tier = useSceneTier();
  const texture = useTexture(EARTH_TEXTURE_PATH, (loaded) => {
    const map = loaded as THREE.Texture;
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
  });

  const earthUniforms = useMemo(
    () => ({ ...uniforms, uDayMap: { value: texture } }),
    [uniforms, texture]
  );

  useFrame((_, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y +=
        autoMotionDelta(tier, delta) * EARTH_ROTATION_RAD_PER_SEC;
    }
  });

  return (
    <mesh ref={meshRef} name="earth">
      <sphereGeometry args={[EARTH_RADIUS, 64, 64]} />
      <shaderMaterial
        vertexShader={EARTH_VERTEX}
        fragmentShader={EARTH_FRAGMENT}
        uniforms={earthUniforms}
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

export function Earth({ tint }: EarthProps = {}) {
  const uniforms = useSharedUniforms(tint);

  return (
    <group name="earth-group">
      <TexturedEarthSphere uniforms={uniforms} />
      {/* Atmosphere: a thin rim glow on the back faces of a slightly larger sphere. */}
      <mesh
        name="earth-atmosphere"
        scale={[
          EARTH_ATMOSPHERE_SCALE,
          EARTH_ATMOSPHERE_SCALE,
          EARTH_ATMOSPHERE_SCALE,
        ]}
      >
        <sphereGeometry args={[EARTH_RADIUS, 48, 48]} />
        <shaderMaterial
          vertexShader={ATMOSPHERE_VERTEX}
          fragmentShader={ATMOSPHERE_FRAGMENT}
          uniforms={uniforms}
          transparent
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
