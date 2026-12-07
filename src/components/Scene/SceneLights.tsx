"use client";

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { NEO_VIEW_MOVE_SEC } from "@/lib/scene/neoView";
import { sceneStore } from "@/lib/scene/sceneState";
import { easeTrackMove } from "@/lib/scene/track";
import { useSceneTier } from "@/lib/scene/useSceneTier";
import {
  OVERVIEW_LIGHT_RIG,
  blendLightRig,
  neoViewKeyPosition,
  stepLightBlend,
} from "./sceneLights";

/**
 * The Scene's four lights (ambient, hemisphere, sun key, cool fill). Away from
 * a NEO view they hold the overview rig; while `neoViewTarget` is set they
 * blend over the move duration (a cut under reduced motion) to hard sunlight
 * with a dark shadow side. When the camera stands on the eclipsed night side
 * of a NEO, the NEO-view key rotates forward to a 3/4 grazing angle so craters
 * and ridges read clearly while keeping a strong day/night split.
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
  const scratch = useRef({
    forward: new THREE.Vector3(),
    right: new THREE.Vector3(),
    up: new THREE.Vector3(),
  });

  const blendRef = useRef(sceneStore.getState().neoViewTarget !== null ? 1 : 0);

  useFrame((state, delta) => {
    const target = sceneStore.getState().neoViewTarget !== null ? 1 : 0;
    blendRef.current = stepLightBlend(
      blendRef.current,
      target,
      delta,
      NEO_VIEW_MOVE_SEC,
      reducedRef.current,
    );
    const eased = easeTrackMove(blendRef.current);
    const rig = blendLightRig(eased);

    if (ambientRef.current) {
      ambientRef.current.intensity = rig.ambient.intensity;
      ambientRef.current.color.setRGB(
        rig.ambient.color[0],
        rig.ambient.color[1],
        rig.ambient.color[2],
      );
    }
    if (hemiRef.current) {
      hemiRef.current.intensity = rig.hemisphere.intensity;
    }
    if (keyRef.current) {
      keyRef.current.intensity = rig.key.intensity;
      keyRef.current.color.setRGB(
        rig.key.color[0],
        rig.key.color[1],
        rig.key.color[2],
      );
      if (eased > 0) {
        const { forward, right, up } = scratch.current;
        state.camera.getWorldDirection(forward);
        right.set(1, 0, 0).applyQuaternion(state.camera.quaternion);
        up.set(0, 1, 0).applyQuaternion(state.camera.quaternion);
        const targetKey = neoViewKeyPosition(
          [forward.x, forward.y, forward.z],
          [right.x, right.y, right.z],
          [up.x, up.y, up.z],
        );
        const kx = rig.key.position[0] + (targetKey[0] - rig.key.position[0]) * eased;
        const ky = rig.key.position[1] + (targetKey[1] - rig.key.position[1]) * eased;
        const kz = rig.key.position[2] + (targetKey[2] - rig.key.position[2]) * eased;
        keyRef.current.position.set(kx, ky, kz);
        if (fillRef.current) {
          fillRef.current.position.set(
            rig.fill.position[0] + (-targetKey[0] - rig.fill.position[0]) * eased,
            rig.fill.position[1] + (-targetKey[1] - rig.fill.position[1]) * eased,
            rig.fill.position[2] + (-targetKey[2] - rig.fill.position[2]) * eased,
          );
        }
      } else {
        keyRef.current.position.set(
          rig.key.position[0],
          rig.key.position[1],
          rig.key.position[2],
        );
        if (fillRef.current) {
          fillRef.current.position.set(
            rig.fill.position[0],
            rig.fill.position[1],
            rig.fill.position[2],
          );
        }
      }
    }
    if (fillRef.current) {
      fillRef.current.intensity = rig.fill.intensity;
      fillRef.current.color.setRGB(
        rig.fill.color[0],
        rig.fill.color[1],
        rig.fill.color[2],
      );
    }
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
