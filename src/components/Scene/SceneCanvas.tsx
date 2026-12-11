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
import { subscribeDemandFrames } from "@/lib/scene/demandFrames";
import { rulerController } from "@/lib/scene/rulerController";
import { sceneStore, type ClosestNeo } from "@/lib/scene/sceneState";
import { mapNeosToSpace, TRUE_LAYOUT } from "@/lib/scene/space";
import { tourController } from "@/lib/scene/tourController";
import { useSceneTier } from "@/lib/scene/useSceneTier";
import {
  CAMERA_FAR,
  CAMERA_FOV,
  CAMERA_NEAR,
  INITIAL_CAMERA_POSITION,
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
import { SceneLabels } from "./SceneLabels";
import { SceneLights } from "./SceneLights";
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
function useDevFixtureNeos(neos: readonly Neo[]): {
  neos: readonly Neo[];
  /** A fixture day was asked for and has not loaded yet: the camera waits for it. */
  pending: boolean;
} {
  const [fixture, setFixture] = useState<readonly Neo[] | null>(null);
  const [wanted] = useState(() => {
    if (process.env.NODE_ENV === "production") return false;
    const which = new URLSearchParams(window.location.search).get("fixture");
    return which === "far" || which === "close";
  });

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

  return { neos: fixture ?? neos, pending: wanted && fixture === null };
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

/**
 * Under `frameloop="demand"`, draws a frame whenever a Scene store changes
 * (track position, NEO view, distance mode, the light ruler, the tour), and
 * once when demand starts, so the Scene is drawn as it stands.
 */
function DemandFrames({ demand }: { demand: boolean }) {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    if (!demand) return;
    return subscribeDemandFrames(
      [sceneStore, rulerController, tourController],
      () => invalidate(),
    );
  }, [demand, invalidate]);
  return null;
}

export default function SceneCanvas({
  neos: dayNeos,
  selectedNeoId,
  onSelectNeo,
  onClearSelection,
}: SceneCanvasProps) {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls> | null>(null);
  const { neos, pending: fixturePending } = useDevFixtureNeos(dayNeos);
  const tier = useSceneTier();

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
  const closest = useMemo<ClosestNeo | null>(() => {
    const first = spaceValues[0];
    const neo = first ? neosById.get(first.id) : undefined;
    return neo
      ? { name: neo.name, lunarDistances: neo.missDistanceLunar }
      : null;
  }, [spaceValues, neosById]);

  return (
    <Canvas
      camera={{
        position: INITIAL_CAMERA_POSITION,
        fov: CAMERA_FOV,
        near: CAMERA_NEAR,
        far: CAMERA_FAR,
      }}
      gl={{ logarithmicDepthBuffer: true, antialias: true }}
      // 1.5 on the phone tier, 2 on desktop (scene-rebuild 12).
      dpr={[1, tier.dprCap]}
      // "demand" under reduced motion: a frame is drawn only when asked
      // (a drag, a prop change, or a store change through `DemandFrames`).
      frameloop={tier.frameloop}
      onPointerMissed={() => onClearSelection()}
      className="h-full w-full"
    >
      <color attach="background" args={[SCENE_COLORS.background]} />

      <SceneLights />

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
      {!fixturePending && (
        <TrackLayer
          space={spaceValues}
          closest={closest}
          controlsRef={controlsRef}
        />
      )}
      <DistanceModeLayer />
      <SceneLabels neos={neos} space={spaceValues} selectedNeoId={selectedNeoId} onSelectNeo={onSelectNeo} />

      <DevHandle controlsRef={controlsRef} />
      <DemandFrames demand={tier.frameloop === "demand"} />

      {/* Dragging rotates the camera around Earth. Zoom is the track's (wheel,
          pinch, slider, keys), so OrbitControls' own zoom and pan are off. */}
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enablePan={false}
        enableZoom={false}
        // Under reduced motion the camera stops when the drag stops: no glide.
        enableDamping={!tier.reducedMotion}
        dampingFactor={0.08}
      />
    </Canvas>
  );
}
