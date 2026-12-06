"use client";

import {
  type ComponentRef,
  type RefObject,
  Suspense,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { Neo } from "@/lib/neo/types";
import { mapNeosToSceneValues } from "@/lib/scene/values";
import { computeFittedCamera, computeSceneFitRadius } from "./cameraFit";
import {
  AMBIENT_LIGHT_INTENSITY,
  CAMERA_FAR,
  CAMERA_FOV,
  DEFAULT_CAMERA_POSITION,
  FILL_LIGHT_INTENSITY,
  HEMISPHERE_LIGHT_INTENSITY,
  KEY_LIGHT_INTENSITY,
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

function CameraFitter({
  fitRadius,
  controlsRef,
}: {
  fitRadius: number;
  controlsRef: RefObject<ComponentRef<typeof OrbitControls> | null>;
}) {
  const get = useThree((state) => state.get);
  const size = useThree((state) => state.size);

  useEffect(() => {
    if (size.width <= 0 || size.height <= 0) return;

    const fitted = computeFittedCamera({
      aspect: size.width / size.height,
      fovDeg: CAMERA_FOV,
      fitRadius,
    });

    const { camera } = get();
    camera.position.set(
      fitted.position[0],
      fitted.position[1],
      fitted.position[2]
    );
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();

    const controls = controlsRef.current;
    if (controls) {
      controls.maxDistance = fitted.maxDistance;
      controls.update();
    }
  }, [controlsRef, fitRadius, get, size.height, size.width]);

  return null;
}

export default function SceneCanvas({
  neos,
  selectedNeoId,
  onSelectNeo,
  onClearSelection,
}: SceneCanvasProps) {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls> | null>(null);

  const neosById = useMemo(() => {
    const map = new Map<string, Neo>();
    for (const neo of neos) {
      map.set(neo.id, neo);
    }
    return map;
  }, [neos]);

  const sceneValues = useMemo(() => mapNeosToSceneValues(neos), [neos]);
  const fitRadius = useMemo(
    () => computeSceneFitRadius(sceneValues),
    [sceneValues]
  );

  return (
    <Canvas
      camera={{
        position: DEFAULT_CAMERA_POSITION,
        fov: CAMERA_FOV,
        near: 0.1,
        far: CAMERA_FAR,
      }}
      dpr={[1, 2]}
      onPointerMissed={() => onClearSelection()}
      className="h-full w-full"
    >
      <color attach="background" args={[SCENE_COLORS.background]} />

      <ambientLight intensity={AMBIENT_LIGHT_INTENSITY} color="#d4e4f7" />
      <hemisphereLight
        args={["#c8def7", "#233554", HEMISPHERE_LIGHT_INTENSITY]}
      />
      <directionalLight
        position={[16, 12, 26]}
        intensity={KEY_LIGHT_INTENSITY}
        color="#fff8ee"
      />
      <directionalLight
        position={[-18, -10, -16]}
        intensity={FILL_LIGHT_INTENSITY}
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

      <CameraFitter fitRadius={fitRadius} controlsRef={controlsRef} />

      <OrbitControls
        ref={controlsRef}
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
