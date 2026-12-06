"use client";

import { Suspense, useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { Neo } from "@/lib/neo/types";
import { mapNeosToSceneValues } from "@/lib/scene/values";
import {
  CAMERA_FOV,
  DEFAULT_CAMERA_POSITION,
  MAX_CAMERA_DISTANCE,
  MIN_CAMERA_DISTANCE,
  SCENE_COLORS,
} from "./constants";
import { Earth, EarthFallback } from "./Earth";
import { MoonOrbitRing } from "./MoonOrbitRing";
import { NeoObject } from "./NeoObject";
import { Starfield } from "./Starfield";

export interface SceneCanvasProps {
  neos: readonly Neo[];
  selectedNeoId: string | null;
  onSelectNeo: (neo: Neo) => void;
  onClearSelection: () => void;
}

export default function SceneCanvas({
  neos,
  selectedNeoId,
  onSelectNeo,
  onClearSelection,
}: SceneCanvasProps) {
  const neosById = useMemo(() => {
    const map = new Map<string, Neo>();
    for (const neo of neos) {
      map.set(neo.id, neo);
    }
    return map;
  }, [neos]);

  const sceneValues = useMemo(() => mapNeosToSceneValues(neos), [neos]);

  return (
    <Canvas
      camera={{
        position: DEFAULT_CAMERA_POSITION,
        fov: CAMERA_FOV,
        near: 0.1,
        far: 400,
      }}
      dpr={[1, 2]}
      onPointerMissed={() => onClearSelection()}
      className="h-full w-full"
    >
      <color attach="background" args={[SCENE_COLORS.background]} />

      <ambientLight intensity={1.05} color="#d4e4f7" />
      <hemisphereLight args={["#c8def7", "#233554", 0.75]} />
      <directionalLight
        position={[16, 12, 26]}
        intensity={2.6}
        color="#fff8ee"
      />
      <directionalLight
        position={[-18, -10, -16]}
        intensity={0.65}
        color="#9fc2f2"
      />

      <Starfield />

      <Suspense fallback={<EarthFallback />}>
        <Earth />
      </Suspense>

      <MoonOrbitRing />

      <group name="neos-group">
        {sceneValues.map((sceneValue) => {
          const neo = neosById.get(sceneValue.id);
          if (!neo) return null;
          return (
            <NeoObject
              key={sceneValue.id}
              neo={neo}
              sceneValue={sceneValue}
              isSelected={selectedNeoId === sceneValue.id}
              onSelect={onSelectNeo}
            />
          );
        })}
      </group>

      <OrbitControls
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        minDistance={MIN_CAMERA_DISTANCE}
        maxDistance={MAX_CAMERA_DISTANCE}
      />
    </Canvas>
  );
}
