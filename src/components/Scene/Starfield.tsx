"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  generateStarField,
  resolveSkyTint,
  starCountFor,
  type SkyTintInput,
} from "@/lib/scene/sky";
import { useSceneTier } from "@/lib/scene/useSceneTier";
import { ART_SKY_RADIUS, ART_STARFIELD_SEED } from "./artConstants";
import { STARS_FRAGMENT, STARS_VERTEX } from "./earthShaders";

export interface StarfieldProps {
  /** Sky tint hook (scene-rebuild 17). Omit it for today's colors. */
  tint?: SkyTintInput;
}

/**
 * The sky. Stars sit on a shell that follows the camera and are drawn first
 * with depth testing off, so the shell's radius does not matter to the depth
 * buffer and no star can sit inside the Moon's orbit. Phones get a lighter
 * field. Stars have a few brightness and color classes and a faint band.
 */
export function Starfield({ tint }: StarfieldProps = {}) {
  const groupRef = useRef<THREE.Group>(null);
  const { phone } = useSceneTier();
  const get = useThree((state) => state.get);
  const dpr = useThree((state) => state.viewport.dpr);

  const geometry = useMemo(() => {
    const field = generateStarField(
      ART_STARFIELD_SEED,
      starCountFor(phone),
      ART_SKY_RADIUS
    );
    const buffer = new THREE.BufferGeometry();
    buffer.setAttribute("position", new THREE.BufferAttribute(field.positions, 3));
    buffer.setAttribute("aColor", new THREE.BufferAttribute(field.colors, 3));
    buffer.setAttribute("aSize", new THREE.BufferAttribute(field.sizes, 1));
    return buffer;
  }, [phone]);

  const uniforms = useMemo(() => ({ uPixelRatio: { value: dpr } }), [dpr]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  // Only a tint changes the background; with none, the canvas's own color stays.
  const skyColor = tint?.sky ? resolveSkyTint(tint).sky : null;
  useEffect(() => {
    if (!skyColor) return;
    const target = get().scene;
    const previous = target.background;
    target.background = new THREE.Color(skyColor);
    return () => {
      target.background = previous;
    };
  }, [get, skyColor]);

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
        <shaderMaterial
          vertexShader={STARS_VERTEX}
          fragmentShader={STARS_FRAGMENT}
          uniforms={uniforms}
          transparent
          depthTest={false}
          depthWrite={false}
        />
      </points>
    </group>
  );
}
