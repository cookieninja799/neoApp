"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { EARTH_UNDER_PIXEL_LABEL } from "@/lib/scene/copy";
import { EARTH_LABEL } from "@/lib/scene/copy.labels";
import { showEarthLabel } from "@/lib/scene/labelLayout";
import { sceneStore } from "@/lib/scene/sceneState";
import { tourController } from "@/lib/scene/tourController";
import { EARTH_TARGET, labelShows } from "@/lib/scene/tourVisibility";
import { EARTH_PIP_BELOW_PX, EARTH_PIP_PX, SCENE_COLORS } from "./constants";
import { getRingTexture } from "./markerTextures";
import { sceneLabelShared } from "./SceneLabels";

/** Gap between Earth's drawn edge (or the ring) and its label, in CSS pixels. */
const LABEL_GAP_PX = 6;

/**
 * Earth's name in the Scene and, when Earth is drawn under about 2 CSS pixels
 * (a far day at the default framing), a small ring that points to it. The
 * label reads "Earth" once Earth no longer fills the view (`showEarthLabel`)
 * and the under-a-pixel line from `copy.ts` while the ring shows. None in a
 * NEO view (ticket 07), whose own markers name Earth there. Earth's size is
 * never changed; the ring is a drawn pointer to it. In free exploration the
 * label shows only while Earth is hovered, tapped, or focused through the
 * line's Earth stop (guided-tour 03).
 *
 * The label is a plain DOM element laid over the canvas (real text, not canvas
 * text), moved each frame to just below Earth on screen. Its box is shared
 * with the labels layer, which keeps NEO labels off it.
 */
export function EarthPip() {
  const spriteRef = useRef<THREE.Sprite>(null);
  const labelRef = useRef<HTMLDivElement | null>(null);
  const textRef = useRef<string>("");
  const sizeRef = useRef({ width: 0, height: 0 });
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
    host.appendChild(label);
    labelRef.current = label;
    textRef.current = "";
    return () => {
      label.remove();
      labelRef.current = null;
      sceneLabelShared.earthLabelRect = null;
      sceneLabelShared.earthDisc = null;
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
    const underPixel = earthPx < EARTH_PIP_BELOW_PX;

    if (spriteRef.current) {
      spriteRef.current.visible = underPixel;
      const s = (EARTH_PIP_PX * 2 * Math.tan(fovRad / 2)) / Math.max(heightPx, 1);
      spriteRef.current.scale.set(s, s, 1);
    }

    const label = labelRef.current;
    if (!label) return;
    const inNeoView = sceneStore.getState().neoViewTarget !== null;
    projected.copy(earthWorld).project(camera);
    const onScreen = projected.z >= -1 && projected.z <= 1;
    const x = ((projected.x + 1) / 2) * state.size.width;
    const y = ((1 - projected.y) / 2) * heightPx;
    // Earth's drawn disc (or its ring when under a pixel), for a pointer or a tap on Earth.
    sceneLabelShared.earthDisc =
      !inNeoView && onScreen ? { x, y, r: Math.max(earthPx / 2, EARTH_PIP_PX / 2) } : null;
    // Whether Earth's label may show is the visibility rule's (`labelShows`, asked of the labels
    // layer's visibility for this frame, with what is revealed). In free exploration that means
    // only while Earth is hovered, keyboard-focused (through the line's Earth stop) or tapped
    // (guided-tour 03), at any distance: asked for, it answers even where Earth fills the view.
    // During the tour the distance rule holds too, and never in beat 2 (its caption names Earth).
    const freeExploration = tourController.getState().phase === "ended";
    const vis = sceneLabelShared.visibility;
    const allowed = vis ? labelShows(vis, EARTH_TARGET) : !freeExploration;
    const wanted = allowed && (freeExploration || underPixel || showEarthLabel(distance));
    const show = wanted && !inNeoView && onScreen;
    if (!show) {
      label.classList.add("hidden");
      sceneLabelShared.earthLabelRect = null;
      return;
    }

    const text = underPixel ? EARTH_UNDER_PIXEL_LABEL : EARTH_LABEL;
    label.classList.remove("hidden");
    if (text !== textRef.current) {
      textRef.current = text;
      label.textContent = text;
      sizeRef.current = { width: label.offsetWidth, height: label.offsetHeight };
    }
    const below = Math.max(earthPx / 2, EARTH_PIP_PX / 2) + LABEL_GAP_PX;
    const { width, height } = sizeRef.current;
    const x0 = x - width / 2;
    const y0 = y + below;
    label.style.transform = `translate(${x0}px, ${y0}px)`;
    sceneLabelShared.earthLabelRect = { x0, y0, x1: x0 + width, y1: y0 + height };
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
