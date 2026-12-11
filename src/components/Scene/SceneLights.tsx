"use client";

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type * as THREE from "three";
import { NEO_VIEW_MOVE_SEC } from "@/lib/scene/neoView";
import { sceneStore } from "@/lib/scene/sceneState";
import { easeTrackMove } from "@/lib/scene/track";
import { useSceneTier } from "@/lib/scene/useSceneTier";
import {
  OVERVIEW_LIGHT_RIG,
  applyLightRig,
  blendLightRig,
  stepLightBlend,
} from "./sceneLightRig";

/**
 * The Scene's four lights (ambient, hemisphere, sun key, cool fill). Away from
 * a NEO view they hold the overview rig; while `neoViewTarget` is set they
 * blend over the move duration (a cut under reduced motion) to hard sunlight
 * from SUN_DIRECTION (matching Earth's day side) with a dark shadow side and a
 * faint cool fill from behind.
 */
export function SceneLights() {
  const { reducedMotion } = useSceneTier();
  const reducedRef = useRef(reducedMotion);
  useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);

  const ambientRef = useRef<THREE.AmbientLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const keyRef = useRef<THREE.DirectionalLight>(null);
  const fillRef = useRef<THREE.DirectionalLight>(null);

  const blendRef = useRef(sceneStore.getState().neoViewTarget !== null ? 1 : 0);

  useFrame((_, delta) => {
    const target = sceneStore.getState().neoViewTarget !== null ? 1 : 0;
    blendRef.current = stepLightBlend(
      blendRef.current,
      target,
      delta,
      NEO_VIEW_MOVE_SEC,
      reducedRef.current,
    );
    const rig = blendLightRig(easeTrackMove(blendRef.current));
    applyLightRig(
      {
        ambient: ambientRef.current,
        hemisphere: hemiRef.current,
        key: keyRef.current,
        fill: fillRef.current,
      },
      rig,
    );
  });

  return (
    <group name="scene-lights">
      <ambientLight
        ref={ambientRef}
        name="scene-light-ambient"
        intensity={OVERVIEW_LIGHT_RIG.ambient.intensity}
        color="#d4e4f7"
      />
      <hemisphereLight
        ref={hemiRef}
        name="scene-light-hemisphere"
        args={["#c8def7", "#233554", OVERVIEW_LIGHT_RIG.hemisphere.intensity]}
      />
      <directionalLight
        ref={keyRef}
        name="scene-light-key"
        position={[
          OVERVIEW_LIGHT_RIG.key.position[0],
          OVERVIEW_LIGHT_RIG.key.position[1],
          OVERVIEW_LIGHT_RIG.key.position[2],
        ]}
        intensity={OVERVIEW_LIGHT_RIG.key.intensity}
        color="#fff8ee"
      />
      <directionalLight
        ref={fillRef}
        name="scene-light-fill"
        position={[
          OVERVIEW_LIGHT_RIG.fill.position[0],
          OVERVIEW_LIGHT_RIG.fill.position[1],
          OVERVIEW_LIGHT_RIG.fill.position[2],
        ]}
        intensity={OVERVIEW_LIGHT_RIG.fill.intensity}
        color="#9fc2f2"
      />
    </group>
  );
}
