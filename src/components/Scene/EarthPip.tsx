"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { EARTH_UNDER_PIXEL_LABEL } from "@/lib/scene/copy";
import { EARTH_PIP_BELOW_PX, EARTH_PIP_PX, SCENE_COLORS } from "./constants";
import { getRingTexture } from "./markerTextures";

const LABEL_OFFSET_Y_PX = 18;

/**
 * A locator for Earth when it is drawn under about 2 CSS pixels (a far day at
 * the default framing): a small ring and the label from `copy.ts`. It shows
 * only then. Earth's size is never changed; this is a drawn pointer to it.
 *
 * The label is a plain DOM element laid over the canvas (real text, not canvas
 * text), moved each frame to where Earth is on screen.
 */
export function EarthPip() {
  const spriteRef = useRef<THREE.Sprite>(null);
  const labelRef = useRef<HTMLDivElement | null>(null);
  const texture = useMemo(() => getRingTexture(), []);
  const gl = useThree((state) => state.gl);
  const origin = useMemo(() => new THREE.Vector3(0, 0, 0), []);
  const projected = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    // The canvas sits in a wrapper div that is itself in the Scene's positioned box.
    const host = gl.domElement.parentElement?.parentElement;
    if (!host) return;
    const label = document.createElement("div");
    label.setAttribute("data-testid", "earth-pip-label");
    label.className =
      "pointer-events-none absolute left-0 top-0 z-[5] hidden whitespace-nowrap rounded bg-slate-950/80 px-1.5 py-0.5 text-xs text-slate-100";
    label.textContent = EARTH_UNDER_PIXEL_LABEL;
    host.appendChild(label);
    labelRef.current = label;
    return () => {
      label.remove();
      labelRef.current = null;
    };
  }, [gl]);

  useFrame((state) => {
    const camera = state.camera as THREE.PerspectiveCamera;
    const fovRad = (camera.fov * Math.PI) / 180;
    const heightPx = state.size.height;
    const earthWorld = spriteRef.current
      ? spriteRef.current.getWorldPosition(origin)
      : origin;
    const distance = Math.max(camera.position.distanceTo(earthWorld), 1e-9);
    // Earth's drawn diameter in CSS pixels: 2 * 1 over the visible height at that distance.
    const earthPx = heightPx / (distance * Math.tan(fovRad / 2));
    const show = earthPx < EARTH_PIP_BELOW_PX;

    if (spriteRef.current) {
      spriteRef.current.visible = show;
      const s = (EARTH_PIP_PX * 2 * Math.tan(fovRad / 2)) / Math.max(heightPx, 1);
      spriteRef.current.scale.set(s, s, 1);
    }

    const label = labelRef.current;
    if (label) {
      if (show) {
        projected.copy(earthWorld).project(camera);
        const x = ((projected.x + 1) / 2) * state.size.width;
        const y = ((1 - projected.y) / 2) * heightPx;
        label.style.transform = `translate(${x}px, ${y + LABEL_OFFSET_Y_PX}px) translateX(-50%)`;
        label.classList.remove("hidden");
      } else {
        label.classList.add("hidden");
      }
    }
  });

  return (
    <sprite ref={spriteRef} name="earth-pip" visible={false}>
      <spriteMaterial
        map={texture}
        color={SCENE_COLORS.earthPip}
        sizeAttenuation={false}
        transparent
        depthTest={false}
        depthWrite={false}
      />
    </sprite>
  );
}
