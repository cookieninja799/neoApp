"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree, type RootState } from "@react-three/fiber";
import * as THREE from "three";
import type { Neo } from "@/lib/neo/types";
import {
  CLOSEST_TAG,
  HAZARDOUS_NOTE,
  moonLabel,
  nearbyLine,
  neoLabelAccessibleName,
  neoLabelDistance,
} from "@/lib/scene/copy.labels";
import {
  earthShareOfView,
  labelBoxAt,
  layoutLabels,
  showMoonLabel,
  showNeoLabel,
  type LabelInput,
  type LabelLayout,
  type LabelRect,
} from "@/lib/scene/labelLayout";
import { scenePicks } from "@/lib/scene/scenePicks";
import { sceneStore } from "@/lib/scene/sceneState";
import { tourController } from "@/lib/scene/tourController";
import { rulerController } from "@/lib/scene/rulerController";
import {
  EARTH_TARGET,
  lingerHover,
  revealTargetAt,
  tapTarget,
  tappedAfterPick,
  labelShows,
  type FinishedTap,
  type RevealInput,
  type TourVisibility,
  rulerHoldsLine,
  tourVisibility,
  type HoverLinger,
  type RevealTarget,
} from "@/lib/scene/tourVisibility";
import type { NeoSpaceValue } from "@/lib/scene/space";
import { sceneController } from "@/lib/scene/trackController";
import { useSceneTier } from "@/lib/scene/useSceneTier";
import { SCENE_COLORS } from "./constants";

/** Run the layout at most this often; between runs each label follows its NEO on its side. */
const LAYOUT_INTERVAL_MS = 100;
/** Room for the "+N nearby" text on a label, in CSS pixels (the span's 60 px and the gap). */
const NEARBY_PX = 66;
/** Between a NEO's name label and 06's light-time line under it. */
const STACK_GAP_PX = 2;
/** A leader line starts this far out from the marker's center. */
const LEADER_START_PX = 6;
const MOON_DOT_HALF_PX = 3;

const BUTTON_CLASS =
  "pointer-events-auto absolute left-0 top-0 z-[6] hidden items-center gap-1.5 whitespace-nowrap rounded-full border bg-slate-950/85 px-2 py-0.5 text-[11px] text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300";
const LEADER_CLASS =
  "pointer-events-none absolute left-0 top-0 z-[5] hidden h-px origin-left bg-slate-400/70";
const MOON_CLASS =
  "pointer-events-none absolute left-0 top-0 z-[5] hidden items-center gap-1.5 whitespace-nowrap";

const BORDER_STANDARD = "rgba(100, 116, 139, 0.7)";
const BORDER_CLOSEST = "rgba(56, 189, 248, 0.75)";
const BORDER_SELECTED = "#f8fafc";
const DOT_STANDARD = "#e2e8f0";
const DOT_CLOSEST = "#7dd3fc";

/**
 * What the labels layer shares with the two layers that draw labels of their
 * own: `EarthPip` writes where Earth's label is each frame (the layout keeps
 * NEO labels off it), and the ruler (ticket 06) hands over its light-time
 * line per NEO, which this layer places under that NEO's name as one stack.
 * The ruler reads back where the stacks are, so its ring labels give way.
 */
export const sceneLabelShared: {
  earthLabelRect: LabelRect | null;
  readonly arrivals: Map<string, { readonly el: HTMLElement; wanted: boolean }>;
  stackRects: readonly LabelRect[];
  /** Where the Moon's and Earth's labels are this frame. */
  namedRects: readonly LabelRect[];
  /** Earth's drawn disc on screen this frame (`EarthPip`), for a pointer or a tap on Earth. */
  earthDisc: { x: number; y: number; r: number } | null;
  /** This frame's visibility (with what is revealed): `EarthPip` asks it `labelShows`. */
  visibility: TourVisibility | null;
} = {
  earthLabelRect: null,
  arrivals: new Map(),
  stackRects: [],
  namedRects: [],
  earthDisc: null,
  visibility: null,
};

/** A tap moves less than this and lasts less than `TAP_MAX_MS` (a drag turns the view). */
const TAP_SLOP_PX = 10;
const TAP_MAX_MS = 500;

/** Where the pointer and the last tap are, kept between frames (host-relative CSS pixels). */
interface PointerState {
  /** A mouse or pen over the Scene, or null when it is not. */
  hoverAt: { x: number; y: number } | null;
  /** A NEO's pill under the mouse (its own label keeps it revealed). */
  pillHover: string | null;
  /** A touch that may become a tap. */
  down: { x: number; y: number; t: number; id: number } | null;
  /** A tap not yet read by a frame. */
  pendingTap: FinishedTap | null;
  /** What the last tap was on (phone); null after a tap on empty space. */
  tapped: RevealTarget | null;
  /** The newest Scene pick already read (`scenePicks`): what a tap on a NEO names. */
  pickSeen: number;
  /** The hovered object, kept a moment after the pointer leaves it (`lingerHover`). */
  linger: HoverLinger | null;
}

interface Size {
  width: number;
  height: number;
}

interface NeoLabel extends Size {
  readonly neo: Neo;
  readonly closest: boolean;
  readonly button: HTMLButtonElement;
  readonly distanceText: HTMLSpanElement;
  readonly nearbyText: HTMLSpanElement;
  readonly leader: HTMLDivElement;
  object: THREE.Object3D | null;
  /** This frame's anchor, or null when the label does not show. */
  anchor: { x: number; y: number } | null;
  nearby: number;
  selected: boolean;
}

interface MoonLabel extends Size {
  readonly el: HTMLDivElement;
  readonly text: HTMLSpanElement;
  object: THREE.Object3D | null;
}

/** Everything the labels layer keeps between frames. */
interface LayerState {
  readonly host: HTMLElement;
  labels: NeoLabel[];
  moon: MoonLabel | null;
  layout: LabelLayout | undefined;
  lastLayoutAt: number;
  layoutKey: string;
  selectedId: string | null;
  short: boolean;
  /** The phone tier: a tap stands in for hover (guided-tour 03). */
  phone: boolean;
  readonly pointer: PointerState;
  readonly projected: THREE.Vector3;
  readonly world: THREE.Vector3;
}

export interface SceneLabelsProps {
  neos: readonly Neo[];
  /** Today's NEOs, nearest first (`mapNeosToSpace`): the first is the closest. */
  space: readonly NeoSpaceValue[];
  selectedNeoId: string | null;
  onSelectNeo: (neo: Neo) => void;
}

/**
 * The names in the Scene (ticket 14): a label per NEO (its name, its Miss
 * distance in lunar distances, "Closest" on the nearest, gold border and dot
 * for a Potentially hazardous one), "Moon · 1 lunar distance" by the Moon,
 * and, through `EarthPip`, Earth's. A NEO's label is a button: a tap, click or
 * Enter stops an automatic move and opens its panel, as a tap on its marker
 * does.
 *
 * When a label shows follows the tour (`tourVisibility`). In free exploration
 * (guided-tour 03) no pill shows at rest: only the NEO under the mouse or with
 * keyboard focus (desktop), or the one last tapped (phone; a tap elsewhere
 * hides it), and any NEO while the ruler shows its light time. The others stay
 * in the tab order, read by a screen reader, so a Tab reaches each marker on
 * screen and shows its pill. During the tour's beat 2 every pill shows once the
 * camera has pulled back far enough for it (`showNeoLabel`). None at a NEO
 * view, where 07's own labels are. The layout (`layoutLabels`) runs about
 * ten times a second and decides each label's side or hides it; between runs
 * labels follow their NEOs on the same side.
 *
 * Labels are plain DOM elements over the canvas (real text; drei's `Html`
 * raises a React warning in development, as ticket 04 found), in the same box
 * as `EarthPip`'s and the ruler's, in order of Miss distance so the Tab order
 * runs nearest first. Runs at the default frame priority, mounted last, so the
 * camera and every NEO are where this frame draws them.
 */
export function SceneLabels({ neos, space, selectedNeoId, onSelectNeo }: SceneLabelsProps) {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const { phone } = useSceneTier();
  const layerRef = useRef<LayerState | null>(null);
  const onSelectRef = useRef(onSelectNeo);

  useEffect(() => {
    onSelectRef.current = onSelectNeo;
  }, [onSelectNeo]);

  const closestId = space[0]?.id ?? null;
  const ordered = useMemo(() => {
    const byId = new Map(neos.map((neo) => [neo.id, neo]));
    return space.map((s) => byId.get(s.id)).filter((neo): neo is Neo => neo !== undefined);
  }, [neos, space]);

  // One button (and leader line) per NEO, in order of Miss distance, and the Moon's label.
  useEffect(() => {
    // The canvas sits in a wrapper div that is itself in the Scene's positioned box.
    const host = gl.domElement.parentElement?.parentElement;
    if (!host) return;
    const canvas = gl.domElement;
    const select = (neo: Neo) => onSelectRef.current(neo);
    const pointer: PointerState = {
      hoverAt: null,
      pillHover: null,
      down: null,
      pendingTap: null,
      tapped: null,
      pickSeen: scenePicks.last(),
      linger: null,
    };
    const layer: LayerState = {
      host,
      labels: ordered.map((neo) =>
        createNeoLabel(neo, neo.id === closestId, host, canvas, select, pointer),
      ),
      moon: createMoonLabel(host),
      layout: undefined,
      lastLayoutAt: -Infinity,
      layoutKey: "",
      selectedId: null,
      short: false,
      phone: false,
      pointer,
      projected: new THREE.Vector3(),
      world: new THREE.Vector3(),
    };
    layerRef.current = layer;
    const detach = attachRevealPointer(host, pointer);
    return () => {
      detach();
      removeLayer(layer);
      layerRef.current = null;
    };
  }, [gl, ordered, closestId]);

  useFrame((state) => {
    const layer = layerRef.current;
    if (!layer) return;
    // During the tour no gloss for "LD" is on screen past beat 1, so the pills spell out
    // "lunar distances" on a phone too; once the tour has ended they are `master`'s.
    const short = phone && tourController.getState().phase === "ended";
    layer.phone = phone;
    setOptions(layer, short, selectedNeoId);
    frameLabels(layer, state, scene);
  });

  return null;
}

function createNeoLabel(
  neo: Neo,
  closest: boolean,
  host: HTMLElement,
  canvas: HTMLCanvasElement,
  select: (neo: Neo) => void,
  pointer: PointerState,
): NeoLabel {
  const hazardous = neo.isPotentiallyHazardous;
  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("data-testid", `neo-label-${neo.id}`);
  button.className = BUTTON_CLASS;
  button.style.borderColor = borderColor(neo, closest, false);
  if (hazardous) button.title = HAZARDOUS_NOTE;
  button.setAttribute("aria-label", accessibleName(neo, closest, 0));

  const dot = document.createElement("span");
  dot.className = "inline-block h-2 w-2 shrink-0 rounded-full";
  dot.style.backgroundColor = hazardous
    ? SCENE_COLORS.neoHazardousHalo
    : closest
      ? DOT_CLOSEST
      : DOT_STANDARD;

  const name = document.createElement("span");
  name.className = "font-medium";
  name.textContent = neo.name;

  const distanceText = document.createElement("span");
  distanceText.className = "text-[10px] text-slate-300";
  distanceText.textContent = neoLabelDistance(neo.missDistanceLunar, false);

  const parts: HTMLElement[] = [dot, name, distanceText];
  if (closest) {
    const tag = document.createElement("span");
    tag.className =
      "rounded bg-sky-500/20 px-1 text-[9px] uppercase tracking-wider text-sky-200";
    tag.textContent = CLOSEST_TAG;
    parts.push(tag);
  }

  const nearbyText = document.createElement("span");
  nearbyText.className = "hidden w-[60px] shrink-0 text-[10px] text-slate-400";
  parts.push(nearbyText);
  // The button's accessible name says all of it, spelled out.
  for (const part of parts) part.setAttribute("aria-hidden", "true");
  button.append(...parts);

  // A press here is the label's own: it must not reach the Scene's pointer
  // handling on this same box (which would count it as a press on empty space
  // and close the panel this opens). A wheel turn still moves the camera.
  const stop = (event: Event) => event.stopPropagation();
  for (const type of ["pointerdown", "pointerup", "click", "dblclick", "contextmenu"]) {
    button.addEventListener(type, stop);
  }
  button.addEventListener("click", () => {
    sceneController.interrupt();
    select(neo);
  });
  // A pill shown on hover stays while the pointer moves from the marker onto it (to press it).
  button.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "touch") pointer.pillHover = neo.id;
  });
  button.addEventListener("pointerleave", () => {
    if (pointer.pillHover === neo.id) pointer.pillHover = null;
  });
  button.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      canvas.dispatchEvent(new WheelEvent("wheel", event));
    },
    { passive: false },
  );

  const leader = document.createElement("div");
  leader.setAttribute("aria-hidden", "true");
  leader.className = LEADER_CLASS;

  host.append(leader, button);
  return {
    neo,
    closest,
    button,
    distanceText,
    nearbyText,
    leader,
    object: null,
    width: 0,
    height: 0,
    anchor: null,
    nearby: 0,
    selected: false,
  };
}

function createMoonLabel(host: HTMLElement): MoonLabel {
  const el = document.createElement("div");
  el.setAttribute("data-testid", "moon-label");
  el.className = MOON_CLASS;
  const dot = document.createElement("span");
  dot.setAttribute("aria-hidden", "true");
  dot.className = "inline-block h-1.5 w-1.5 rounded-full bg-slate-200/90";
  const text = document.createElement("span");
  text.setAttribute("aria-hidden", "true");
  text.className = "rounded bg-slate-950/70 px-1.5 py-0.5 text-[10px] text-slate-200";
  text.textContent = moonLabel(false);
  const spoken = document.createElement("span");
  spoken.className = "sr-only";
  spoken.textContent = moonLabel(false);
  el.append(dot, text, spoken);
  host.appendChild(el);
  return { el, text, object: null, width: 0, height: 0 };
}

/**
 * Track the pointer for hover (a mouse or pen, over the Scene) and taps (a finger, anywhere on
 * the page), in the host's CSS pixels. A press that moves or lasts is a drag, not a tap. A tap
 * on the canvas is on the Scene; a tap on a NEO's pill keeps that NEO; a tap anywhere else (the
 * title card, a stop, More) hides the pill (`tapTarget`).
 */
export function attachRevealPointer(host: HTMLElement, pointer: PointerState): () => void {
  const local = (event: PointerEvent) => {
    const origin = host.getBoundingClientRect();
    return { x: event.clientX - origin.left, y: event.clientY - origin.top };
  };
  const onMove = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    pointer.hoverAt = local(event);
  };
  const onLeave = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    pointer.hoverAt = null;
  };
  const onDown = (event: PointerEvent) => {
    // A click that carries no pointer type is read by this press's (`scenePicks`).
    scenePicks.noteDown(event.pointerType);
    if (event.pointerType !== "touch") return;
    pointer.down = { ...local(event), t: event.timeStamp, id: event.pointerId };
  };
  const onUp = (event: PointerEvent) => {
    const down = pointer.down;
    if (event.pointerType !== "touch" || !down || down.id !== event.pointerId) return;
    pointer.down = null;
    const at = local(event);
    if (
      Math.hypot(at.x - down.x, at.y - down.y) > TAP_SLOP_PX ||
      event.timeStamp - down.t > TAP_MAX_MS
    ) {
      return;
    }
    const target = event.target instanceof Element ? event.target : null;
    const pillId = target
      ?.closest('[data-testid^="neo-label-"]')
      ?.getAttribute("data-testid")
      ?.slice("neo-label-".length);
    const panelOf = target
      ?.closest('[data-testid="neo-panel"], [data-testid="neo-panel-backdrop"]')
      ?.getAttribute("data-neo-id");
    pointer.pendingTap = {
      onScene: target instanceof HTMLCanvasElement && host.contains(target),
      at,
      ...(pillId ? { pill: pillId } : {}),
      ...(panelOf ? { panelOf } : {}),
    };
  };
  const onCancel = () => {
    pointer.down = null;
  };
  host.addEventListener("pointermove", onMove);
  host.addEventListener("pointerleave", onLeave);
  // Taps are heard on the whole page (capture: before a control can stop them).
  window.addEventListener("pointerdown", onDown, true);
  window.addEventListener("pointerup", onUp, true);
  window.addEventListener("pointercancel", onCancel, true);
  return () => {
    host.removeEventListener("pointermove", onMove);
    host.removeEventListener("pointerleave", onLeave);
    window.removeEventListener("pointerdown", onDown, true);
    window.removeEventListener("pointerup", onUp, true);
    window.removeEventListener("pointercancel", onCancel, true);
  };
}

/**
 * Free exploration: what is hovered, keyboard-focused and tapped this frame (for
 * `tourVisibility`'s `reveal`). Markers are this frame's screen points of every NEO on screen.
 */
export function readReveal(
  layer: LayerState,
  markers: readonly { id: string; x: number; y: number }[],
): RevealInput {
  const { pointer } = layer;
  const earth = sceneLabelShared.earthDisc;
  if (pointer.pendingTap) {
    pointer.tapped = tapTarget(pointer.pendingTap, earth, pointer.tapped);
    pointer.pendingTap = null;
  }
  // The NEO a tap names is the Scene's own pick, the one that opened its panel (read after the
  // tap: the pick comes with the click that follows it).
  const pick = scenePicks.since(pointer.pickSeen);
  if (pick) {
    pointer.pickSeen = pick.seq;
    pointer.tapped = tappedAfterPick(pointer.tapped, pick);
  }
  pointer.linger = lingerHover(
    pointer.linger,
    pointer.pillHover ?? (pointer.hoverAt ? revealTargetAt(pointer.hoverAt, markers, earth) : null),
    performance.now(),
  );
  // Once the pointer has left the Scene, nothing lingers.
  const hovered = pointer.hoverAt || pointer.pillHover ? pointer.linger.target : null;
  return { hovered, focused: focusedTarget(layer), tapped: pointer.tapped };
}

/**
 * What keyboard focus is on: a NEO's pill (its marker's button), or Earth while the line's Earth
 * stop has focus (Earth itself is not a control; the stop is its keyboard stand-in). Keyboard
 * focus only (`:focus-visible`): a click or tap that leaves a button focused reveals nothing.
 */
function focusedTarget(layer: LayerState): RevealTarget | null {
  if (typeof document === "undefined") return null;
  const active = document.activeElement;
  if (!(active instanceof HTMLElement) || !active.matches(":focus-visible")) return null;
  const label = layer.labels.find((l) => l.button === active);
  if (label) return label.neo.id;
  return active.closest(`[data-reveals="${EARTH_TARGET}"]`) ? EARTH_TARGET : null;
}

function removeLayer(layer: LayerState): void {
  for (const label of layer.labels) {
    label.button.remove();
    label.leader.remove();
    sceneLabelShared.arrivals.get(label.neo.id)?.el.classList.add("hidden");
  }
  layer.moon?.el.remove();
  sceneLabelShared.stackRects = [];
  sceneLabelShared.namedRects = [];
}

function borderColor(neo: Neo, closest: boolean, selected: boolean): string {
  if (selected) return BORDER_SELECTED;
  if (neo.isPotentiallyHazardous) return SCENE_COLORS.neoHazardousHalo;
  return closest ? BORDER_CLOSEST : BORDER_STANDARD;
}

function accessibleName(neo: Neo, closest: boolean, nearby: number): string {
  return neoLabelAccessibleName({
    name: neo.name,
    lunarDistances: neo.missDistanceLunar,
    closest,
    hazardous: neo.isPotentiallyHazardous,
    nearby,
  });
}

/**
 * The words that change with the viewport (lunar distances spelled out, or
 * "LD" on a phone; the accessible name always spells them out) and the
 * selected NEO, which lays out again at once.
 */
function setOptions(layer: LayerState, short: boolean, selectedId: string | null): void {
  if (short !== layer.short) {
    layer.short = short;
    for (const label of layer.labels) {
      label.distanceText.textContent = neoLabelDistance(label.neo.missDistanceLunar, short);
      // Measure again, without the "+N nearby" text (the layout adds room for it).
      setNearby(label, 0);
      label.width = 0;
    }
    if (layer.moon) {
      layer.moon.text.textContent = moonLabel(short);
      layer.moon.width = 0;
    }
    layer.lastLayoutAt = -Infinity;
  }
  if (selectedId !== layer.selectedId) {
    layer.selectedId = selectedId;
    for (const label of layer.labels) {
      label.selected = label.neo.id === selectedId;
      label.button.style.borderColor = borderColor(label.neo, label.closest, label.selected);
    }
    layer.lastLayoutAt = -Infinity;
  }
}

function setNearby(label: NeoLabel, nearby: number): void {
  if (nearby === label.nearby) return;
  label.nearby = nearby;
  label.nearbyText.textContent = nearby > 0 ? nearbyLine(nearby) : "";
  label.nearbyText.classList.toggle("hidden", nearby === 0);
  label.button.setAttribute("aria-label", accessibleName(label.neo, label.closest, nearby));
}

function frameLabels(layer: LayerState, state: RootState, scene: THREE.Scene): void {
  const camera = state.camera as THREE.PerspectiveCamera;
  const viewport = { width: state.size.width, height: state.size.height };
  const { labels, moon, projected, world } = layer;

  const tourState = tourController.getState();
  const visInput = {
    phase: tourState.phase,
    beatId: tourState.beat?.id ?? null,
    labelException: tourState.beat?.labelException ?? "none",
    lightRunActive: rulerHoldsLine(rulerController.getState()),
  } as const;
  let vis = tourVisibility(visInput);
  sceneLabelShared.visibility = vis;

  const toScreen = (point: THREE.Vector3): { x: number; y: number } | null => {
    projected.copy(point).project(camera);
    if (projected.z > 1 || projected.z < -1) return null; // behind the camera
    return {
      x: ((projected.x + 1) / 2) * viewport.width,
      y: ((1 - projected.y) / 2) * viewport.height,
    };
  };

  if (sceneStore.getState().neoViewTarget !== null) {
    if (moon) setShown(moon.el, false);
    sceneLabelShared.stackRects = [];
    sceneLabelShared.namedRects = [];
    layer.layout = undefined;
    // During the tour's beat 4 the other markers stay reachable by Tab and Enter; once the tour
    // has ended a NEO view hides every pill, as on `master`.
    if (tourState.phase !== "ended" && tourState.beat?.id === "rock") {
      keepMarkersFocusable(labels, scene, world, toScreen, viewport);
    } else {
      for (const label of labels) {
        label.button.classList.remove("sr-only");
        hideNeoLabel(label);
      }
    }
    return;
  }

  const cameraDistance = camera.position.length();
  const earthShare = earthShareOfView(cameraDistance, camera.fov, viewport);

  // The Moon's label, at the Moon's world position: the dot on the Moon, the words to its right.
  const obstacles: LabelRect[] = [];
  if (moon) {
    if (!vis.showMoonLabel) {
      setShown(moon.el, false);
    } else {
      if (!moon.object || !moon.object.parent) {
        moon.object = scene.getObjectByName("moon") ?? null;
      }
      const at =
        moon.object && showMoonLabel(cameraDistance)
          ? toScreen(moon.object.getWorldPosition(world))
          : null;
      if (at) {
        if (moon.width === 0) measure(moon.el, moon);
        const x0 = at.x - MOON_DOT_HALF_PX;
        const y0 = at.y - moon.height / 2;
        moon.el.style.transform = `translate(${x0}px, ${y0}px)`;
        setShown(moon.el, true);
        obstacles.push({ x0, y0, x1: x0 + moon.width, y1: y0 + moon.height });
      } else {
        setShown(moon.el, false);
      }
    }
  }
  if (sceneLabelShared.earthLabelRect) obstacles.push(sceneLabelShared.earthLabelRect);
  sceneLabelShared.namedRects = obstacles;

  // Free exploration (guided-tour 03): no pill at rest; the hovered, focused or tapped object's
  // shows, laid out by ticket 14's layout like any other. The rest stay reachable by Tab.
  const freeExploration = vis.labelsOnlyWhenRevealed;
  const onScreen = new Map<string, { x: number; y: number }>();
  let revealedNeo: string | null = null;
  if (freeExploration) {
    const markers: { id: string; x: number; y: number }[] = [];
    for (const label of labels) {
      const at = markerOnScreen(label, scene, world, toScreen, viewport);
      if (!at) continue;
      onScreen.set(label.neo.id, at);
      markers.push({ id: label.neo.id, ...at });
    }
    // The same visibility rule, now told what is hovered, focused and tapped; `EarthPip` reads it
    // for Earth, and each pill below asks it (`labelShows`).
    vis = tourVisibility({ ...visInput, phone: layer.phone, reveal: readReveal(layer, markers) });
    sceneLabelShared.visibility = vis;
    const revealed = vis.revealed;
    revealedNeo = revealed !== null && revealed !== EARTH_TARGET ? revealed : null;
  } else {
    // A pick outside free exploration (during the tour) names nothing afterwards.
    layer.pointer.pickSeen = scenePicks.last();
    // Beat 3 (guided-tour 04) hides the pills but shows the light's arrival lines, each stacked
    // under its NEO's name: placed below, as in free exploration.
    if (!vis.showNeoLabels && !vis.showArrivalLabels) {
      // The tour hides the pills, not the markers: each marker on screen stays reachable by Tab
      // and Enter at every beat, and shows its pill while focused.
      keepMarkersFocusable(labels, scene, world, toScreen, viewport);
      sceneLabelShared.stackRects = [];
      layer.layout = undefined;
      return;
    }
  }
  for (const label of labels) {
    label.button.classList.remove("sr-only");
  }

  // Each NEO's anchor this frame, when its label (or its ruler line) shows.
  const inputs = new Map<string, LabelInput>();
  let visibleKey = "";
  for (const label of labels) {
    label.anchor = null;
    const arrival = sceneLabelShared.arrivals.get(label.neo.id);
    const arrivalWanted = vis.showArrivalLabels && (arrival?.wanted ?? false);
    if (!label.object || !label.object.parent) {
      label.object = scene.getObjectByName(`neo-${label.neo.id}`) ?? null;
    }
    if (!label.object) continue;
    label.object.getWorldPosition(world);
    const revealed = freeExploration
      ? arrivalWanted || labelShows(vis, label.neo.id)
      : arrivalWanted ||
        (vis.showNeoLabels &&
          showNeoLabel({ cameraDistance, neoDistance: world.length(), earthShare }));
    if (!revealed) continue;
    const at = toScreen(world);
    if (!at) continue;
    label.anchor = at;
    if (label.width === 0) measure(label.button, label);
    const arrivalSize = arrivalWanted && arrival ? measureArrival(arrival.el) : null;
    visibleKey += `${label.neo.id}:${arrivalSize ? 1 : 0},`;
    inputs.set(label.neo.id, {
      id: label.neo.id,
      anchor: at,
      width: Math.max(label.width, arrivalSize?.width ?? 0),
      height: label.height + (arrivalSize ? arrivalSize.height + STACK_GAP_PX : 0),
      selected: label.selected,
      closest: label.closest,
      hazardous: label.neo.isPotentiallyHazardous,
      missDistanceLunar: label.neo.missDistanceLunar,
    });
  }

  // Lay out again every ~100 ms, or at once when the set of labels or the viewport changes.
  const now = performance.now();
  const key = `${visibleKey}|${viewport.width}x${viewport.height}`;
  if (key !== layer.layoutKey || now - layer.lastLayoutAt >= LAYOUT_INTERVAL_MS) {
    layer.layout = layoutLabels({
      labels: [...inputs.values()],
      viewport,
      obstacles,
      panels: overlayPanels(layer.host),
      previous: layer.layout,
      nearbyWidth: NEARBY_PX,
    });
    layer.layoutKey = key;
    layer.lastLayoutAt = now;
  }

  const stackRects: LabelRect[] = [];
  for (const label of labels) {
    const input = inputs.get(label.neo.id);
    const placement = layer.layout?.get(label.neo.id);
    const at = onScreen.get(label.neo.id);
    if (
      freeExploration &&
      at &&
      label.neo.id === revealedNeo &&
      (!input || !placement || !placement.shown || !label.anchor)
    ) {
      // The revealed NEO always shows, even where the layout would hide its label (a panel or a
      // named label in the way): focus never sits on nothing. Beside its marker as the tour's
      // focused pill is (`focusedPillOrigin`: flips left at the right edge), with no leader or
      // arrival line from an earlier placement left behind.
      label.leader.classList.add("hidden");
      sceneLabelShared.arrivals.get(label.neo.id)?.el.classList.add("hidden");
      if (label.width === 0) measure(label.button, label);
      label.button.classList.remove("sr-only");
      const origin = focusedPillOrigin(at, label, viewport);
      label.button.style.transform = `translate(${origin.x}px, ${origin.y}px)`;
      setShown(label.button, true);
      continue;
    }
    if (!input || !placement || !placement.shown || !label.anchor) {
      if (freeExploration && onScreen.has(label.neo.id)) {
        // Not revealed: read only by a screen reader, still in the tab order (focus reveals it).
        hideNeoLabel(label);
        setShown(label.button, true);
        label.button.classList.add("sr-only");
      } else {
        hideNeoLabel(label);
      }
      continue;
    }
    setNearby(label, placement.nearby);
    const extra = placement.nearby > 0 ? NEARBY_PX : 0;
    // The layout's box for this side, at this frame's anchor.
    const rect = labelBoxAt(label.anchor, input.width + extra, input.height, placement, viewport);
    stackRects.push(rect);

    // The stack's rows line up on the side away from the anchor.
    const rightAligned = placement.side === "left";
    const nameX = rightAligned ? rect.x1 - (label.width + extra) : rect.x0;
    label.button.style.transform = `translate(${nameX}px, ${rect.y0}px)`;
    setShown(label.button, true);

    const arrival = sceneLabelShared.arrivals.get(label.neo.id);
    if (vis.showArrivalLabels && arrival?.wanted) {
      const arrivalWidth = measureArrival(arrival.el).width;
      const ax = rightAligned ? rect.x1 - arrivalWidth : rect.x0;
      const ay = rect.y0 + label.height + STACK_GAP_PX;
      arrival.el.style.transform = `translate(${ax}px, ${ay}px)`;
      arrival.el.classList.remove("hidden");
    } else {
      arrival?.el.classList.add("hidden");
    }

    if (placement.leader) {
      // From just outside the marker to the nearest point of the box.
      const endX = Math.min(Math.max(label.anchor.x, rect.x0), rect.x1);
      const endY = Math.min(Math.max(label.anchor.y, rect.y0), rect.y1);
      const dx = endX - label.anchor.x;
      const dy = endY - label.anchor.y;
      const length = Math.hypot(dx, dy);
      const start = Math.min(LEADER_START_PX, length);
      const angle = Math.atan2(dy, dx);
      label.leader.style.width = `${length - start}px`;
      label.leader.style.transform = `translate(${label.anchor.x + Math.cos(angle) * start}px, ${label.anchor.y + Math.sin(angle) * start}px) rotate(${angle}rad)`;
      label.leader.classList.remove("hidden");
    } else {
      label.leader.classList.add("hidden");
    }
  }
  sceneLabelShared.stackRects = stackRects;
}

/**
 * The page's own panels over the Scene (the header, the HUD, an open panel):
 * every box the visitor can press that is not in the Scene's box itself. A
 * label under one could be neither read nor tapped, so the layout keeps off
 * them. In the host's CSS pixels.
 */
function overlayPanels(host: HTMLElement): LabelRect[] {
  const page = host.closest("main") ?? document.body;
  const origin = host.getBoundingClientRect();
  const rects: LabelRect[] = [];
  for (const el of page.querySelectorAll<HTMLElement>(".pointer-events-auto")) {
    if (host.contains(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    rects.push({
      x0: r.left - origin.left,
      y0: r.top - origin.top,
      x1: r.right - origin.left,
      y1: r.bottom - origin.top,
    });
  }
  return rects;
}

/** Show or hide a label drawn as a flex row. */
function setShown(el: HTMLElement, shown: boolean): void {
  el.classList.toggle("hidden", !shown);
  el.classList.toggle("flex", shown);
}

function hideNeoLabel(label: NeoLabel): void {
  setShown(label.button, false);
  label.leader.classList.add("hidden");
  sceneLabelShared.arrivals.get(label.neo.id)?.el.classList.add("hidden");
}

/** Gap between a marker and the pill a focused marker shows during the tour. */
const FOCUSED_MARKER_GAP_PX = 10;

/**
 * Where a focused marker's pill goes: right of its marker, or left of it when the right would
 * run off screen, and kept inside the viewport's height.
 */
export function focusedPillOrigin(
  marker: { readonly x: number; readonly y: number },
  pill: { readonly width: number; readonly height: number },
  viewport: { readonly width: number; readonly height: number },
): { x: number; y: number } {
  const right = marker.x + FOCUSED_MARKER_GAP_PX;
  const x =
    right + pill.width <= viewport.width
      ? right
      : Math.max(0, marker.x - FOCUSED_MARKER_GAP_PX - pill.width);
  const y = Math.min(Math.max(0, marker.y - pill.height / 2), Math.max(0, viewport.height - pill.height));
  return { x, y };
}

/**
 * While the tour hides the pills: a marker on screen keeps its button in the tab order, read
 * only by a screen reader (`sr-only`) until it has focus, when it shows beside its marker so
 * focus never sits on nothing. A marker off screen or behind the camera is not reachable.
 */
function keepMarkersFocusable(
  labels: readonly NeoLabel[],
  scene: THREE.Scene,
  world: THREE.Vector3,
  toScreen: (point: THREE.Vector3) => { x: number; y: number } | null,
  viewport: { readonly width: number; readonly height: number },
): void {
  const focused = typeof document !== "undefined" ? document.activeElement : null;
  for (const label of labels) {
    label.leader.classList.add("hidden");
    sceneLabelShared.arrivals.get(label.neo.id)?.el.classList.add("hidden");
    const at = markerOnScreen(label, scene, world, toScreen, viewport);
    if (!at) {
      label.button.classList.remove("sr-only");
      hideNeoLabel(label);
      continue;
    }
    setShown(label.button, true);
    if (focused === label.button) {
      label.button.classList.remove("sr-only");
      if (label.width === 0) measure(label.button, label);
      const at0 = focusedPillOrigin(at, label, viewport);
      label.button.style.transform = `translate(${at0.x}px, ${at0.y}px)`;
    } else {
      label.button.classList.add("sr-only");
    }
  }
}

/** A NEO marker's point on screen this frame, or null when behind the camera or off screen. */
function markerOnScreen(
  label: NeoLabel,
  scene: THREE.Scene,
  world: THREE.Vector3,
  toScreen: (point: THREE.Vector3) => { x: number; y: number } | null,
  viewport: { readonly width: number; readonly height: number },
): { x: number; y: number } | null {
  if (!label.object || !label.object.parent) {
    label.object = scene.getObjectByName(`neo-${label.neo.id}`) ?? null;
  }
  const at = label.object ? toScreen(label.object.getWorldPosition(world)) : null;
  if (!at) return null;
  const inside = at.x >= 0 && at.x <= viewport.width && at.y >= 0 && at.y <= viewport.height;
  return inside ? at : null;
}

/** Measure a flex-row label: shown but invisible for one read. */
function measure(el: HTMLElement, into: Size): void {
  const wasHidden = el.classList.contains("hidden");
  if (wasHidden) {
    setShown(el, true);
    el.classList.add("invisible");
  }
  into.width = el.offsetWidth;
  into.height = el.offsetHeight;
  if (wasHidden) {
    setShown(el, false);
    el.classList.remove("invisible");
  }
}

const arrivalSizes = new WeakMap<HTMLElement, Size>();

/** The ruler's light-time line (a block, not a flex row), measured once. */
function measureArrival(el: HTMLElement): Size {
  let known = arrivalSizes.get(el);
  if (!known || known.width === 0) {
    const wasHidden = el.classList.contains("hidden");
    el.classList.remove("hidden");
    el.classList.add("invisible");
    known = { width: el.offsetWidth, height: el.offsetHeight };
    el.classList.remove("invisible");
    if (wasHidden) el.classList.add("hidden");
    arrivalSizes.set(el, known);
  }
  return known;
}
