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
import { distanceAtTrackPosition } from "@/lib/scene/readout";
import { sceneStore, type ClosestNeo } from "@/lib/scene/sceneState";
import type { NeoSpaceValue } from "@/lib/scene/space";
import {
  CAMERA_ELEVATION_SETTLE_SEC,
  composeCameraElevation,
  createCameraTrack,
  elevationAtTrackPosition,
  getPoseAtTrackPosition,
} from "@/lib/scene/track";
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
 * poses the camera from the track position: the distance from Earth, the
 * elevation (rising along the track, ticket 15), the near and far planes. The
 * azimuth stays the visitor's, and a drag's change of elevation is kept on top
 * of the track's (`composeCameraElevation`): dragging (`OrbitControls`)
 * rotates around Earth and does not move along the track. Wheel, trackpad scroll and a two-finger pinch over the Scene move the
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
  const elevationRef = useRef({
    offset: 0,
    drag: 0,
    sceneMoved: false,
    lastSetElevation: 0,
    lastTrackElevation: 0,
  });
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
    sceneController.open({ reducedMotion });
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
  useFrame((state, delta) => {
    sceneController.tick();
    const published = sceneStore.getState();
    const current = published.track;
    if (current && published.neoViewTarget !== null) {
      // The NEO view layer has the camera: what it does is not the visitor's drag.
      elevationRef.current.sceneMoved = true;
    }
    if (!current || published.neoViewTarget !== null) return;

    const camera = state.camera as THREE.PerspectiveCamera;
    const pose = getPoseAtTrackPosition(current, published.trackPosition);
    const distance = distanceAtTrackPosition(current, published.trackPosition);
    const trackElevation = elevationAtTrackPosition(current, published.trackPosition);
    const elevationState = elevationRef.current;

    if (!posedRef.current) {
      camera.position.set(pose.position.x, pose.position.y, pose.position.z);
      posedRef.current = true;
      elevationState.offset = 0;
      elevationState.drag = 0;
      elevationState.sceneMoved = false;
      elevationState.lastSetElevation = trackElevation;
      elevationState.lastTrackElevation = trackElevation;
      const controls = controlsRef.current;
      if (controls) {
        controls.minDistance = 0;
        controls.maxDistance = Number.POSITIVE_INFINITY;
      }
    } else {
      // The azimuth is the visitor's; the elevation is the track's plus the
      // visitor's drag offset (ticket 15); the distance is the track's.
      tmp.copy(camera.position);
      if (tmp.lengthSq() < 1e-12) {
        tmp.set(pose.position.x, pose.position.y, pose.position.z);
      }
      const length = tmp.length();
      const cameraElevation = Math.asin(THREE.MathUtils.clamp(tmp.y / length, -1, 1));
      const azimuth = Math.atan2(tmp.x, tmp.z);
      // The NEO view layer, moving the camera back to the track, orbits a
      // point off Earth until its move ends (then the target is Earth again).
      // That move, and the frame after it, is the Scene's, not a drag.
      const target = controlsRef.current?.target;
      const sceneMovingNow = target ? target.lengthSq() > 1e-12 : false;
      const composed = composeCameraElevation({
        offset: elevationState.offset,
        drag: elevationState.drag,
        cameraElevation,
        lastSetElevation: elevationState.lastSetElevation,
        lastTrackElevation: elevationState.lastTrackElevation,
        trackElevation,
        movedByScene: sceneMovingNow || elevationState.sceneMoved,
        deltaSec: delta,
        settleSec: reducedMotion ? 0 : CAMERA_ELEVATION_SETTLE_SEC,
      });
      elevationState.sceneMoved = sceneMovingNow;
      elevationState.drag = composed.drag;
      elevationState.offset = composed.offset;
      elevationState.lastSetElevation = composed.elevation;
      elevationState.lastTrackElevation = trackElevation;
      const level = Math.cos(composed.elevation) * distance;
      camera.position.set(
        level * Math.sin(azimuth),
        Math.sin(composed.elevation) * distance,
        level * Math.cos(azimuth),
      );
    }

    if (camera.near !== pose.near || camera.far !== pose.far) {
      camera.near = pose.near;
      camera.far = pose.far;
      camera.updateProjectionMatrix();
    }
  }, -2);

  return null;
}
