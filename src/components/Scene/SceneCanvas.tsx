"use client";

import {
  type ComponentRef,
  type RefObject,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { Neo } from "@/lib/neo/types";
import { mapNeosToSpace, TRUE_LAYOUT } from "@/lib/scene/space";
import {
  AMBIENT_LIGHT_INTENSITY,
  CAMERA_FAR,
  CAMERA_FOV,
  CAMERA_NEAR,
  FILL_LIGHT_INTENSITY,
  HEMISPHERE_LIGHT_INTENSITY,
  INITIAL_CAMERA_POSITION,
  KEY_LIGHT_INTENSITY,
  MIN_CAMERA_DISTANCE,
  SCENE_COLORS,
} from "./constants";
import { DistanceModeLayer } from "./DistanceModeLayer";
import { Earth, EarthFallback } from "./Earth";
import { EarthPip } from "./EarthPip";
import { EffectsLayer } from "./EffectsLayer";
import { MoonOrbitRing } from "./MoonOrbitRing";
import { NeoObject } from "./NeoObject";
import { NeoViewLayer } from "./NeoViewLayer";
import { RulerLayer } from "./RulerLayer";
import { sceneFraming } from "./sceneFraming";
import { Starfield } from "./Starfield";
import { TrackLayer } from "./TrackLayer";

export interface SceneCanvasProps {
  neos: readonly Neo[];
  selectedNeoId: string | null;
  onSelectNeo: (neo: Neo) => void;
  onClearSelection: () => void;
}

/**
 * Development only: `?fixture=far` or `?fixture=close` draws the committed
 * fixture days from `space.fixtures.ts` in place of the real day, for the
 * runtime check. In a production build the branch is dead code and nothing is
 * loaded.
 */
function useDevFixtureNeos(neos: readonly Neo[]): readonly Neo[] {
  const [fixture, setFixture] = useState<readonly Neo[] | null>(null);

  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    const which = new URLSearchParams(window.location.search).get("fixture");
    if (which !== "far" && which !== "close") return;
    let cancelled = false;
    void import("@/lib/scene/space.fixtures").then((mod) => {
      if (!cancelled) {
        setFixture(which === "far" ? mod.FAR_DAY : mod.CLOSE_PASS_DAY);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return fixture ?? neos;
}

/**
 * Frames every NEO of the day and the Moon's orbit once per day of data, and
 * keeps the zoom limits right. A resize does not move the visitor's camera.
 * The camera track (ticket 05) replaces this.
 */
function CameraFitter({
  neoDistances,
  controlsRef,
}: {
  neoDistances: readonly number[];
  controlsRef: RefObject<ComponentRef<typeof OrbitControls> | null>;
}) {
  const get = useThree((state) => state.get);
  const size = useThree((state) => state.size);
  const fittedForRef = useRef<readonly number[] | null>(null);

  useEffect(() => {
    if (size.width <= 0 || size.height <= 0) return;

    const framing = sceneFraming({
      aspect: size.width / size.height,
      fovDeg: CAMERA_FOV,
      neoDistances,
    });

    const { camera } = get();
    if (fittedForRef.current !== neoDistances) {
      fittedForRef.current = neoDistances;
      camera.position.set(
        framing.position[0],
        framing.position[1],
        framing.position[2]
      );
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
    }

    const controls = controlsRef.current;
    if (controls) {
      controls.minDistance = framing.minDistance;
      controls.maxDistance = Math.max(
        framing.maxDistance,
        camera.position.length()
      );
      controls.update();
    }
  }, [controlsRef, get, neoDistances, size.height, size.width]);

  return null;
}

/** Development only: expose the camera and controls for the runtime check. */
function DevHandle({
  controlsRef,
}: {
  controlsRef: RefObject<ComponentRef<typeof OrbitControls> | null>;
}) {
  const get = useThree((state) => state.get);
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    const w = window as unknown as { __scene?: unknown };
    w.__scene = { get, controlsRef };
    return () => {
      delete w.__scene;
    };
  }, [get, controlsRef]);
  return null;
}

export default function SceneCanvas({
  neos: dayNeos,
  selectedNeoId,
  onSelectNeo,
  onClearSelection,
}: SceneCanvasProps) {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls> | null>(null);
  const neos = useDevFixtureNeos(dayNeos);

  const neosById = useMemo(() => {
    const map = new Map<string, Neo>();
    for (const neo of neos) {
      map.set(neo.id, neo);
    }
    return map;
  }, [neos]);

  const spaceValues = useMemo(
    () => mapNeosToSpace(neos, TRUE_LAYOUT),
    [neos]
  );
  const neoDistances = useMemo(
    () => spaceValues.map((value) => value.distance),
    [spaceValues]
  );

  return (
    <Canvas
      camera={{
        position: INITIAL_CAMERA_POSITION,
        fov: CAMERA_FOV,
        near: CAMERA_NEAR,
        far: CAMERA_FAR,
      }}
      gl={{ logarithmicDepthBuffer: true, antialias: true }}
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
      <EarthPip />

      <MoonOrbitRing />

      <group name="neos-group">
        {spaceValues.map((space) => {
          const neo = neosById.get(space.id);
          if (!neo) return null;
          return (
            <NeoObject
              key={space.id}
              neo={neo}
              space={space}
              isSelected={selectedNeoId === space.id}
              onSelect={onSelectNeo}
            />
          );
        })}
      </group>

      {/* Layers later tickets fill; each is its own file and draws nothing yet. */}
      <EffectsLayer />
      <RulerLayer />
      <NeoViewLayer />
      <TrackLayer />
      <DistanceModeLayer />

      <CameraFitter neoDistances={neoDistances} controlsRef={controlsRef} />
      <DevHandle controlsRef={controlsRef} />

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        minDistance={MIN_CAMERA_DISTANCE}
      />
    </Canvas>
  );
}
