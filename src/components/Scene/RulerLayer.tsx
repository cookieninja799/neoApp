"use client";

import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import * as THREE from "three";
import {
  NASA_TAG,
  WORKED_FROM_NOTE,
  arrivalLine,
  ringLabel,
} from "@/lib/scene/copy.ruler";
import { distanceAtTrackPosition } from "@/lib/scene/readout";
import {
  RING_LUNAR_DISTANCES,
  reachedNeoIds,
  ringRadiusEarthRadii,
} from "@/lib/scene/ruler";
import { rulerController } from "@/lib/scene/rulerController";
import { sceneStore } from "@/lib/scene/sceneState";
import {
  EARTH_RADIUS_KM,
  LIGHT_SECONDS_PER_LUNAR_DISTANCE,
  deriveInventedValues,
  lightTravelSeconds,
} from "@/lib/scene/space";
import type { CameraTrack } from "@/lib/scene/track";
import { useSceneTier } from "@/lib/scene/useSceneTier";
import { SCENE_COLORS } from "./constants";

const RING_SEGMENTS = 128;
/** A ring label shows once its ring is at least this many CSS pixels in radius. */
const RING_LABEL_MIN_RADIUS_PX = 40;
const PULSE_COLOR = "#9fc2f2";

const LABEL_BASE =
  "pointer-events-none absolute left-0 top-0 z-[5] hidden whitespace-nowrap rounded border px-1.5 py-0.5 text-[11px]";
const RING_CLASS = `${LABEL_BASE} border-transparent bg-slate-950/70 text-slate-300`;
const ARRIVAL_CLASS = `${LABEL_BASE} border-slate-700 bg-slate-950/70 text-slate-300 transition-colors duration-500`;
const ARRIVAL_LIT_CLASS = `${LABEL_BASE} border-sky-300 bg-sky-950/90 text-sky-50 transition-colors duration-500`;

function ringPoints(radius: number): [number, number, number][] {
  const points: [number, number, number][] = [];
  for (let i = 0; i <= RING_SEGMENTS; i++) {
    const angle = (i / RING_SEGMENTS) * Math.PI * 2;
    points.push([Math.cos(angle) * radius, 0, Math.sin(angle) * radius]);
  }
  return points;
}

const UNIT_RING = ringPoints(1);

interface Label {
  readonly el: HTMLDivElement;
  readonly world: THREE.Vector3;
  readonly kind: "ring" | "neo";
  /** The NEO's id, for a "neo" label. */
  readonly id: string;
  /** Distance from Earth's center in Earth radii (a NEO's own). */
  readonly distance: number;
  lit: boolean;
  /** The label's width in CSS pixels, measured once it is first shown. */
  width: number;
  /** Where a NEO label is on screen this frame, or null when it is not drawn. */
  rect: Rect | null;
}

interface Rect {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}

const LABEL_HALF_HEIGHT_PX = 11;

interface PlaceInput {
  readonly current: CameraTrack | null;
  readonly trackPosition: number;
  readonly trueLayout: boolean;
  readonly engaged: boolean;
  readonly showNeos: boolean;
}

/** Move each label to where its world position is on screen, and light the NEOs reached. */
function placeLabels(
  labels: readonly Label[],
  scratch: THREE.Vector3,
  camera: THREE.Camera,
  size: { width: number; height: number },
  input: PlaceInput,
): void {
  if (labels.length === 0 || !input.current) return;
  const cameraDistance = distanceAtTrackPosition(
    input.current,
    input.trackPosition,
  );
  const reached = new Set(
    input.engaged
      ? reachedNeoIds(
          labels
            .filter((label) => label.kind === "neo")
            .map((label) => ({ id: label.id, distance: label.distance })),
          cameraDistance,
        )
      : [],
  );
  for (const label of labels) {
    label.rect = null;
    const visible = label.kind === "ring" ? input.trueLayout : input.showNeos;
    if (!visible) {
      label.el.classList.add("hidden");
      continue;
    }
    if (label.kind === "ring") {
      // A ring a few pixels wide is a dot on Earth: its label would sit on the
      // others' and on Earth's pip label, so it waits until the ring is wider.
      const fovRad = (((camera as THREE.PerspectiveCamera).fov ?? 45) * Math.PI) / 180;
      const ringPx =
        (label.distance * (size.height / 2)) /
        (Math.max(camera.position.length(), 1e-9) * Math.tan(fovRad / 2));
      if (ringPx < RING_LABEL_MIN_RADIUS_PX) {
        label.el.classList.add("hidden");
        continue;
      }
      // The far side of the ring from the camera: it sits above the ring on
      // screen, clear of the HUD panels at the bottom.
      const horizontal = Math.hypot(camera.position.x, camera.position.z);
      if (horizontal > 1e-9) {
        label.world.set(
          (-camera.position.x / horizontal) * label.distance,
          0,
          (-camera.position.z / horizontal) * label.distance,
        );
      }
    }
    scratch.copy(label.world).project(camera);
    if (scratch.z > 1 || scratch.z < -1) {
      label.el.classList.add("hidden"); // behind the camera
      continue;
    }
    const x = ((scratch.x + 1) / 2) * size.width;
    const y = ((1 - scratch.y) / 2) * size.height;
    if (label.kind === "neo") {
      const lit = reached.has(label.id);
      if (lit !== label.lit) {
        label.lit = lit;
        label.el.className = lit ? ARRIVAL_LIT_CLASS : ARRIVAL_CLASS;
        label.el.setAttribute("data-lit", lit ? "true" : "false");
      }
      // Beside the marker; on the left of it when there is no room on the right.
      if (label.width === 0) label.width = label.el.offsetWidth;
      const flip = x + 10 + label.width > size.width;
      label.el.style.transform = flip
        ? `translate(${x - 10}px, ${y}px) translate(-100%, -50%)`
        : `translate(${x + 10}px, ${y}px) translateY(-50%)`;
      const left = flip ? x - 10 - label.width : x + 10;
      label.rect = {
        x0: left,
        y0: y - LABEL_HALF_HEIGHT_PX,
        x1: left + label.width,
        y1: y + LABEL_HALF_HEIGHT_PX,
      };
    } else {
      label.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      if (label.width === 0) label.width = label.el.offsetWidth;
      label.rect = {
        x0: x - label.width / 2,
        y0: y - LABEL_HALF_HEIGHT_PX,
        x1: x + label.width / 2,
        y1: y + LABEL_HALF_HEIGHT_PX,
      };
    }
    label.el.classList.remove("hidden");
  }
  declutter(labels);
}

/**
 * Where NEO labels overlap, the reached ones keep their place and then the
 * nearer NEOs do; the rest fade out (still in the page for a screen reader)
 * until the camera moves and they are clear. A ring's label fades where a
 * NEO's covers it.
 */
function declutter(labels: readonly Label[]): void {
  const placed: Rect[] = [];
  const neos = labels.filter((label) => label.kind === "neo");
  const ordered = [...neos.filter((l) => l.lit), ...neos.filter((l) => !l.lit)];
  for (const label of ordered) {
    const rect = label.rect;
    if (!rect) continue;
    const clear = !overlapsAny(rect, placed);
    if (clear) placed.push(rect);
    label.el.classList.toggle("opacity-0", !clear);
  }
  // The rings' labels give way to the NEOs'.
  for (const label of labels) {
    if (label.kind !== "ring" || !label.rect) continue;
    label.el.classList.toggle("opacity-0", overlapsAny(label.rect, placed));
  }
}

function overlapsAny(rect: Rect, others: readonly Rect[]): boolean {
  return others.some(
    (other) =>
      rect.x0 < other.x1 &&
      rect.x1 > other.x0 &&
      rect.y0 < other.y1 &&
      rect.y1 > other.y0,
  );
}

function subscribeTrack(listener: () => void): () => void {
  return sceneStore.subscribe(listener);
}
const getTrack = () => sceneStore.getState().track;
const getNoTrack = () => null;

/**
 * The light ruler in the Scene (ticket 06). Each frame it advances the ruler
 * (the track position moves, so the camera, the readout and the slider follow).
 * It draws the rings at 10 and 100 lunar distances (the Moon's own ring is
 * `MoonOrbitRing`), their labels with the Moon's, the thin pulse at the
 * camera's travel distance while the ruler runs, and by each NEO a label with
 * its light travel time that lights quietly when the camera or the pulse
 * reaches it. Under reduced motion no pulse is drawn and nothing moves on its
 * own; the ring labels and light times are simply shown.
 *
 * Labels are plain DOM elements over the canvas (real text, not canvas text;
 * drei's `Html` raises a React warning in development, as ticket 04 found),
 * moved each frame to where their world position is on screen. A NEO's label
 * is placed from its invented direction times its distance on the track, so
 * nothing is needed from `NeoObject.tsx`.
 */
export function RulerLayer() {
  const { reducedMotion } = useSceneTier();
  const reducedRef = useRef(reducedMotion);
  useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);
  const gl = useThree((state) => state.gl);
  const track = useSyncExternalStore(subscribeTrack, getTrack, getNoTrack);
  const ringsRef = useRef<THREE.Group>(null);
  const pulseRef = useRef<THREE.LineLoop>(null);
  const labelsRef = useRef<Label[]>([]);
  const projected = useMemo(() => new THREE.Vector3(), []);

  const pulseGeometry = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    geometry.setFromPoints(UNIT_RING.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    return geometry;
  }, []);
  const pulseMaterial = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: PULSE_COLOR,
        transparent: true,
        opacity: 0.4,
        depthWrite: false,
      }),
    [],
  );
  useEffect(
    () => () => {
      pulseGeometry.dispose();
      pulseMaterial.dispose();
    },
    [pulseGeometry, pulseMaterial],
  );

  // The labels: one per ring, one per NEO of the day.
  useEffect(() => {
    // The canvas sits in a wrapper div that is itself in the Scene's positioned box.
    const host = gl.domElement.parentElement?.parentElement;
    if (!host || !track) return;
    const made: Label[] = [];

    for (const lunar of RING_LUNAR_DISTANCES) {
      const radius = ringRadiusEarthRadii(lunar);
      const el = document.createElement("div");
      el.setAttribute("data-testid", `ruler-ring-label-${lunar}`);
      el.className = RING_CLASS;
      el.textContent = ringLabel(lunar, lunar * LIGHT_SECONDS_PER_LUNAR_DISTANCE);
      host.appendChild(el);
      made.push({
        el,
        // Moved each frame to the ring's far side from the camera.
        world: new THREE.Vector3(radius, 0, 0),
        kind: "ring",
        id: `ring-${lunar}`,
        distance: radius,
        lit: false,
        width: 0,
        rect: null,
      });
    }

    for (const stop of track.neoStops) {
      const direction = deriveInventedValues(stop.neoId).direction;
      const el = document.createElement("div");
      el.setAttribute("data-testid", `ruler-arrival-${stop.neoId}`);
      el.setAttribute("data-lit", "false");
      el.title = WORKED_FROM_NOTE;
      el.className = ARRIVAL_CLASS;
      el.append(
        arrivalLine(lightTravelSeconds(stop.neoDistance * EARTH_RADIUS_KM)),
      );
      const tag = document.createElement("span");
      tag.className =
        "ml-1 rounded border border-sky-700 bg-sky-950 px-1 text-[9px] font-medium uppercase tracking-wide text-sky-200";
      tag.textContent = NASA_TAG;
      const note = document.createElement("span");
      note.className = "sr-only";
      note.textContent = ` ${stop.name}, ${WORKED_FROM_NOTE}`;
      el.append(tag, note);
      host.appendChild(el);
      made.push({
        el,
        world: new THREE.Vector3(direction.x, direction.y, direction.z)
          .normalize()
          .multiplyScalar(stop.neoDistance),
        kind: "neo",
        id: stop.neoId,
        distance: stop.neoDistance,
        lit: false,
        width: 0,
        rect: null,
      });
    }

    labelsRef.current = made;
    return () => {
      for (const label of made) label.el.remove();
      labelsRef.current = [];
    };
  }, [gl, track]);

  // Before the track's own frame hook (priority -2), so the camera is posed
  // from the position set here.
  useFrame((state, delta) => {
    rulerController.tick(delta);
    const scene = sceneStore.getState();
    const current = scene.track;
    const engaged = rulerController.getState().status !== "idle";
    // True layout only, and not from inside a NEO view (ticket 07), where the
    // camera is the NEO view's and these labels would crowd it.
    const trueLayout = scene.distanceMode === 0 && scene.neoViewTarget === null;

    if (ringsRef.current) ringsRef.current.visible = trueLayout;
    const pulse = pulseRef.current;
    if (pulse) {
      if (engaged && current && trueLayout) {
        pulse.visible = true;
        pulse.scale.setScalar(
          distanceAtTrackPosition(current, scene.trackPosition),
        );
      } else {
        pulse.visible = false;
      }
    }

    placeLabels(labelsRef.current, projected, state.camera, state.size, {
      current,
      trackPosition: scene.trackPosition,
      trueLayout,
      engaged,
      showNeos: trueLayout && (engaged || reducedRef.current),
    });
  }, -3);

  return (
    <group name="ruler-layer">
      <group ref={ringsRef} name="ruler-rings">
        {RING_LUNAR_DISTANCES.filter((lunar) => lunar > 1).map((lunar) => (
          // The Moon's own ring (1 lunar distance) is drawn by MoonOrbitRing.
          <Line
            key={lunar}
            name={`ruler-ring-${lunar}`}
            points={ringPoints(ringRadiusEarthRadii(lunar))}
            color={SCENE_COLORS.moonOrbitRing}
            lineWidth={1}
            transparent
            opacity={0.28}
            depthWrite={false}
          />
        ))}
      </group>
      {!reducedMotion && (
        <lineLoop
          ref={pulseRef}
          name="ruler-pulse"
          geometry={pulseGeometry}
          material={pulseMaterial}
          visible={false}
        />
      )}
    </group>
  );
}
