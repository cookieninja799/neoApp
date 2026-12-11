"use client";

import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import * as THREE from "three";
import { NASA_TAG, WORKED_FROM_NOTE, ringLabel } from "@/lib/scene/copy.ruler";
import {
  ARRIVAL_REACHED_LINE,
  arrivalCountdownLine,
  arrivalStillLine,
} from "@/lib/scene/copy.tourLight";
import { effectiveLayout } from "@/lib/scene/compressedFit";

import {
  RING_LUNAR_DISTANCES,
  arrivalState,
  arrivalWanted,
  compressedFarthestForStops,
  drawnRadiusEarthRadii,
  pickRingLabelSpot,
  ringLabelSpotPoints,
} from "@/lib/scene/ruler";
import { RULER_RING_OPACITY, rulerRingOpacity } from "@/lib/scene/ringFade";
import { rulerController } from "@/lib/scene/rulerController";
import {
  PULSE_FEATHER_SHARE,
  PULSE_FRAGMENT_SHADER,
  PULSE_VERTEX_SHADER,
} from "@/lib/scene/rulerPulse";
import { sceneStore } from "@/lib/scene/sceneState";
import {
  EARTH_RADII_PER_LUNAR_DISTANCE,
  EARTH_RADIUS_KM,
  LIGHT_SECONDS_PER_LUNAR_DISTANCE,
  MOON_ORBIT_RADIUS,
  lightTravelSeconds,
} from "@/lib/scene/space";
import type { CameraTrack } from "@/lib/scene/track";
import { tourController } from "@/lib/scene/tourController";
import { EARTH_TARGET, rulerHoldsLine } from "@/lib/scene/tourVisibility";
import { useSceneTier } from "@/lib/scene/useSceneTier";
import { SCENE_COLORS } from "./constants";
import { sceneLabelShared } from "./SceneLabels";

const RING_SEGMENTS = 128;
/** A ring label shows once its ring is at least this many CSS pixels in radius. */
const RING_LABEL_MIN_RADIUS_PX = 40;

const LABEL_BASE =
  "pointer-events-none absolute left-0 top-0 z-[5] hidden whitespace-nowrap rounded border px-1.5 py-0.5 text-[11px]";
const RING_CLASS = `${LABEL_BASE} border-transparent bg-slate-950/70 text-slate-300`;
const ARRIVAL_CLASS = `${LABEL_BASE} border-slate-700 bg-slate-950/70 text-slate-300 transition-colors duration-500`;
const ARRIVAL_LIT_CLASS = `${LABEL_BASE} border-sky-300/70 bg-sky-950/90 text-sky-50 transition-colors duration-500`;

function ringPoints(radius: number): [number, number, number][] {
  const points: [number, number, number][] = [];
  for (let i = 0; i <= RING_SEGMENTS; i++) {
    const angle = (i / RING_SEGMENTS) * Math.PI * 2;
    points.push([Math.cos(angle) * radius, 0, Math.sin(angle) * radius]);
  }
  return points;
}

const UNIT_RING = ringPoints(1);

/** How large the Moon's ring is drawn against its true size: 1 true, smaller compressed. */
function moonRingScale(layout: number, farthest: number): number {
  return drawnRadiusEarthRadii(1, layout, farthest) / drawnRadiusEarthRadii(1, 0, farthest);
}

interface Label {
  readonly el: HTMLDivElement;
  readonly kind: "ring" | "neo";
  /** The NEO's id, for a "neo" label. */
  readonly id: string;
  /** Lunar distances from Earth: a ring's own, or the NEO's Miss distance. */
  readonly lunar: number;
  /** A NEO's light travel time, in seconds. */
  readonly lightSeconds: number;
  /** A NEO's words element (the countdown, "reached" or the still light time). */
  readonly words: HTMLSpanElement | null;
  lit: boolean;
  text: string;
  /** The label's width in CSS pixels, measured once it is first shown. */
  width: number;
  /** Where a ring label is on screen this frame, or null when it is not drawn. */
  rect: Rect | null;
  /** A ring label's spots this frame, round its ring from the far side (`declutter` picks one). */
  spots: { readonly x: number; readonly y: number; readonly rect: Rect }[];
}


interface Rect {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}

const LABEL_HALF_HEIGHT_PX = 11;

/** This frame's facts every label reads. */
interface FrameFacts {
  readonly layout: number;
  readonly farthest: number;
  readonly inNeoView: boolean;
  /** Light time to count against, or null: each NEO shows its light time still. */
  readonly countAgainst: number | null;
  readonly inTourLightBeat: boolean;
  readonly runHolds: boolean;
  readonly revealed: string | null;
  readonly showRingLabels: boolean;
  /** The 10 and 100 rings are drawn (not faded out, close in): their labels wait for them. */
  readonly farRingsDrawn: boolean;
}

function setWords(label: Label, text: string): void {
  if (!label.words || text === label.text) return;
  label.text = text;
  label.words.textContent = text;
}

/** A NEO's arrival line: its words, lit once reached, and whether the labels layer may show it. */
function updateArrival(label: Label, facts: FrameFacts): void {
  const state = arrivalState(label.lightSeconds, facts.countAgainst);
  setWords(
    label,
    state.kind === "countdown"
      ? arrivalCountdownLine(state.remainingSeconds)
      : state.kind === "reached"
        ? ARRIVAL_REACHED_LINE
        : arrivalStillLine(state.seconds),
  );
  const lit = state.kind === "reached";
  if (lit !== label.lit) {
    label.lit = lit;
    label.el.className = lit ? ARRIVAL_LIT_CLASS : ARRIVAL_CLASS;
    label.el.setAttribute("data-lit", lit ? "true" : "false");
  }
  // Placed by the labels layer (ticket 14), under the NEO's name as one stack.
  const handed = sceneLabelShared.arrivals.get(label.id);
  if (handed) {
    handed.wanted =
      !facts.inNeoView &&
      arrivalWanted(
        {
          inTourLightBeat: facts.inTourLightBeat,
          runHolds: facts.runHolds,
          revealed: facts.revealed,
        },
        label.id,
      );
  }
}

/** A ring's label at the far side of its drawn ring from the camera, once the ring is wide enough. */
function placeRingLabel(
  label: Label,
  scratch: THREE.Vector3,
  camera: THREE.Camera,
  size: { width: number; height: number },
  facts: FrameFacts,
): void {
  label.rect = null;
  // The Moon's label (1 lunar distance) names the Moon, which is always drawn.
  if (!facts.showRingLabels || facts.inNeoView || (label.lunar > 1 && !facts.farRingsDrawn)) {
    label.el.classList.add("hidden");
    return;
  }
  const radius = drawnRadiusEarthRadii(label.lunar, facts.layout, facts.farthest);
  // A ring a few pixels wide is a dot on Earth: its label would sit on the others' and on
  // Earth's label, so it waits until the ring is wider.
  const fovRad = (((camera as THREE.PerspectiveCamera).fov ?? 45) * Math.PI) / 180;
  const ringPx =
    (radius * (size.height / 2)) /
    (Math.max(camera.position.length(), 1e-9) * Math.tan(fovRad / 2));
  if (ringPx < RING_LABEL_MIN_RADIUS_PX) {
    label.el.classList.add("hidden");
    return;
  }
  // The far side of the ring from the camera: it sits above the ring on screen, clear of the
  // controls on the bottom edge.
  const horizontal = Math.hypot(camera.position.x, camera.position.z);
  if (horizontal <= 1e-9) {
    label.el.classList.add("hidden");
    return;
  }
  label.el.classList.remove("hidden");
  if (label.width === 0) label.width = label.el.offsetWidth;
  // Spots round the ring from the far side; `declutter` takes the first clear one (guided-tour
  // 04: on the phone's far day the far side is where the NEOs' stacks sit).
  label.spots = [];
  for (const p of ringLabelSpotPoints(camera.position.x, camera.position.z, radius)) {
    scratch.set(p.x, p.y, p.z).project(camera);
    if (scratch.z > 1 || scratch.z < -1) continue; // behind the camera
    const x = ((scratch.x + 1) / 2) * size.width;
    const y = ((1 - scratch.y) / 2) * size.height;
    label.spots.push({
      x,
      y,
      rect: {
        x0: x - label.width / 2,
        y0: y - LABEL_HALF_HEIGHT_PX,
        x1: x + label.width / 2,
        y1: y + LABEL_HALF_HEIGHT_PX,
      },
    });
  }
  const first = label.spots[0];
  if (!first) {
    label.el.classList.add("hidden");
    return;
  }
  label.rect = first.rect;
}

/**
 * A ring's label fades where a NEO's name stack, or Earth's or the Moon's label, covers it (where
 * the labels layer put them on the last frame), and comes back when it is clear.
 */
function declutter(labels: readonly Label[], viewport: { width: number; height: number }): void {
  const named: Rect[] = [...sceneLabelShared.stackRects, ...sceneLabelShared.namedRects];
  // Rings inward first: each label takes its first spot round its ring that is clear of the
  // stacks, the named labels and the inner rings' labels; with none clear it gives way.
  for (const label of labels) {
    if (label.kind !== "ring" || !label.rect) continue;
    const pick = pickRingLabelSpot(
      label.spots.map((s) => s.rect),
      named,
      viewport,
    );
    const spot = pick === null ? null : label.spots[pick];
    if (spot) {
      label.el.style.transform = `translate(${spot.x}px, ${spot.y}px) translate(-50%, -50%)`;
      label.rect = spot.rect;
      named.push(spot.rect);
    }
    label.el.classList.toggle("opacity-0", spot === null);
  }
}

function subscribeTrack(listener: () => void): () => void {
  return sceneStore.subscribe(listener);
}
const getTrack = () => sceneStore.getState().track;
const getNoTrack = () => null;

/**
 * The light ruler in the Scene (ticket 06; guided-tour 04). The camera holds still: each frame it
 * advances the ruler's clock, and draws
 *
 * - the rings at 10 and 100 lunar distances (the Moon's own ring is `MoonOrbitRing`) and their
 *   labels with the Moon's, at their drawn radii in either layout;
 * - while a run plays or is paused, prototype B's glowing pulse (`rulerPulse.ts`): its front at
 *   the light's distance from Earth, drawn where that distance is drawn (`drawnRadiusEarthRadii`),
 *   so it meets each NEO's drawn marker when the light meets the NEO;
 * - by each NEO, its arrival line: a countdown to the light reaching it, then a quiet "light has
 *   reached it"; with nothing to count against (reduced motion, a label at rest) its light time.
 *
 * Under reduced motion no pulse is drawn and nothing moves on its own; the ring labels and light
 * times are simply shown.
 *
 * Labels are plain DOM elements over the canvas (real text, not canvas text; drei's `Html` raises
 * a React warning in development, as ticket 04 found). A NEO's arrival line is handed to the
 * labels layer (`SceneLabels`, ticket 14), which places it under that NEO's name and decides,
 * with the tour's visibility rule, whether arrival lines show at all.
 */
export function RulerLayer() {
  const { reducedMotion } = useSceneTier();
  const reducedRef = useRef(reducedMotion);
  useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);
  const gl = useThree((state) => state.gl);
  const track = useSyncExternalStore(subscribeTrack, getTrack, getNoTrack);
  const ringGroupsRef = useRef(new Map<number, THREE.Group>());
  const ringsRef = useRef<THREE.Group>(null);
  const pulseRef = useRef<THREE.Mesh>(null);
  const labelsRef = useRef<Label[]>([]);
  const fitRef = useRef<{ track: CameraTrack; aspect: number; farthest: number } | null>(null);
  const projected = useMemo(() => new THREE.Vector3(), []);

  const pulseGeometry = useMemo(() => {
    // A disc of radius 1 (with the feather past it) in the orbital plane, scaled to the front.
    const side = 2 * (1 + PULSE_FEATHER_SHARE * 2);
    const geometry = new THREE.PlaneGeometry(side, side);
    geometry.rotateX(-Math.PI / 2);
    return geometry;
  }, []);
  const pulseMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: PULSE_VERTEX_SHADER,
        fragmentShader: PULSE_FRAGMENT_SHADER,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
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
      const el = document.createElement("div");
      el.setAttribute("data-testid", `ruler-ring-label-${lunar}`);
      el.className = RING_CLASS;
      el.textContent = ringLabel(lunar, lunar * LIGHT_SECONDS_PER_LUNAR_DISTANCE);
      host.appendChild(el);
      made.push({
        el,
        kind: "ring",
        id: `ring-${lunar}`,
        lunar,
        lightSeconds: lunar * LIGHT_SECONDS_PER_LUNAR_DISTANCE,
        words: null,
        lit: false,
        text: "",
        width: 0,
        rect: null,
        spots: [],
      });
    }

    for (const stop of track.neoStops) {
      const el = document.createElement("div");
      el.setAttribute("data-testid", `ruler-arrival-${stop.neoId}`);
      el.setAttribute("data-lit", "false");
      el.title = WORKED_FROM_NOTE;
      el.className = ARRIVAL_CLASS;
      const words = document.createElement("span");
      words.setAttribute("data-testid", `ruler-arrival-words-${stop.neoId}`);
      const tag = document.createElement("span");
      tag.className =
        "ml-1 rounded border border-sky-700 bg-sky-950 px-1 text-[9px] font-medium uppercase tracking-wide text-sky-200";
      tag.textContent = NASA_TAG;
      const note = document.createElement("span");
      note.className = "sr-only";
      note.textContent = ` ${stop.name}, ${WORKED_FROM_NOTE}`;
      el.append(words, tag, note);
      host.appendChild(el);
      sceneLabelShared.arrivals.set(stop.neoId, { el, wanted: false });
      made.push({
        el,
        kind: "neo",
        id: stop.neoId,
        lunar: stop.neoDistance / EARTH_RADII_PER_LUNAR_DISTANCE,
        lightSeconds: lightTravelSeconds(stop.neoDistance * EARTH_RADIUS_KM),
        words,
        lit: false,
        text: "",
        width: 0,
        rect: null,
        spots: [],
      });
    }

    labelsRef.current = made;
    return () => {
      for (const label of made) {
        label.el.remove();
        if (sceneLabelShared.arrivals.get(label.id)?.el === label.el) {
          sceneLabelShared.arrivals.delete(label.id);
        }
      }
      labelsRef.current = [];
    };
  }, [gl, track]);

  // Before the track's own frame hook (priority -2) and the compressed view's (-1.5).
  useFrame((state, delta) => {
    rulerController.tick(delta);
    const scene = sceneStore.getState();
    const current = scene.track;
    const ruler = rulerController.getState();
    const tour = tourController.getState();
    const inNeoView = scene.neoViewTarget !== null;
    const reduced = reducedRef.current;
    const engaged = ruler.status !== "idle";
    const inTourLightBeat = tour.phase !== "ended" && tour.beat?.id === "light";

    const layout = current
      ? effectiveLayout(current, scene.trackPosition, scene.distanceMode, scene.neoViewTarget)
      : 0;
    // The compressed fit the Scene draws by, for these NEOs and this aspect (`DistanceModeLayer`).
    const aspect = state.size.height > 0 ? state.size.width / state.size.height : 16 / 9;
    let fit = fitRef.current;
    if (current && (!fit || fit.track !== current || Math.abs(fit.aspect - aspect) > 1e-4)) {
      fit = { track: current, aspect, farthest: compressedFarthestForStops(current.neoStops, aspect) };
      fitRef.current = fit;
    }
    const farthest = fit?.farthest ?? MOON_ORBIT_RADIUS;

    // The rings, at their drawn radii; not inside a NEO view (ticket 07), where the camera is the
    // NEO view's and they would crowd it.
    if (ringsRef.current) ringsRef.current.visible = !inNeoView;
    for (const [lunar, group] of ringGroupsRef.current) {
      group.scale.setScalar(drawnRadiusEarthRadii(lunar, layout, farthest));
    }
    const ringOpacity = rulerRingOpacity(
      state.camera.position.length(),
      moonRingScale(layout, farthest),
    );

    const pulse = pulseRef.current;
    if (pulse) {
      const lunar = ruler.traveledLightSeconds / LIGHT_SECONDS_PER_LUNAR_DISTANCE;
      const radius = drawnRadiusEarthRadii(lunar, layout, farthest);
      const show = engaged && !reduced && !inNeoView && current !== null && radius > 0;
      pulse.visible = show;
      if (show) pulse.scale.setScalar(radius);
    }

    const revealed = sceneLabelShared.visibility?.revealed ?? null;
    const facts: FrameFacts = {
      layout,
      farthest,
      inNeoView,
      countAgainst: reduced
        ? null
        : engaged || inTourLightBeat
          ? ruler.traveledLightSeconds
          : null,
      inTourLightBeat,
      runHolds: rulerHoldsLine(ruler),
      revealed: revealed === EARTH_TARGET ? null : revealed,
      showRingLabels: sceneLabelShared.visibility?.showRulerRingLabels ?? true,
      farRingsDrawn: ringOpacity > 0,
    };
    for (const label of labelsRef.current) {
      if (label.kind === "neo") updateArrival(label, facts);
      else placeRingLabel(label, projected, state.camera, state.size, facts);
    }
    declutter(labelsRef.current, state.size);
  }, -3);

  // The rings' fade, after the track has placed the camera for this frame (priority 0, as
  // `MoonOrbitRing`'s).
  useFrame((state) => {
    const distance = state.camera.position.length();
    const scene = sceneStore.getState();
    const layout = scene.track
      ? effectiveLayout(scene.track, scene.trackPosition, scene.distanceMode, scene.neoViewTarget)
      : 0;
    const farthest = fitRef.current?.farthest ?? MOON_ORBIT_RADIUS;
    const opacity = rulerRingOpacity(distance, moonRingScale(layout, farthest));
    for (const group of ringGroupsRef.current.values()) {
      const ring = group.children[0] as THREE.Mesh | undefined;
      if (!ring) continue;
      (ring.material as THREE.Material).opacity = opacity;
      ring.visible = opacity > 0;
    }
  });

  return (
    <group name="ruler-layer">
      <group ref={ringsRef} name="ruler-rings">
        {RING_LUNAR_DISTANCES.filter((lunar) => lunar > 1).map((lunar) => (
          // The Moon's own ring (1 lunar distance) is drawn by MoonOrbitRing.
          <group
            key={lunar}
            ref={(group) => {
              if (group) ringGroupsRef.current.set(lunar, group);
              else ringGroupsRef.current.delete(lunar);
            }}
          >
            <Line
              name={`ruler-ring-${lunar}`}
              points={UNIT_RING}
              color={SCENE_COLORS.moonOrbitRing}
              lineWidth={1}
              transparent
              opacity={RULER_RING_OPACITY}
              depthWrite={false}
            />
          </group>
        ))}
      </group>
      {!reducedMotion && (
        <mesh
          ref={pulseRef}
          name="ruler-pulse"
          geometry={pulseGeometry}
          material={pulseMaterial}
          visible={false}
          frustumCulled={false}
          renderOrder={2}
        />
      )}
    </group>
  );
}
