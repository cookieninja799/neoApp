"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type Ref,
} from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { NeoInventedValues } from "@/lib/scene/space";
import { sceneStore } from "@/lib/scene/sceneState";
import { SCENE_COLORS } from "./constants";
import { buildRockGeometry } from "./rockGeometry";

/** Drawn, not data: matte rocky surface tuning (prototype C's HeroAsteroid). */
const ROCK_ROUGHNESS = 0.94;
const ROCK_METALNESS = 0.07;

/** Shared empty placeholder geometry while a rock has never been shown yet. */
const EMPTY_GEOMETRY = new THREE.BufferGeometry();

function subscribeNeoView(listener: () => void): () => void {
  return sceneStore.subscribe(listener);
}
const getNeoViewTarget = () => sceneStore.getState().neoViewTarget;
const getNoNeoViewTarget = () => null;

export interface RockyNeoProps {
  id: string;
  /** The NEO's true radius, in Earth radii (the mesh's scale). */
  radius: number;
  invented: Pick<NeoInventedValues, "shapeSeed" | "shapeScale" | "glow">;
  isPotentiallyHazardous: boolean;
  /** Phone tier: a lower-face-count cratered rock. */
  phone: boolean;
  /** 0 to 1 emphasis from selection or hover. */
  emphasis: number;
  ref?: Ref<THREE.Mesh>;
}

/**
 * A NEO's true mesh: a smooth-shaded, cratered rock sculpted from a stable hash
 * of its id, at its true radius. The shape, craters and colors are invented
 * (drawn); only the size is true. Built lazily on first need (when targeted by
 * a NEO view or when the mesh becomes visible) and kept once built so leaving
 * a view never blanks or rebuilds the rock. Subscribes only to `neoViewTarget`
 * so track travel does not re-render rocks each frame. At a NEO view there is
 * no emissive floor so the shadow side goes dark under sunlight.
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
  const neoViewTarget = useSyncExternalStore(
    subscribeNeoView,
    getNeoViewTarget,
    getNoNeoViewTarget,
  );
  const inNeoView = neoViewTarget !== null;
  const isTarget = neoViewTarget === id;
  const [activated, setActivated] = useState(isTarget);
  const meshRef = useRef<THREE.Mesh | null>(null);

  // Latch `activated` on first target so leaving the view (Back / Next NEO)
  // keeps the built geometry instead of blanking and rebuilding a frame later.
  if (isTarget && !activated) {
    setActivated(true);
  }

  const shouldBuild = activated || isTarget;

  const setRefs = useCallback(
    (node: THREE.Mesh | null) => {
      meshRef.current = node;
      if (typeof ref === "function") {
        ref(node);
      } else if (ref) {
        (ref as { current: THREE.Mesh | null }).current = node;
      }
    },
    [ref],
  );

  // If the camera ever approaches a NEO outside a NEO view and NeoObject makes
  // the mesh visible, trigger the lazy build on that frame.
  useFrame(() => {
    if (!shouldBuild && meshRef.current?.visible) {
      setActivated(true);
    }
  });

  const builtGeometry = useMemo(
    () =>
      shouldBuild
        ? buildRockGeometry({
            shapeSeed: invented.shapeSeed,
            shapeScale: invented.shapeScale,
            isPotentiallyHazardous,
            phone,
          })
        : null,
    [
      shouldBuild,
      invented.shapeSeed,
      invented.shapeScale,
      isPotentiallyHazardous,
      phone,
    ],
  );

  useEffect(() => {
    if (!builtGeometry) return;
    return () => {
      builtGeometry.dispose();
    };
  }, [builtGeometry]);

  // No emissive floor in a NEO view so the shadow side reads dark under hard sunlight.
  const emissiveIntensity = inNeoView
    ? 0
    : (0.08 + emphasis * 0.2) * invented.glow;

  return (
    <mesh
      ref={setRefs}
      name={`neo-body-${id}`}
      geometry={builtGeometry ?? EMPTY_GEOMETRY}
      scale={radius}
      visible={false}
    >
      <meshStandardMaterial
        vertexColors
        emissive={
          isPotentiallyHazardous
            ? SCENE_COLORS.neoHazardousEmissive
            : SCENE_COLORS.neoStandardEmissive
        }
        emissiveIntensity={emissiveIntensity}
        roughness={ROCK_ROUGHNESS}
        metalness={ROCK_METALNESS}
      />
    </mesh>
  );
}
