"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import type { Neo } from "@/lib/neo/types";
import { markerSizePx, type NeoSpaceValue } from "@/lib/scene/space";
import {
  NEO_HALO_EXTRA_PX,
  NEO_MIN_PICK_PX,
  NEO_SELECTION_EXTRA_PX,
  NEO_SPIN_RATE_RAD_PER_SEC,
  SCENE_COLORS,
} from "./constants";
import { getDiscTexture, getRingTexture } from "./markerTextures";

/**
 * A NEO's true shape, at radius 1; the mesh's scale is the NEO's true radius in
 * Earth radii. Potentially hazardous NEOs get the faceted dodecahedron silhouette.
 */
function buildNeoGeometry(
  shapeScale: NeoSpaceValue["invented"]["shapeScale"],
  isPotentiallyHazardous: boolean,
): THREE.BufferGeometry {
  const base = isPotentiallyHazardous
    ? new THREE.DodecahedronGeometry(1, 0)
    : new THREE.IcosahedronGeometry(1, 1);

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
  space: NeoSpaceValue;
  isSelected: boolean;
  onSelect: (neo: Neo) => void;
}

/**
 * One NEO at its true distance (Miss distance times 60.336 Earth radii, along
 * its invented direction). Seen from far it is a marker of constant screen size
 * (4 to 10 CSS pixels, tagged `drawn`); the true mesh takes over once it is
 * bigger than the marker. A tap target of at least 24 CSS pixels surrounds it.
 */
export function NeoObject({
  neo,
  space,
  isSelected,
  onSelect,
}: NeoObjectProps) {
  const groupRef = useRef<THREE.Group>(null);
  const scratchWorld = useMemo(() => new THREE.Vector3(), []);
  const bodyRef = useRef<THREE.Mesh>(null);
  const markerRef = useRef<THREE.Sprite>(null);
  const haloRef = useRef<THREE.Sprite>(null);
  const selectionRef = useRef<THREE.Sprite>(null);
  const hitRef = useRef<THREE.Sprite>(null);
  const [hovered, setHovered] = useState(false);

  const { distance, radius, isPotentiallyHazardous, invented } = space;

  const position = useMemo(
    () =>
      new THREE.Vector3(
        invented.direction.x,
        invented.direction.y,
        invented.direction.z,
      )
        .normalize()
        .multiplyScalar(distance),
    [invented.direction, distance],
  );

  const spinAxis = useMemo(
    () =>
      new THREE.Vector3(
        invented.spinAxis.x,
        invented.spinAxis.y,
        invented.spinAxis.z,
      ).normalize(),
    [invented.spinAxis],
  );

  const geometry = useMemo(
    () => buildNeoGeometry(invented.shapeScale, isPotentiallyHazardous),
    [invented.shapeScale, isPotentiallyHazardous],
  );

  // The marker's size when the true size is far smaller (from far away).
  const baseMarkerPx = useMemo(
    () =>
      markerSizePx({
        trueRadius: radius,
        cameraDistance: 1e9,
        fovRad: Math.PI / 4,
        viewportHeightPx: 1000,
      }),
    [radius],
  );

  const discTexture = useMemo(() => getDiscTexture(), []);
  const ringTexture = useMemo(() => getRingTexture(), []);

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

  useFrame((state, delta) => {
    const camera = state.camera as THREE.PerspectiveCamera;
    const heightPx = state.size.height;
    const fovRad = (camera.fov * Math.PI) / 180;
    // World position, so a re-centered scene group (floating origin) still reads true.
    const worldPosition = groupRef.current
      ? groupRef.current.getWorldPosition(scratchWorld)
      : position;
    const cameraDistance = camera.position.distanceTo(worldPosition);

    const sizePx = markerSizePx({
      trueRadius: radius,
      cameraDistance,
      fovRad,
      viewportHeightPx: heightPx,
    });
    // The true mesh takes over once it is bigger than the marker.
    const showMesh = sizePx > baseMarkerPx;
    const markerPx = showMesh ? sizePx : baseMarkerPx;

    // A screen-space sprite of `px` CSS pixels across, at any distance.
    const pxToScale = (2 * Math.tan(fovRad / 2)) / Math.max(heightPx, 1);
    const place = (sprite: THREE.Sprite | null, px: number) => {
      if (!sprite) return;
      const s = px * pxToScale;
      sprite.scale.set(s, s, 1);
    };

    if (markerRef.current) {
      markerRef.current.visible = !showMesh;
      place(markerRef.current, markerPx);
    }
    place(haloRef.current, markerPx + NEO_HALO_EXTRA_PX);
    place(selectionRef.current, markerPx + NEO_SELECTION_EXTRA_PX);
    place(hitRef.current, Math.max(NEO_MIN_PICK_PX, markerPx));

    if (bodyRef.current) {
      bodyRef.current.visible = showMesh;
      if (showMesh) {
        bodyRef.current.rotateOnAxis(
          spinAxis,
          delta * NEO_SPIN_RATE_RAD_PER_SEC,
        );
      }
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

  const emissiveIntensity =
    (isSelected ? 0.65 : hovered ? 0.5 : 0.22) * invented.glow + 0.12;
  const markerColor = isPotentiallyHazardous
    ? SCENE_COLORS.neoHazardous
    : SCENE_COLORS.neoStandard;

  return (
    <group
      ref={groupRef}
      name={`neo-${neo.id}`}
      position={[position.x, position.y, position.z]}
    >
      {/* Tap target: at least 24 CSS pixels across, invisible, at any camera distance */}
      <sprite
        ref={hitRef}
        name={`neo-hit-${neo.id}`}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        <spriteMaterial
          sizeAttenuation={false}
          transparent
          opacity={0}
          depthWrite={false}
        />
      </sprite>

      {/* The marker (drawn): 4 to 10 CSS pixels, larger NEOs larger */}
      <sprite ref={markerRef} name={`neo-marker-${neo.id}`}>
        <spriteMaterial
          map={discTexture}
          color={markerColor}
          sizeAttenuation={false}
          transparent
          depthWrite={false}
        />
      </sprite>

      {/* The true mesh, at true radius, shown once it is bigger than the marker */}
      <mesh
        ref={bodyRef}
        name={`neo-body-${neo.id}`}
        geometry={geometry}
        scale={radius}
        visible={false}
      >
        <meshStandardMaterial
          color={markerColor}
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

      {/* Potentially hazardous: thin warm-gold ring around the marker, screen-space, calm, no pulse */}
      {isPotentiallyHazardous && (
        <sprite ref={haloRef} name={`neo-halo-${neo.id}`}>
          <spriteMaterial
            map={ringTexture}
            color={SCENE_COLORS.neoHazardousHalo}
            sizeAttenuation={false}
            transparent
            opacity={0.9}
            depthWrite={false}
          />
        </sprite>
      )}

      {/* Subtle selection or hover indicator ring */}
      {(isSelected || hovered) && (
        <sprite ref={selectionRef} name={`neo-selected-${neo.id}`}>
          <spriteMaterial
            map={ringTexture}
            color={SCENE_COLORS.neoSelectedRing}
            sizeAttenuation={false}
            transparent
            opacity={isSelected ? 0.92 : 0.45}
            depthWrite={false}
          />
        </sprite>
      )}
    </group>
  );
}
