"use client";

import {
  type ComponentRef,
  type RefObject,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { useFrame, useThree } from "@react-three/fiber";
import type { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import {
  browserSessionStorage,
  hasSeenPullback,
  markPullbackSeen,
} from "@/lib/scene/opening";
import { distanceAtTrackPosition } from "@/lib/scene/readout";
import { sceneStore, type ClosestNeo } from "@/lib/scene/sceneState";
import type { NeoSpaceValue } from "@/lib/scene/space";
import { createCameraTrack, getPoseAtTrackPosition } from "@/lib/scene/track";
import { toTrackInput } from "@/lib/scene/trackAdapter";
import { sceneController } from "@/lib/scene/trackController";
import { useSceneTier } from "@/lib/scene/useSceneTier";

export interface TrackLayerProps {
  /** Every NEO of the day as the space module places it, nearest first. */
  space: readonly NeoSpaceValue[];
  closest: ClosestNeo | null;
  controlsRef: RefObject<ComponentRef<typeof OrbitControls> | null>;
}

/**
 * The camera track in the Scene (ticket 05). It builds the track from today's
 * NEOs at the viewport's aspect, publishes it for the HUD, and each frame
 * poses the camera from the track position: the distance from Earth, the near
 * and far planes. The direction the camera looks from stays the visitor's:
 * dragging (`OrbitControls`) rotates around Earth and does not move along the
 * track. Wheel, trackpad scroll and a two-finger pinch over the Scene move the
 * track position; keys, the slider and Skip are in the HUD.
 *
 * A resize rebuilds the track and keeps the camera where it is in space (the
 * controller maps the position through its distance); it never resets it.
 */
export function TrackLayer({ space, closest, controlsRef }: TrackLayerProps) {
  const size = useThree((state) => state.size);
  const gl = useThree((state) => state.gl);
  const { reducedMotion } = useSceneTier();
  const posedRef = useRef(false);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  const aspect = size.height > 0 ? size.width / size.height : 0;
  const track = useMemo(
    () => (aspect > 0 ? createCameraTrack(toTrackInput(space, aspect)) : null),
    [space, aspect],
  );

  useEffect(() => {
    sceneController.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  useEffect(() => {
    sceneStore.setClosestNeo(closest);
  }, [closest]);

  useEffect(() => {
    if (!track) return;
    sceneController.setTrack(track);
    const storage = browserSessionStorage();
    const plan = sceneController.open({
      reducedMotion,
      seenThisSession: hasSeenPullback(storage),
    });
    if (plan?.playPullback) markPullbackSeen(storage);
    // `reducedMotion` is read once, for the first frame; a later change is the
    // controller's `setReducedMotion` above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track]);

  // The visitor's own movement over the Scene: wheel, trackpad pinch, and a
  // two-finger touch pinch. A tap or drag on the Scene stops an automatic move.
  useEffect(() => {
    const element = gl.domElement;
    const touches = new Map<number, { x: number; y: number }>();
    let lastSpan: number | null = null;

    const span = (): number | null => {
      if (touches.size !== 2) return null;
      const [a, b] = [...touches.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      sceneController.scrollBy(event.deltaY, event.deltaMode, event.ctrlKey);
    };
    const onPointerDown = (event: PointerEvent) => {
      sceneController.interrupt();
      if (event.pointerType === "touch") {
        touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
        lastSpan = span();
      }
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!touches.has(event.pointerId)) return;
      touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
      const next = span();
      if (next !== null && lastSpan !== null) {
        sceneController.pinch(lastSpan, next);
      }
      lastSpan = next;
    };
    const onPointerEnd = (event: PointerEvent) => {
      touches.delete(event.pointerId);
      lastSpan = span();
    };

    element.addEventListener("wheel", onWheel, { passive: false });
    element.addEventListener("pointerdown", onPointerDown);
    element.addEventListener("pointermove", onPointerMove);
    element.addEventListener("pointerup", onPointerEnd);
    element.addEventListener("pointercancel", onPointerEnd);
    return () => {
      element.removeEventListener("wheel", onWheel);
      element.removeEventListener("pointerdown", onPointerDown);
      element.removeEventListener("pointermove", onPointerMove);
      element.removeEventListener("pointerup", onPointerEnd);
      element.removeEventListener("pointercancel", onPointerEnd);
    };
  }, [gl]);

  // Before OrbitControls' own update (priority -1), so its damping works from
  // the pose set here.
  useFrame((state) => {
    sceneController.tick();
    const published = sceneStore.getState();
    const current = published.track;
    if (!current || published.neoViewTarget !== null) return;

    const camera = state.camera as THREE.PerspectiveCamera;
    const pose = getPoseAtTrackPosition(current, published.trackPosition);
    const distance = distanceAtTrackPosition(current, published.trackPosition);

    if (!posedRef.current) {
      camera.position.set(pose.position.x, pose.position.y, pose.position.z);
      posedRef.current = true;
      const controls = controlsRef.current;
      if (controls) {
        controls.minDistance = 0;
        controls.maxDistance = Number.POSITIVE_INFINITY;
      }
    } else {
      // Keep the direction the visitor orbited to; set only how far out.
      tmp.copy(camera.position);
      if (tmp.lengthSq() < 1e-12) {
        tmp.set(pose.position.x, pose.position.y, pose.position.z);
      }
      tmp.setLength(distance);
      camera.position.copy(tmp);
    }

    if (camera.near !== pose.near || camera.far !== pose.far) {
      camera.near = pose.near;
      camera.far = pose.far;
      camera.updateProjectionMatrix();
    }
  }, -2);

  return null;
}
