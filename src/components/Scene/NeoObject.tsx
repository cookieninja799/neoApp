"use client";

import { scenePicks } from "@/lib/scene/scenePicks";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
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
import { nearestOnScreen, type ScreenCandidate } from "@/lib/scene/nearestPick";
import { autoMotionDelta } from "@/lib/scene/tier";
import { useSceneTier } from "@/lib/scene/useSceneTier";
import { getDiscTexture, getRingTexture } from "./markerTextures";
import { NeoTrail } from "./NeoTrail";
import { RockyNeo } from "./RockyNeo";
import { trailDirection } from "./trailGeometry";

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
/**
 * A press on a NEO's hit area: the Scene's pick. `pick` may name another NEO whose area overlaps
 * this one (the one drawn under the finger); the chosen NEO is recorded (`scenePicks`), so the
 * label layer names it for the tap, the one whose panel this opens; then it is selected.
 */
export function neoClickHandler<
  E extends Pick<ThreeEvent<MouseEvent>, "stopPropagation" | "nativeEvent">,
>(neo: Neo, onSelect: (neo: Neo) => void, pick: (event: E) => Neo | null = () => null) {
  return (event: E) => {
    event.stopPropagation();
    const chosen = pick(event) ?? neo;
    const native = event.nativeEvent as MouseEvent & { pointerType?: string };
    scenePicks.record(chosen.id, native.pointerType);
    onSelect(chosen);
  };
}

/** A NEO's hit sprite's name and userData: the NEO it carries is how a click finds it. */
export function neoHitProps(neo: Neo): { name: string; userData: { neo: Neo } } {
  return { name: `neo-hit-${neo.id}`, userData: { neo } };
}

/**
 * Of the NEO hit areas under a click, the NEO drawn nearest the pointer (`nearestOnScreen`).
 * Overlapping hit areas all lie on the ray; R3F hands the click to the one nearest the camera,
 * and this passes it on to the one under the finger. A hit object is a NEO's when it carries
 * one in userData (`neoHitProps`); any other object on the ray is skipped.
 */
export function neoUnderPointer(
  event: Pick<ThreeEvent<MouseEvent>, "intersections" | "pointer" | "camera">,
  size: { width: number; height: number },
): Neo | null {
  const seen = new Set<THREE.Object3D>();
  const scratch = new THREE.Vector3();
  const candidates: ScreenCandidate<Neo>[] = [];
  for (const hit of event.intersections) {
    const object = hit.object;
    if (seen.has(object)) continue;
    seen.add(object);
    const candidate = (object.userData as { neo?: Neo }).neo;
    if (!candidate) continue;
    const ndc = object.getWorldPosition(scratch).project(event.camera);
    candidates.push({
      item: candidate,
      x: ((ndc.x + 1) / 2) * size.width,
      y: ((1 - ndc.y) / 2) * size.height,
    });
  }
  return nearestOnScreen(candidates, {
    x: ((event.pointer.x + 1) / 2) * size.width,
    y: ((1 - event.pointer.y) / 2) * size.height,
  });
}

/** The click on a NEO's hit sprite: selects the NEO drawn under the pointer (`neoUnderPointer`). */
export function neoHitClickHandler(
  neo: Neo,
  onSelect: (neo: Neo) => void,
  size: { width: number; height: number },
) {
  return neoClickHandler(neo, onSelect, (event: ThreeEvent<MouseEvent>) =>
    neoUnderPointer(event, size),
  );
}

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

  const tier = useSceneTier();
  const size = useThree((state) => state.size);
  const motion = useMemo(
    () => trailDirection(invented.shapeSeed, invented.direction),
    [invented.shapeSeed, invented.direction],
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
          autoMotionDelta(tier, delta) * NEO_SPIN_RATE_RAD_PER_SEC,
        );
      }
    }
  });

  const handleClick = neoHitClickHandler(neo, onSelect, size);

  const handlePointerOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    setHovered(true);
  };

  const handlePointerOut = () => {
    setHovered(false);
  };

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
        {...neoHitProps(neo)}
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

      {/* The true mesh, a rock at true radius, shown once it is bigger than the marker */}
      <RockyNeo
        ref={bodyRef}
        id={neo.id}
        radius={radius}
        invented={invented}
        isPotentiallyHazardous={isPotentiallyHazardous}
        phone={tier.phone}
        emphasis={isSelected ? 1 : hovered ? 0.65 : 0}
      />

      {/* The trail (drawn): short, soft, fixed screen length, not pickable */}
      <NeoTrail
        id={neo.id}
        relativeSpeedKmPerSec={neo.relativeSpeedKmPerSec}
        direction={motion}
        fade={!tier.phone && !tier.reducedMotion}
      />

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
