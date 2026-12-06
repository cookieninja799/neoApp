"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { createSeededPrng } from "@/lib/scene/values";
import {
  SCENE_COLORS,
  STARFIELD_SEED,
  STAR_COUNT,
  STAR_MAX_RADIUS,
  STAR_MIN_RADIUS,
  STAR_OPACITY,
  STAR_POINT_SIZE,
} from "./constants";

export function Starfield() {
  const geometry = useMemo(() => {
    const next = createSeededPrng(STARFIELD_SEED);
    const positions = new Float32Array(STAR_COUNT * 3);

    for (let i = 0; i < STAR_COUNT; i++) {
      const u = next() * 2 - 1;
      const theta = next() * Math.PI * 2;
      const radius =
        STAR_MIN_RADIUS + next() * (STAR_MAX_RADIUS - STAR_MIN_RADIUS);
      const radial = Math.sqrt(1 - u * u);

      positions[i * 3] = radius * radial * Math.cos(theta);
      positions[i * 3 + 1] = radius * u;
      positions[i * 3 + 2] = radius * radial * Math.sin(theta);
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

  return (
    <points name="starfield" geometry={geometry}>
      <pointsMaterial
        color={SCENE_COLORS.starfield}
        size={STAR_POINT_SIZE}
        sizeAttenuation
        transparent
        opacity={STAR_OPACITY}
        depthWrite={false}
      />
    </points>
  );
}
