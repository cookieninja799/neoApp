"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  blendPoses,
  earthDirectionFromPose,
  moonLabelGoesAbove,
  NEO_VIEW_MOVE_SEC,
  trackPositionForDistance,
} from "@/lib/scene/neoView";
import { neoViewControl, registerNeo } from "@/lib/scene/neoViewControl";
import { EARTH_MARKER_LABEL, earthMarkerDescription } from "@/lib/scene/copy.view";
import { EARTH_LABEL, MOON_LABEL } from "@/lib/scene/copy.tourRock";
import { distanceAtTrackPosition } from "@/lib/scene/readout";
import { sceneStore } from "@/lib/scene/sceneState";
import {
  easeTrackMove,
  getPoseAtTrackPosition,
  type CameraPose,
  type CameraTrack,
  type NeoViewStop,
  type TrackVec3,
} from "@/lib/scene/track";
import { useSceneTier } from "@/lib/scene/useSceneTier";

/** Two taps within this long and this far apart are a double tap. */
const DOUBLE_TAP_MS = 350;
const DOUBLE_TAP_PX = 24;
/** A press that moves farther than this is a drag, not a tap. */
const DRAG_PX = 8;
/** The Earth edge marker keeps clear of the top and bottom overlays (the title, the readout). */
const MARKER_TOP_RESERVE_PX = 72;
const MARKER_TOP_RESERVE_PHONE_PX = 168;
const PHONE_WIDTH_PX = 640;
const MARKER_BOTTOM_RESERVE_PX = 250;
const MARKER_HUD_GAP_PX = 24;
const MARKER_SIDE_PAD_PX = 8;
/** How far under Earth's or the Moon's center its label sits, in CSS pixels (clear of the Earth pip's ring). */
const SKY_LABEL_DROP_PX = 10;

const ORIGIN: TrackVec3 = { x: 0, y: 0, z: 0 };

interface Move {
  readonly from: CameraPose;
  /** The NEO the move is near the end of (arriving) or the start of (leaving). */
  readonly pivot: TrackVec3;
  readonly incomingId: string | null;
  readonly outgoingId: string | null;
  /** Leaving for the track: the direction from Earth the camera keeps (the track keeps it too). */
  readonly exitDirection: TrackVec3 | null;
  durationMs: number;
  readonly startMs: number;
}

interface OrbitTarget {
  target: THREE.Vector3;
}

function findStop(
  track: CameraTrack | null,
  neoId: string | null
): NeoViewStop | undefined {
  if (!track || neoId === null) return undefined;
  return track.neoStops.find((stop) => stop.neoId === neoId);
}

function unitFromOrigin(p: TrackVec3): TrackVec3 {
  const len = Math.hypot(p.x, p.y, p.z);
  return len > 0 ? { x: p.x / len, y: p.y / len, z: p.z / len } : { x: 0, y: 0, z: 1 };
}

/** The track's own pose at a track position, kept on the direction the camera left the NEO by. */
function naturalPose(
  track: CameraTrack,
  trackPosition: number,
  direction: TrackVec3
): CameraPose {
  const distance = distanceAtTrackPosition(track, trackPosition);
  const base = getPoseAtTrackPosition(track, trackPosition);
  return {
    position: {
      x: direction.x * distance,
      y: direction.y * distance,
      z: direction.z * distance,
    },
    lookAt: ORIGIN,
    near: base.near,
    far: base.far,
  };
}

/**
 * The view from a NEO in the Scene (ticket 07). The shared Scene state's NEO view target says
 * which NEO the visitor stands beside; this layer moves the camera there continuously (off the
 * track, from wherever it is), holds it, and moves it back to the track when the target clears.
 * While a target is set the track layer leaves the camera alone.
 *
 * It also draws what the view needs that the NEO's own object does not:
 * - the rock at its true radius times a viewing scale (drawn), applied to the NEO's mesh from
 *   here, so `NeoObject` is untouched;
 * - a small edge marker labeled "Earth" (drawn) when Earth is outside the frame, as plain DOM
 *   over the canvas, like the Earth pip's label;
 * - exits: a drag on the Scene or a wheel turn leaves the view; a double tap on a NEO enters it.
 *
 * Under reduced motion the moves are cuts and the rock does not spin.
 */
export function NeoViewLayer() {
  const get = useThree((state) => state.get);
  const gl = useThree((state) => state.gl);
  const { reducedMotion } = useSceneTier();
  const reducedRef = useRef(reducedMotion);
  useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);

  const moveRef = useRef<Move | null>(null);
  const moveEaseRef = useRef(1);
  const scaledRef = useRef(new Map<string, THREE.Object3D>());
  const haloRef = useRef(new Map<string, THREE.Object3D>());
  const frozenRef = useRef(new Map<string, THREE.Quaternion>());
  const markerRef = useRef<{
    root: HTMLDivElement;
    arrow: SVGSVGElement;
    earthLabel: HTMLDivElement;
    moonLabel: HTMLDivElement;
  } | null>(null);
  const scratch = useRef({
    forward: new THREE.Vector3(),
    ahead: new THREE.Vector3(),
    moon: new THREE.Vector3(),
  });

  // Development only: add the fixture NEOs to what the HUD knows, so a runtime check of
  // `?fixture=far|close` shows real names and numbers.
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    const which = new URLSearchParams(window.location.search).get("fixture");
    if (which !== "far" && which !== "close") return;
    let cancelled = false;
    void import("@/lib/scene/space.fixtures").then((mod) => {
      if (cancelled) return;
      for (const neo of which === "far" ? mod.FAR_DAY : mod.CLOSE_PASS_DAY) {
        registerNeo(neo);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // A change of the target starts a move from the camera's pose right now.
  useEffect(() => {
    let previous = sceneStore.getState().neoViewTarget;
    const unsubscribe = sceneStore.subscribe(() => {
      const state = sceneStore.getState();
      const next = state.neoViewTarget;
      if (next === previous) return;
      const before = previous;
      previous = next;

      const { camera, controls } = get();
      const orbit = controls as unknown as OrbitTarget | null;
      const from: CameraPose = {
        position: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
        lookAt: orbit
          ? { x: orbit.target.x, y: orbit.target.y, z: orbit.target.z }
          : ORIGIN,
        near: (camera as THREE.PerspectiveCamera).near,
        far: (camera as THREE.PerspectiveCamera).far,
      };
      const duration = reducedRef.current ? 0 : NEO_VIEW_MOVE_SEC * 1000;
      const track = state.track;

      if (next !== null) {
        const stop = findStop(track, next);
        if (!stop || !track) {
          moveRef.current = null;
          return;
        }
        // At a NEO view the camera is about as far from Earth as the NEO is: the readout
        // shows that, and a move back to the track starts from there.
        sceneStore.setTrackPosition(trackPositionForDistance(track, stop.neoDistance));
        moveRef.current = {
          from,
          pivot: stop.neoCenter,
          incomingId: next,
          outgoingId: before,
          exitDirection: null,
          durationMs: duration,
          startMs: performance.now(),
        };
      } else if (before !== null) {
        const stop = findStop(track, before);
        if (!stop) {
          moveRef.current = null;
          return;
        }
        moveRef.current = {
          from,
          pivot: stop.neoCenter,
          incomingId: null,
          outgoingId: before,
          exitDirection: unitFromOrigin(from.position),
          durationMs: duration,
          startMs: performance.now(),
        };
      }
    });
    return unsubscribe;
  }, [get]);

  // Any press, key or wheel turn stops a move on its way and lands it (spec Slice 10, rule 1).
  useEffect(() => {
    // Only a move already under way: a key that itself starts a move (`]`) is handled in the same
    // event, possibly before this listener runs, and must not cut its own move short.
    const stopMove = (event: Event) => {
      const move = moveRef.current;
      if (move && move.startMs < event.timeStamp) move.durationMs = 0;
    };
    window.addEventListener("keydown", stopMove, true);
    window.addEventListener("pointerdown", stopMove, true);
    window.addEventListener("wheel", stopMove, { capture: true, passive: true });
    return () => {
      window.removeEventListener("keydown", stopMove, true);
      window.removeEventListener("pointerdown", stopMove, true);
      window.removeEventListener("wheel", stopMove, true);
    };
  }, []);

  // A drag or a wheel turn on the Scene leaves the view; a double tap on a NEO enters it.
  useEffect(() => {
    const element = gl.domElement;
    let press: { x: number; y: number; id: number } | null = null;
    let lastTap: { x: number; y: number; at: number } | null = null;
    let swallowClick = false;

    const inView = () => sceneStore.getState().neoViewTarget !== null;

    const onPointerDown = (event: PointerEvent) => {
      press = { x: event.clientX, y: event.clientY, id: event.pointerId };
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!press || press.id !== event.pointerId || !inView()) return;
      if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > DRAG_PX) {
        press = null;
        neoViewControl.exit();
      }
    };
    const onPointerUp = (event: PointerEvent) => {
      const down = press;
      press = null;
      if (!down || down.id !== event.pointerId) return;
      if (Math.hypot(event.clientX - down.x, event.clientY - down.y) > DRAG_PX) {
        lastTap = null;
        return;
      }
      const now = performance.now();
      const isSecond =
        lastTap !== null &&
        now - lastTap.at <= DOUBLE_TAP_MS &&
        Math.hypot(event.clientX - lastTap.x, event.clientY - lastTap.y) <= DOUBLE_TAP_PX;
      lastTap = isSecond ? null : { x: event.clientX, y: event.clientY, at: now };
      if (!isSecond) return;

      const { camera, scene } = get();
      const rect = element.getBoundingClientRect();
      const pointer = new THREE.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -(((event.clientY - rect.top) / rect.height) * 2 - 1)
      );
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster
        .intersectObjects(scene.children, true)
        .find((h) => h.object.name.startsWith("neo-hit-"));
      if (hit && neoViewControl.enter(hit.object.name.slice("neo-hit-".length))) {
        // The browser's `click` for this second tap comes next; it would reopen the panel.
        swallowClick = true;
        window.setTimeout(() => {
          swallowClick = false;
        }, DOUBLE_TAP_MS);
      }
    };
    const onClickCapture = (event: MouseEvent) => {
      if (!swallowClick) return;
      swallowClick = false;
      event.stopImmediatePropagation();
    };
    const onWheel = () => {
      if (inView()) neoViewControl.exit();
    };

    element.addEventListener("pointerdown", onPointerDown);
    element.addEventListener("pointermove", onPointerMove);
    element.addEventListener("pointerup", onPointerUp);
    element.addEventListener("pointercancel", onPointerUp);
    element.addEventListener("click", onClickCapture, true);
    element.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      element.removeEventListener("click", onClickCapture, true);
      element.removeEventListener("pointerdown", onPointerDown);
      element.removeEventListener("pointermove", onPointerMove);
      element.removeEventListener("pointerup", onPointerUp);
      element.removeEventListener("pointercancel", onPointerUp);
      element.removeEventListener("wheel", onWheel);
    };
  }, [gl, get]);

  // The Earth edge marker: plain DOM over the canvas (real text), moved each frame.
  useEffect(() => {
    const host = gl.domElement.parentElement?.parentElement;
    if (!host) return;
    const root = document.createElement("div");
    root.setAttribute("data-testid", "earth-edge-marker");
    root.className =
      "pointer-events-none absolute left-0 top-0 z-[6] hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-sky-300/70 bg-slate-950/85 py-1 pl-1.5 pr-2.5 text-xs text-sky-100";
    const svgNs = "http://www.w3.org/2000/svg";
    const arrow = document.createElementNS(svgNs, "svg");
    arrow.setAttribute("viewBox", "0 0 20 20");
    arrow.setAttribute("width", "18");
    arrow.setAttribute("height", "18");
    arrow.setAttribute("aria-hidden", "true");
    const head = document.createElementNS(svgNs, "path");
    head.setAttribute("d", "M3 10 H15 M10 4 L16 10 L10 16");
    head.setAttribute("fill", "none");
    head.setAttribute("stroke", "currentColor");
    head.setAttribute("stroke-width", "2");
    head.setAttribute("stroke-linecap", "round");
    head.setAttribute("stroke-linejoin", "round");
    arrow.appendChild(head);
    const label = document.createElement("span");
    label.textContent = EARTH_MARKER_LABEL;
    const tag = document.createElement("span");
    tag.textContent = "drawn";
    tag.className =
      "rounded border border-slate-600 bg-slate-900 px-1 py-px text-[10px] font-medium uppercase tracking-wide text-slate-200";
    root.append(arrow, label, tag);
    host.appendChild(root);
    // Guided tour 05: Earth and the Moon in the rock's sky, labeled where they are (at the far
    // day's distances Earth is under a pixel, so the label is how a visitor finds it).
    const skyLabel = (testId: string, text: string) => {
      const element = document.createElement("div");
      element.setAttribute("data-testid", testId);
      element.className =
        "pointer-events-none absolute left-0 top-0 z-[6] hidden whitespace-nowrap text-xs font-medium text-sky-100 [text-shadow:0_1px_2px_rgb(2_6_23)]";
      element.textContent = text;
      host.appendChild(element);
      return element;
    };
    const earthLabel = skyLabel("neo-view-earth-label", EARTH_LABEL);
    const moonLabel = skyLabel("neo-view-moon-label", MOON_LABEL);
    markerRef.current = { root, arrow, earthLabel, moonLabel };
    return () => {
      root.remove();
      earthLabel.remove();
      moonLabel.remove();
      markerRef.current = null;
    };
  }, [gl]);

  // Restore every rock this layer scaled, whatever ends it.
  useEffect(() => {
    const scaled = scaledRef.current;
    const halos = haloRef.current;
    return () => {
      const track = sceneStore.getState().track;
      for (const [id, object] of scaled) {
        const stop = findStop(track, id);
        if (stop) object.scale.setScalar(stop.neoRadius);
      }
      scaled.clear();
      for (const halo of halos.values()) halo.visible = true;
      halos.clear();
    };
  }, []);

  // After the track layer (priority -2) and before OrbitControls (-1): the camera.
  useFrame((state) => {
    const store = sceneStore.getState();
    const track = store.track;
    const camera = state.camera as THREE.PerspectiveCamera;
    const orbit = state.controls as unknown as OrbitTarget | null;
    const move = moveRef.current;

    const place = (pose: CameraPose) => {
      camera.position.set(pose.position.x, pose.position.y, pose.position.z);
      if (orbit) {
        orbit.target.set(pose.lookAt.x, pose.lookAt.y, pose.lookAt.z);
      } else {
        camera.lookAt(pose.lookAt.x, pose.lookAt.y, pose.lookAt.z);
      }
      if (camera.near !== pose.near || camera.far !== pose.far) {
        camera.near = pose.near;
        camera.far = pose.far;
        camera.updateProjectionMatrix();
      }
    };

    if (move && track) {
      const t =
        move.durationMs <= 0
          ? 1
          : Math.min((performance.now() - move.startMs) / move.durationMs, 1);
      const e = easeTrackMove(t);
      const arrivingStop = findStop(track, move.incomingId);
      let to: CameraPose;
      if (move.incomingId !== null) {
        if (!arrivingStop) {
          moveRef.current = null;
          return;
        }
        to = arrivingStop.pose;
      } else {
        to = naturalPose(track, store.trackPosition, move.exitDirection ?? ORIGIN);
      }
      place(blendPoses(move.from, to, move.pivot, e));
      moveEaseRef.current = e;
      if (t >= 1) {
        moveRef.current = null;
        moveEaseRef.current = 1;
        if (move.incomingId === null && orbit) orbit.target.set(0, 0, 0);
      }
      return;
    }

    // Settled beside a NEO: hold the look-at the view was built with (the rock and Earth at their
    // layout points, guided tour 05); the camera itself is the visitor's.
    const settled = findStop(track, store.neoViewTarget);
    if (settled && orbit) {
      orbit.target.set(settled.pose.lookAt.x, settled.pose.lookAt.y, settled.pose.lookAt.z);
    }
  }, -1.5);

  // After every NeoObject (priority 0, registered later): the rock's scale and spin, the marker.
  useFrame((state) => {
    const store = sceneStore.getState();
    const track = store.track;
    const move = moveRef.current;
    const scaled = scaledRef.current;
    const factors = new Map<string, number>();

    const mix = (stop: NeoViewStop | undefined, e: number): number =>
      stop ? 1 + (stop.viewingScale - 1) * e : 1;

    if (move) {
      const e = moveEaseRef.current;
      if (move.incomingId !== null) {
        factors.set(move.incomingId, mix(findStop(track, move.incomingId), e));
      }
      if (move.outgoingId !== null && move.outgoingId !== move.incomingId) {
        factors.set(move.outgoingId, mix(findStop(track, move.outgoingId), 1 - e));
      }
    } else if (store.neoViewTarget !== null) {
      factors.set(store.neoViewTarget, mix(findStop(track, store.neoViewTarget), 1));
    }

    for (const [id, factor] of factors) {
      const stop = findStop(track, id);
      if (!stop) continue;
      let body = scaled.get(id);
      if (!body) {
        body = state.scene.getObjectByName(`neo-body-${id}`) ?? undefined;
        if (body) scaled.set(id, body);
      }
      if (!body) continue;
      body.scale.setScalar(stop.neoRadius * factor);
      // The gold halo belongs to the marker only (spec Slice 5): once the rock itself is drawn, the
      // halo (a ring a little larger than whatever is drawn) would balloon around it.
      let halo = haloRef.current.get(id);
      if (!halo) {
        halo = state.scene.getObjectByName(`neo-halo-${id}`) ?? undefined;
        if (halo) haloRef.current.set(id, halo);
      }
      if (halo) halo.visible = !body.visible;
      // No spin under reduced motion: put back the rotation NeoObject just advanced.
      const frozen = frozenRef.current;
      if (reducedRef.current) {
        const held = frozen.get(id) ?? body.quaternion.clone();
        frozen.set(id, held);
        body.quaternion.copy(held);
      } else {
        frozen.delete(id);
      }
    }
    for (const [id, body] of scaled) {
      if (factors.has(id)) continue;
      const stop = findStop(track, id);
      if (stop) body.scale.setScalar(stop.neoRadius);
      scaled.delete(id);
      frozenRef.current.delete(id);
      const halo = haloRef.current.get(id);
      if (halo) halo.visible = true;
      haloRef.current.delete(id);
    }

    // While settled beside a NEO: Earth and the Moon labeled where they are in frame, and the Earth
    // edge marker only when Earth is off the screen (after a drag, ticket 20).
    const marker = markerRef.current;
    if (!marker) return;
    const show = (element: HTMLElement, visible: boolean, shown = "block") => {
      element.classList.toggle("hidden", !visible);
      element.classList.toggle(shown, visible);
    };
    const settledStop = move ? undefined : findStop(track, store.neoViewTarget);
    if (!settledStop) {
      show(marker.root, false, "flex");
      show(marker.earthLabel, false);
      show(marker.moonLabel, false);
      return;
    }
    const camera = state.camera as THREE.PerspectiveCamera;
    const { forward, ahead, moon } = scratch.current;
    const { width: viewWidth, height: viewHeight } = state.size;
    const toPx = (ndcX: number, ndcY: number) => ({
      x: ((ndcX + 1) / 2) * viewWidth,
      y: ((1 - ndcY) / 2) * viewHeight,
    });
    // A label sits just under its body, centered on it, or just above it when it would print
    // over the other body's label.
    const placeLabel = (element: HTMLElement, at: { x: number; y: number }, above = false) => {
      element.style.transform = above
        ? `translate(${at.x}px, ${at.y - SKY_LABEL_DROP_PX}px) translate(-50%, -100%)`
        : `translate(${at.x}px, ${at.y + SKY_LABEL_DROP_PX}px) translate(-50%, 0)`;
    };
    forward.set(0, 0, -1).applyQuaternion(camera.quaternion);
    ahead.copy(camera.position).add(forward);
    const earth = earthDirectionFromPose(
      {
        position: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
        lookAt: { x: ahead.x, y: ahead.y, z: ahead.z },
        near: camera.near,
        far: camera.far,
      },
      camera.fov,
      state.size.width / Math.max(state.size.height, 1)
    );
    const earthPx = earth.inFrame ? toPx(earth.ndc.x, earth.ndc.y) : null;
    const moonBody = state.scene.getObjectByName("moon");
    let moonInFrame = false;
    if (moonBody) {
      moonBody.getWorldPosition(moon);
      moon.project(camera);
      moonInFrame = moon.z < 1 && Math.abs(moon.x) <= 1 && Math.abs(moon.y) <= 1;
      if (moonInFrame) {
        const moonPx = toPx(moon.x, moon.y);
        placeLabel(marker.moonLabel, moonPx, moonLabelGoesAbove(earthPx, moonPx));
      }
    }
    show(marker.moonLabel, moonInFrame);
    show(marker.earthLabel, earth.inFrame);
    if (earthPx) {
      placeLabel(marker.earthLabel, earthPx);
      show(marker.root, false, "flex");
      return;
    }
    marker.root.setAttribute(
      "aria-label",
      earthMarkerDescription(earth.degreesOffAxis, earth.screenAngleRad)
    );
    show(marker.root, true, "flex");
    const { width, height } = state.size;
    const half = marker.root.offsetWidth / 2;
    const x = Math.min(
      Math.max(((earth.edge.x + 1) / 2) * width, half + MARKER_SIDE_PAD_PX),
      Math.max(width - half - MARKER_SIDE_PAD_PX, half + MARKER_SIDE_PAD_PX)
    );
    // Keep the marker clear of the title above and of the caption below (whose top is read live);
    // beside the rock (a column, guided tour 05) the caption is not below, so only the foot's reserve.
    const topLimit = width < PHONE_WIDTH_PX ? MARKER_TOP_RESERVE_PHONE_PX : MARKER_TOP_RESERVE_PX;
    const hud = document.querySelector('[data-testid="neo-view-hud"]');
    const host = gl.domElement.getBoundingClientRect();
    const bottomLimit =
      hud && settledStop.layout.captionSide === "bottom"
        ? hud.getBoundingClientRect().top - host.top - MARKER_HUD_GAP_PX
        : height - MARKER_BOTTOM_RESERVE_PX;
    const y = Math.min(
      Math.max(((1 - earth.edge.y) / 2) * height, topLimit),
      Math.max(bottomLimit, topLimit)
    );
    marker.root.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    // The arrow points along the screen direction of Earth (screen y runs down).
    marker.arrow.style.transform = `rotate(${(-earth.screenAngleRad * 180) / Math.PI}deg)`;
  });

  return null;
}
