"use client";

import { useEffect, useMemo, type Ref } from "react";
import type * as THREE from "three";
import type { NeoInventedValues } from "@/lib/scene/space";
import { SCENE_COLORS } from "./constants";
import { buildRockGeometry } from "./rockGeometry";

export interface RockyNeoProps {
  id: string;
  /** The NEO's true radius, in Earth radii (the mesh's scale). */
  radius: number;
  invented: Pick<NeoInventedValues, "shapeSeed" | "shapeScale" | "glow">;
  isPotentiallyHazardous: boolean;
  /** Phone tier: a low-subdivision rock. */
  phone: boolean;
  /** 0 to 1 emphasis from selection or hover. */
  emphasis: number;
  ref?: Ref<THREE.Mesh>;
}

/**
 * A NEO's true mesh: a faceted rock sculpted from a stable hash of its id,
 * at its true radius. The shape is invented (drawn); only the size is true.
 * Hidden by its parent until it is bigger than the marker.
 */
export function RockyNeo({
  id,
  radius,
  invented,
  isPotentiallyHazardous,
  phone,
  emphasis,
  ref,
}: RockyNeoProps) {
  const geometry = useMemo(
    () =>
      buildRockGeometry({
        shapeSeed: invented.shapeSeed,
        shapeScale: invented.shapeScale,
        isPotentiallyHazardous,
        phone,
      }),
    [invented.shapeSeed, invented.shapeScale, isPotentiallyHazardous, phone],
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  const emissiveIntensity = (0.22 + emphasis * 0.43) * invented.glow + 0.12;

  return (
    <mesh
      ref={ref}
      name={`neo-body-${id}`}
      geometry={geometry}
      scale={radius}
      visible={false}
    >
      <meshStandardMaterial
        vertexColors
        color={
          isPotentiallyHazardous
            ? SCENE_COLORS.neoHazardous
            : SCENE_COLORS.neoStandard
        }
        emissive={
          isPotentiallyHazardous
            ? SCENE_COLORS.neoHazardousEmissive
            : SCENE_COLORS.neoStandardEmissive
        }
        emissiveIntensity={emissiveIntensity}
        roughness={isPotentiallyHazardous ? 0.7 : 0.9}
        metalness={0.08}
        flatShading
      />
    </mesh>
  );
}
