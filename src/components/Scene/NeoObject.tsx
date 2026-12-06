"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import type { Neo } from "@/lib/neo/types";
import type { NeoInventedValues, NeoSceneValue } from "@/lib/scene/values";
import {
  NEO_HALO_RADIUS_MULTIPLIER,
  NEO_MIN_PICK_RADIUS,
  NEO_SELECTION_RING_MULTIPLIER,
  NEO_SPEED_SCALE_RAD_PER_SEC,
  SCENE_COLORS,
} from "./constants";

/**
 * Builds an orthonormal basis (u, v) for the NEO's circular path at `distance`,
 * using the deterministic direction and orbitPlaneRoll from `src/lib/scene/values.ts`.
 */
function buildOrbitBasis(invented: NeoInventedValues): {
  u: THREE.Vector3;
  v: THREE.Vector3;
  spinAxis: THREE.Vector3;
  haloTilt: THREE.Euler;
} {
  const { direction, orbitPlaneRoll, spinAxis: rawSpinAxis, haloTilt: rawTilt } =
    invented;
  const u = new THREE.Vector3(direction.x, direction.y, direction.z).normalize();

  const ref =
    Math.abs(u.y) < 0.9
      ? new THREE.Vector3(0, 1, 0)
      : new THREE.Vector3(1, 0, 0);

  const tangentA = new THREE.Vector3().crossVectors(ref, u).normalize();
  const tangentB = new THREE.Vector3().crossVectors(u, tangentA).normalize();

  const v = tangentA
    .clone()
    .multiplyScalar(Math.cos(orbitPlaneRoll))
    .add(tangentB.clone().multiplyScalar(Math.sin(orbitPlaneRoll)))
    .normalize();

  const spinAxis = new THREE.Vector3(
    rawSpinAxis.x,
    rawSpinAxis.y,
    rawSpinAxis.z,
  ).normalize();

  const haloTilt = new THREE.Euler(rawTilt.x, rawTilt.y, rawTilt.z);

  return { u, v, spinAxis, haloTilt };
}

/**
 * Creates rocky geometry for a NEO using its exact data-driven `size` and the
 * deterministic per-axis `shapeScale` from `src/lib/scene/values.ts`.
 * Potentially hazardous NEOs use an angular faceted dodecahedron silhouette;
 * other NEOs use a softer irregular icosahedron.
 */
function buildNeoGeometry(
  size: number,
  shapeScale: NeoInventedValues["shapeScale"],
  isPotentiallyHazardous: boolean,
): THREE.BufferGeometry {
  const base = isPotentiallyHazardous
    ? new THREE.DodecahedronGeometry(size, 0)
    : new THREE.IcosahedronGeometry(size, 1);

  const position = base.attributes.position;
  for (let i = 0; i < position.count; i++) {
    position.setXYZ(
      i,
      position.getX(i) * shapeScale.x,
      position.getY(i) * shapeScale.y,
      position.getZ(i) * shapeScale.z,
    );
  }

  base.computeVertexNormals();
  return base;
}

export interface NeoObjectProps {
  neo: Neo;
  sceneValue: NeoSceneValue;
  isSelected: boolean;
  onSelect: (neo: Neo) => void;
}

export function NeoObject({
  neo,
  sceneValue,
  isSelected,
  onSelect,
}: NeoObjectProps) {
  const groupRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Mesh>(null);
  const angleRef = useRef(0);
  const [hovered, setHovered] = useState(false);

  const { size, speed, distance, isPotentiallyHazardous, invented } =
    sceneValue;

  const basis = useMemo(() => buildOrbitBasis(invented), [invented]);

  const geometry = useMemo(
    () => buildNeoGeometry(size, invented.shapeScale, isPotentiallyHazardous),
    [size, invented.shapeScale, isPotentiallyHazardous],
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useEffect(() => {
    if (!hovered) return;
    const prev = document.body.style.cursor;
    document.body.style.cursor = "pointer";
    return () => {
      document.body.style.cursor = prev;
    };
  }, [hovered]);

  useFrame((_, delta) => {
    angleRef.current += delta * speed * NEO_SPEED_SCALE_RAD_PER_SEC;
    const cos = Math.cos(angleRef.current);
    const sin = Math.sin(angleRef.current);

    if (groupRef.current) {
      groupRef.current.position.set(
        (basis.u.x * cos + basis.v.x * sin) * distance,
        (basis.u.y * cos + basis.v.y * sin) * distance,
        (basis.u.z * cos + basis.v.z * sin) * distance,
      );
    }

    if (bodyRef.current) {
      bodyRef.current.rotateOnAxis(basis.spinAxis, delta * (0.3 + speed * 0.5));
    }
  });

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onSelect(neo);
  };

  const handlePointerOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    setHovered(true);
  };

  const handlePointerOut = () => {
    setHovered(false);
  };

  const pickRadius = Math.max(size * 1.9, NEO_MIN_PICK_RADIUS);
  const emissiveIntensity =
    (isSelected ? 0.65 : hovered ? 0.5 : 0.22) * invented.glow + 0.12;

  return (
    <group
      ref={groupRef}
      name={`neo-${neo.id}`}
      position={[
        basis.u.x * distance,
        basis.u.y * distance,
        basis.u.z * distance,
      ]}
    >
      {/* Invisible hit target so smaller NEOs remain easy to tap or click */}
      <mesh
        name={`neo-hit-${neo.id}`}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        <sphereGeometry args={[pickRadius, 12, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Visible NEO body */}
      <mesh ref={bodyRef} geometry={geometry}>
        <meshStandardMaterial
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
          roughness={isPotentiallyHazardous ? 0.55 : 0.72}
          metalness={isPotentiallyHazardous ? 0.25 : 0.12}
          flatShading
        />
      </mesh>

      {/* Potentially hazardous: thin warm-gold halo ring (calm, non-pulsing) */}
      {isPotentiallyHazardous && (
        <mesh name={`neo-halo-${neo.id}`} rotation={basis.haloTilt}>
          <torusGeometry
            args={[
              size * NEO_HALO_RADIUS_MULTIPLIER,
              Math.max(0.022, size * 0.11),
              12,
              48,
            ]}
          />
          <meshBasicMaterial
            color={SCENE_COLORS.neoHazardousHalo}
            transparent
            opacity={0.85}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Subtle selection or hover indicator ring */}
      {(isSelected || hovered) && (
        <mesh name={`neo-selected-${neo.id}`} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry
            args={[
              size * NEO_SELECTION_RING_MULTIPLIER,
              Math.max(0.02, size * 0.085),
              10,
              48,
            ]}
          />
          <meshBasicMaterial
            color={SCENE_COLORS.neoSelectedRing}
            transparent
            opacity={isSelected ? 0.92 : 0.45}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
}
