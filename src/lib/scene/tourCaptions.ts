/**
 * Beat 2's captions (guided-tour 02): which caption shows at which camera place, where it goes
 * on screen, the reduced-motion still lines, the distance line, and the live region's "read
 * once" rule. Pure: no DOM, no `three`, no React.
 *
 * - One caption at a time, by the camera's place on the track (not by the clock), so a held
 *   panel, a resize or a replay all show the caption for where the camera is: Earth near the
 *   start, the Moon's orbit around the Moon stop, and the closest NEO once it is in frame, held
 *   to the end. Between two captions there is a stretch with none, so the old one has gone
 *   before the next appears.
 * - The words are the opening module's (`captionAt`, `closestTodayLine`), tagged as it tags them.
 * - On the desktop a caption sits beside its thing: right (or left) of Earth's disc, at the
 *   Moon's ring where it crosses Earth's height, below (or above) the closest NEO's marker.
 *   It never covers Earth's disc or the Earth label under it, and keeps clear of the title card,
 *   the list button and Skip and Next. On a phone every caption sits on the bottom edge.
 */
import { WORKED_FROM_NOTE } from "@/lib/scene/copy";
import { READOUT_HEADING, closestTodayLine } from "@/lib/scene/copy.opening";
import {
  LIGHT_CLOCK_HEADING,
  jetCaption,
  jetPhoneCaption,
  tourClockAmount,
  tourClockLine,
} from "@/lib/scene/copy.tourLight";
import { LUNAR_DISTANCE_KM, lightTravelSeconds } from "@/lib/scene/space";
import { captionSpokenText, distanceAmountLine } from "@/lib/scene/copy.tourPullback";
import { effectiveLayout } from "@/lib/scene/compressedFit";
import { captionAt } from "@/lib/scene/opening";
import { cameraReadout, distanceAtTrackPosition } from "@/lib/scene/readout";
import type { ClosestNeo } from "@/lib/scene/sceneState";
import {
  elevationAtTrackPosition,
  getTodayStop,
  type CameraTrack,
  type NeoViewStop,
} from "@/lib/scene/track";

/** "light" is beat 3's one caption, the jet line beside the closest NEO (guided-tour 04). */
export type PullbackCaptionId = "earth" | "moon" | "today" | "light";

export interface PullbackCaption {
  readonly id: PullbackCaptionId;
  readonly text: string;
  /**
   * A shorter line shown on a phone, where the caption gets one line (beat 3); `text` is still
   * what is read (live region, screen reader).
   */
  readonly phoneText?: string;
  readonly tag: "NASA" | null;
  /** "worked from NASA's Miss distance" where a number is derived. */
  readonly note: string | null;
}

/** The Earth caption shows until this share of the way from the Earth stop to the Moon stop. */
export const EARTH_CAPTION_END = 0.5;
/** The Moon caption shows from this share of the Earth-to-Moon stretch before the Moon stop. */
export const MOON_CAPTION_LEAD = 0.1;
/** The Today caption shows no earlier than this share of the way from the Moon stop to Today. */
export const TODAY_CAPTION_EARLIEST = 0.65;
/** The quiet stretch before the Today caption, as a share of the Moon-to-Today stretch. */
export const TODAY_CAPTION_GAP = 0.1;
/** How far inside the frame (of the half-width and half-height) the closest NEO must be. */
export const IN_FRAME_SHARE = 0.85;

/** At or within this of the Earth stop, the pull-back has started from Earth. */
const AT_EARTH_EPSILON = 0.01;

const SCAN_STEP = 0.0025;

interface CaptionWindows {
  readonly earthEnd: number;
  readonly moonStart: number;
  /** Infinity on a day with no Today caption: the Moon's holds to the end. */
  readonly moonEnd: number;
  /** Null on a day with no Today caption. */
  readonly todayStart: number | null;
}

const windowsCache = new WeakMap<CameraTrack, Map<boolean, CaptionWindows>>();

function stopPosition(track: CameraTrack, kind: "earth" | "moon"): number | null {
  return track.trackStops.find((stop) => stop.kind === kind)?.trackPosition ?? null;
}

function closestNeoStop(track: CameraTrack): NeoViewStop | null {
  let best: NeoViewStop | null = null;
  for (const stop of track.neoStops) {
    if (best === null || stop.neoDistance < best.neoDistance) best = stop;
  }
  return best;
}

interface Projected {
  /** Normalized: -1 at the left edge, 1 at the right. */
  readonly nx: number;
  /** Normalized: -1 at the bottom edge, 1 at the top. */
  readonly ny: number;
}

/**
 * Which way the camera looks at Earth, beyond the track's own pose: its azimuth about Earth's
 * axis (atan2(x, z) of its position; the track's pose is 0) and how far its elevation is from
 * the track's at this track position (a drag adds one; it settles back). The camera always
 * looks at Earth's center from the track's distance.
 */
export interface CameraView {
  readonly azimuth: number;
  readonly elevationOffset: number;
}

/** The track's own pose: not turned. */
export const TRACK_VIEW: CameraView = { azimuth: 0, elevationOffset: 0 };

/**
 * Where a point (Earth radii, Earth at the origin) falls on the frame from the camera at track
 * position `u`, turned by `view`: the camera looks at Earth's center and up is +Y.
 */
function projectFromView(
  track: CameraTrack,
  u: number,
  view: CameraView,
  point: { readonly x: number; readonly y: number; readonly z: number },
): Projected | null {
  const d = distanceAtTrackPosition(track, u);
  const e = elevationAtTrackPosition(track, u) + view.elevationOffset;
  const a = view.azimuth;
  const cam = { x: d * Math.cos(e) * Math.sin(a), y: d * Math.sin(e), z: d * Math.cos(e) * Math.cos(a) };
  const v = { x: point.x - cam.x, y: point.y - cam.y, z: point.z - cam.z };
  // Forward is toward Earth, -cam/d; right is (cos a, 0, -sin a); up is right × back:
  // (-sin e sin a, cos e, -sin e cos a).
  const depth = -(v.x * cam.x + v.y * cam.y + v.z * cam.z) / d;
  if (!(depth > 1e-9)) return null;
  const right = v.x * Math.cos(a) - v.z * Math.sin(a);
  const up = -v.x * Math.sin(e) * Math.sin(a) + v.y * Math.cos(e) - v.z * Math.sin(e) * Math.cos(a);
  const tanHalf = Math.tan((track.fovDeg * Math.PI) / 360);
  const aspect = track.aspect > 0 ? track.aspect : 1;
  return {
    nx: right / (depth * tanHalf * aspect),
    ny: up / (depth * tanHalf),
  };
}

function inFrame(p: Projected | null): boolean {
  return p !== null && Math.abs(p.nx) <= IN_FRAME_SHARE && Math.abs(p.ny) <= IN_FRAME_SHARE;
}

function captionWindows(track: CameraTrack, hasToday: boolean): CaptionWindows {
  let byToday = windowsCache.get(track);
  const cached = byToday?.get(hasToday);
  if (cached) return cached;

  const a = stopPosition(track, "earth") ?? 0;
  const m = stopPosition(track, "moon") ?? getTodayStop(track).trackPosition;
  const t = getTodayStop(track).trackPosition;
  const earthEnd = a + EARTH_CAPTION_END * (m - a);
  const moonStart = m - MOON_CAPTION_LEAD * (m - a);

  let windows: CaptionWindows;
  const neo = hasToday ? closestNeoStop(track) : null;
  if (!neo || !(t > m)) {
    windows = { earthEnd, moonStart, moonEnd: Infinity, todayStart: null };
  } else {
    // The Today caption waits until the closest NEO is in frame.
    let todayStart = m + TODAY_CAPTION_EARLIEST * (t - m);
    while (todayStart < t && !inFrame(projectFromView(track, todayStart, TRACK_VIEW, neo.neoCenter))) {
      todayStart += SCAN_STEP;
    }
    todayStart = Math.min(todayStart, t);
    const moonEnd = Math.max(m, todayStart - TODAY_CAPTION_GAP * (t - m));
    windows = { earthEnd, moonStart, moonEnd, todayStart };
  }

  if (!byToday) {
    byToday = new Map();
    windowsCache.set(track, byToday);
  }
  byToday.set(hasToday, windows);
  return windows;
}

function hasTodayCaption(track: CameraTrack, closest: ClosestNeo | null): boolean {
  return closest !== null && hasTodayStop(track);
}

function earthWords(track: CameraTrack, closest: ClosestNeo | null): PullbackCaption {
  const caption = captionAt(track, stopPosition(track, "earth") ?? 0, closest);
  return { id: "earth", text: caption.text, tag: caption.tag, note: caption.note };
}

/** Called only on a track with a Moon stop. */
function moonWords(track: CameraTrack, moonU: number, closest: ClosestNeo | null): PullbackCaption {
  const caption = captionAt(track, moonU, closest);
  return { id: "moon", text: caption.text, tag: caption.tag, note: caption.note };
}

function todayWords(closest: ClosestNeo): PullbackCaption {
  return {
    id: "today",
    text: closestTodayLine(closest.name, closest.lunarDistances),
    tag: "NASA",
    note: null,
  };
}

/** The caption for a camera at track position `u` during beat 2's pull-back, or none. */
export function pullbackCaptionAt(
  track: CameraTrack,
  u: number,
  closest: ClosestNeo | null,
): PullbackCaption | null {
  if (!Number.isFinite(u) || track.trackStops.length === 0) return null;
  const hasToday = hasTodayCaption(track, closest);
  const w = captionWindows(track, hasToday);
  if (u < w.earthEnd) return earthWords(track, closest);
  if (w.todayStart !== null && closest && u >= w.todayStart) return todayWords(closest);
  const moonU = stopPosition(track, "moon");
  if (u >= w.moonStart && u < w.moonEnd && moonU !== null) return moonWords(track, moonU, closest);
  return null;
}

/** Under reduced motion: beat 2's final still frame shows every caption at once, as still lines. */
export function pullbackStillLines(
  track: CameraTrack,
  closest: ClosestNeo | null,
): readonly PullbackCaption[] {
  if (track.trackStops.length === 0) return [];
  const lines: PullbackCaption[] = [earthWords(track, closest)];
  const moonU = stopPosition(track, "moon");
  if (moonU !== null) lines.push(moonWords(track, moonU, closest));
  if (closest && hasTodayCaption(track, closest)) lines.push(todayWords(closest));
  return lines;
}

/**
 * Whether beat 2's pull-back has started from Earth. A replay from farther out first eases
 * back to Earth; no caption shows on that way back.
 */
export function pullbackHasStarted(track: CameraTrack, u: number): boolean {
  const earth = stopPosition(track, "earth");
  return earth !== null && u <= earth + AT_EARTH_EPSILON;
}

// ---------------------------------------------------------------------------
// Where a caption goes
// ---------------------------------------------------------------------------

export interface CaptionBox {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}

export type CaptionPlacement =
  | {
      readonly kind: "beside";
      readonly box: CaptionBox;
      /** Which side of its thing the caption is on (its accent faces the thing). */
      readonly side: "left" | "right";
      /** The Moon's caption: which place round the ring (hand it back as `moonHold.place`). */
      readonly place?: number;
    }
  | {
      /**
       * No place beside its thing clear for the whole showing: the thing's place cannot be worked
       * out (the picture drawn compressed; for the closest NEO, the camera's view unknown), or
       * every place beside it is off screen, over Earth or in a NEO's name row somewhere.
       */
      readonly kind: "bottom-edge";
      readonly box: CaptionBox;
    }
  | {
      /** Nowhere on screen is clear of Earth's disc: not drawn (the live region still reads it). */
      readonly kind: "hidden";
    };

/** Kept clear at the bottom for Skip, Next and the distance line beside them. */
export const CAPTION_SAFE_BOTTOM_PX = 76;
/** Kept clear at the top for the title card and the list button. */
export const CAPTION_SAFE_TOP_PX = 104;
const EDGE_PX = 16;
/** Between a caption and the thing it names. */
const GAP_PX = 14;
/**
 * Across and up (or down) from a NEO's marker to the caption's nearest corner, tried nearest
 * first: off the marker's own row, so its name pill keeps it; farther when that place is another
 * NEO's name row. Every one is within 40 px of the marker (at most 37 px).
 */
const MARKER_OFFSETS_PX: readonly (readonly [number, number])[] = [
  [10, 10],
  [18, 18],
  [26, 26],
  [10, 34],
  [4, 36],
];
/** The caption is nearer its own marker than any other NEO's, by at least this. */
const OWN_MARKER_MARGIN_PX = 8;
/** The step of the slide along the bottom edge, away from Earth's disc. */
const BOTTOM_SLIDE_STEP_PX = 8;
/** A NEO's name pill sits in its marker's row: this far above and below the marker... */
export const NAME_ROW_HALF_HEIGHT_PX = 14;
/** ...and up to this far either side of it (the widest name pill, with its gap). */
export const NAME_ROW_REACH_PX = 250;
/** In beat 3 the light's arrival line sits under each name pill: this much farther below. */
export const ARRIVAL_ROW_PX = 22;
/** Earth's label (`EarthPip`) sits centered under Earth's disc: at most this wide... */
const EARTH_LABEL_HALF_WIDTH_PX = 120;
/** ...and this tall, from just under the disc. */
const EARTH_LABEL_HEIGHT_PX = 30;

function focalPx(track: CameraTrack, heightPx: number): number {
  return heightPx / 2 / Math.tan((track.fovDeg * Math.PI) / 360);
}

/** The radius of Earth's drawn disc, in px, from track position `u`. */
export function earthDiscRadiusPx(track: CameraTrack, u: number, heightPx: number): number {
  const d = distanceAtTrackPosition(track, u);
  const ratio = track.earthRadius / d;
  if (!(ratio < 1)) return heightPx;
  return focalPx(track, heightPx) * Math.tan(Math.asin(ratio));
}

/** How far right of Earth's center the Moon's ring crosses Earth's height, in px (true layout). */
export function moonRingRadiusPx(track: CameraTrack, u: number, heightPx: number): number {
  return (focalPx(track, heightPx) * track.moonOrbitRadius) / distanceAtTrackPosition(track, u);
}

export interface NeoScreenPoint {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly closest: boolean;
}

/** Every NEO's marker on screen from the camera at `u`, turned by `view` (those in front of it). */
export function neoScreenPoints(
  track: CameraTrack,
  u: number,
  viewport: { readonly width: number; readonly height: number },
  view: CameraView = TRACK_VIEW,
): readonly NeoScreenPoint[] {
  const closest = closestNeoStop(track);
  const points: NeoScreenPoint[] = [];
  for (const stop of track.neoStops) {
    const p = projectFromView(track, u, view, stop.neoCenter);
    if (!p) continue;
    points.push({
      id: stop.neoId,
      x: ((p.nx + 1) / 2) * viewport.width,
      y: ((1 - p.ny) / 2) * viewport.height,
      closest: stop === closest,
    });
  }
  return points;
}

function intersects(a: CaptionBox, b: CaptionBox): boolean {
  return a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
}

export interface PlaceCaptionInput {
  readonly id: PullbackCaptionId;
  readonly track: CameraTrack;
  readonly u: number;
  readonly viewport: { readonly width: number; readonly height: number };
  /** The caption's measured size, in CSS px. */
  readonly size: { readonly width: number; readonly height: number };
  /** Kept clear at the top (the title card's bottom edge, measured); default `CAPTION_SAFE_TOP_PX`. */
  readonly safeTopPx?: number;
  /**
   * Which way the camera looks, read from the camera as it is (a drag, in this beat or before
   * it, turns it): the NEOs' markers and the Moon's ring are projected from it. Null when it
   * cannot be read: the closest NEO's caption then goes on the bottom edge.
   */
  readonly view: CameraView | null;
  /**
   * The Scene's Distances setting (`distanceMode`, 0 true to 1 compressed). Where the picture is
   * drawn compressed, the NEOs, the Moon's ring and the camera are not where the track puts
   * them, so no caption is placed beside its thing there: it goes on the bottom edge.
   */
  readonly distanceMode: number;
  /**
   * The Moon's caption: the place round the ring it holds this showing (as `place` came back
   * from the last placement; null on the bottom edge), and whether to hold it without asking
   * again (while the visitor's input is moving the camera: a drag re-chooses once, after it).
   */
  readonly moonHold?: { readonly place: number | null; readonly hold: boolean };
}

/** Samples of a caption's stretch of the track when deciding, once, where it shows for all of it. */
const WINDOW_SAMPLES = 120;
/** Above this layout the picture counts as drawn compressed (as the tour's compressed label has it). */
const DRAWN_COMPRESSED_LAYOUT = 0.01;
/** Places tried round the Moon's ring: this many points on it. */
const RING_POINTS = 24;

function drawnCompressedAt(input: PlaceCaptionInput, u: number): boolean {
  return effectiveLayout(input.track, u, input.distanceMode, null) > DRAWN_COMPRESSED_LAYOUT;
}

function boxHitsCircle(box: CaptionBox, cx: number, cy: number, r: number): boolean {
  const nx = Math.max(box.x0, Math.min(cx, box.x1));
  const ny = Math.max(box.y0, Math.min(cy, box.y1));
  return Math.hypot(nx - cx, ny - cy) < r;
}

function boxToPoint(box: CaptionBox, p: { readonly x: number; readonly y: number }): number {
  const dx = Math.max(box.x0 - p.x, 0, p.x - box.x1);
  const dy = Math.max(box.y0 - p.y, 0, p.y - box.y1);
  return Math.hypot(dx, dy);
}

function sampleAt(a: number, b: number, i: number): number {
  return a + ((b - a) * i) / WINDOW_SAMPLES;
}

/**
 * Where one desktop caption goes (a phone's captions sit in the bottom stack, drawn by CSS):
 * beside its thing; else on the bottom edge, slid along it clear of Earth's disc; else hidden.
 * Never over Earth's disc or the Earth label under it. The closest NEO's caption also keeps out
 * of every other NEO's name row and nearer its own marker than any other, so it neither pushes
 * another name off nor reads as naming the wrong NEO; the Moon's keeps out of every NEO's.
 *
 * Each caption's kind of place is decided once for its whole stretch of the track, so it never
 * jumps back and forth while it shows:
 * - The Moon's sits at one place round the ring that is clear all through its stretch, else on
 *   the bottom edge all through.
 * - The closest NEO's sits beside its marker if a place beside it is clear all through, else on
 *   the bottom edge all through.
 * - Earth's shows from the Earth stop, where on a small window the disc leaves no clear place: it
 *   may wait (hidden), and once shown it moves at most once (bottom edge to beside the disc, or
 *   beside to the bottom edge where the picture becomes compressed), never hidden again.
 */
export function placePullbackCaption(input: PlaceCaptionInput): CaptionPlacement {
  const { id, u, viewport, size } = input;
  if (!(viewport.width > 0 && viewport.height > 0 && size.width > 0 && size.height > 0)) {
    return { kind: "hidden" };
  }
  if (id === "earth") {
    const kind = earthPlanAt(input, u);
    if (kind === "hidden") return { kind: "hidden" };
    if (kind === "bottom-edge") return bottomEdgeAt(input, u);
    const beside = besideAt(input, u);
    return beside ? { kind: "beside", ...beside } : bottomEdgeAt(input, u);
  }
  if (id === "moon") {
    const held = input.moonHold;
    let k: number | null;
    if (held?.hold) {
      k = held.place;
    } else {
      const places = moonPlaces(input);
      k = held?.place != null && places.includes(held.place) ? held.place : (places[0] ?? null);
    }
    const frame = k === null ? null : candidatesAt(input, u);
    const c = frame && k !== null ? frame.list[k] : undefined;
    if (c && Number.isFinite(c.box.x0)) return { kind: "beside", ...c, place: k! };
    return bottomEdgeAt(input, u);
  }
  // Beat 3 holds the camera still: its caption is placed for where the camera is, not a stretch.
  if (id !== "light" && !besideAllThrough(input)) return bottomEdgeAt(input, u);
  const beside = besideAt(input, u);
  return beside ? { kind: "beside", ...beside } : bottomEdgeAt(input, u);
}

const planCache = new WeakMap<CameraTrack, Map<string, unknown>>();

/** A decision for a caption's whole stretch, kept per track and per everything it depends on. */
function cachedPlan<T>(input: PlaceCaptionInput, withView: boolean, make: () => T): T {
  const { track, viewport, size, view } = input;
  const key = [
    input.id,
    viewport.width,
    viewport.height,
    size.width,
    size.height,
    input.safeTopPx ?? "",
    input.distanceMode,
    withView ? (view ? `${view.azimuth},${view.elevationOffset}` : "none") : "",
  ].join("|");
  let byKey = planCache.get(track);
  if (byKey?.has(key)) return byKey.get(key) as T;
  const plan = make();
  if (!byKey) {
    byKey = new Map();
    planCache.set(track, byKey);
  }
  if (byKey.size > 256) byKey.clear();
  byKey.set(key, plan);
  return plan;
}

/** Whether a place beside the closest NEO's marker is clear at every sample of its stretch. */
function besideAllThrough(input: PlaceCaptionInput): boolean {
  return cachedPlan(input, true, () => {
    const [a, b] = captionStretch(input.track, "today");
    for (let i = 0; i <= WINDOW_SAMPLES; i += 1) if (!besideAt(input, sampleAt(a, b, i))) return false;
    return true;
  });
}

/**
 * The places round the Moon's ring that are clear at every sample of its stretch (for this view),
 * in the order they are preferred; empty when none is (then it is on the bottom edge all through).
 * The caption takes one and keeps it for the whole showing.
 */
function moonPlaces(input: PlaceCaptionInput): readonly number[] {
  return cachedPlan(input, true, () => {
    const [a, b] = captionStretch(input.track, "moon");
    let clear: number[] | null = null;
    for (let i = 0; i <= WINDOW_SAMPLES; i += 1) {
      const frame = candidatesAt(input, sampleAt(a, b, i));
      if (!frame) return [];
      const fits = frame.list.map((c) => frame.fits(c.box));
      clear = (clear ?? frame.list.map((_, k) => k)).filter((k) => fits[k]);
      if (clear.length === 0) return [];
    }
    return clear ?? [];
  });
}

interface EarthPlan {
  /** Track positions where the kind changes, and the kind from there on. */
  readonly segments: readonly { readonly from: number; readonly kind: CaptionPlacement["kind"] }[];
  /** Where it waits hidden: the sample before it shows (from there it shows once clear), else null. */
  readonly waitFrom: number | null;
}

/**
 * Earth's caption over its stretch: shown from the first sample from which it can stay shown,
 * and moving at most once after that (never hidden again).
 */
function earthPlanAt(input: PlaceCaptionInput, u: number): CaptionPlacement["kind"] {
  const plan = cachedPlan<EarthPlan>(input, false, () => {
    const [a, b] = captionStretch(input.track, "earth");
    const n = WINDOW_SAMPLES;
    const at = (i: number) => sampleAt(a, b, i);
    const B: boolean[] = [];
    const E: boolean[] = [];
    for (let i = 0; i <= n; i += 1) {
      B.push(besideAt(input, at(i)) !== null);
      E.push(bottomEdgeAt(input, at(i)).kind !== "hidden");
    }
    const all = (xs: boolean[], from: number, to: number) => xs.slice(from, to).every(Boolean);
    // Where the last run of "beside is clear" starts (n + 1 if it is not clear at the end).
    let finalB = n + 1;
    while (finalB > 0 && B[finalB - 1]) finalB -= 1;
    // Shown from the earliest sample `s` from which one of these holds to the end, tried in
    // this order: beside all through; the bottom edge, then beside; beside, then the bottom edge
    // (where the picture becomes compressed); the bottom edge all through.
    for (let s = 0; s <= n; s += 1) {
      const from = s === 0 ? -Infinity : at(s);
      const before = s === 0 ? [] : [{ from: -Infinity, kind: "hidden" as const }];
      if (finalB <= s) return { waitFrom: s > 0 ? at(s - 1) : null, segments: [...before, { from, kind: "beside" }] };
      if (finalB <= n && all(E, s, finalB)) {
        return { waitFrom: s > 0 ? at(s - 1) : null, segments: [...before, { from, kind: "bottom-edge" }, { from: at(finalB), kind: "beside" }] };
      }
      if (B[s]) {
        let m = s;
        while (m <= n && B[m]) m += 1;
        if (all(E, m, n + 1)) {
          return { waitFrom: s > 0 ? at(s - 1) : null, segments: [...before, { from, kind: "beside" }, { from: at(m), kind: "bottom-edge" }] };
        }
      }
      if (all(E, s, n + 1)) return { waitFrom: s > 0 ? at(s - 1) : null, segments: [...before, { from, kind: "bottom-edge" }] };
    }
    return { waitFrom: null, segments: [{ from: -Infinity, kind: "hidden" }] };
  });
  let kind: CaptionPlacement["kind"] = "hidden";
  for (const s of plan.segments) if (u >= s.from) kind = s.kind;
  // Waiting: show as soon as the first place is clear, not only from the next sample (samples
  // are far apart in time where the pull-back eases in). The disc only shrinks from here.
  const first = plan.segments[1];
  if (kind === "hidden" && first && plan.waitFrom !== null && u > plan.waitFrom) {
    const clear = first.kind === "beside" ? besideAt(input, u) !== null : bottomEdgeAt(input, u).kind !== "hidden";
    if (clear) return first.kind;
  }
  return kind;
}

/** Whether the track ends at a Today stop with NEOs (a closest NEO's caption can show). */
function hasTodayStop(track: CameraTrack): boolean {
  return getTodayStop(track).kind === "today" && track.neoStops.length > 0;
}

/** The stretch of the track over which a caption shows. */
function captionStretch(track: CameraTrack, id: PullbackCaptionId): readonly [number, number] {
  const end = getTodayStop(track).trackPosition;
  const w = captionWindows(track, hasTodayStop(track));
  if (id === "earth") return [stopPosition(track, "earth") ?? 0, w.earthEnd];
  if (id === "moon") return [w.moonStart, Math.min(w.moonEnd, end)];
  return [w.todayStart ?? end, end];
}

interface EarthZone {
  readonly cx: number;
  readonly cy: number;
  readonly rE: number;
  readonly clearOfEarth: (box: CaptionBox) => boolean;
}

function earthZone(input: PlaceCaptionInput, u: number): EarthZone {
  const { track, viewport } = input;
  const cx = viewport.width / 2;
  const cy = viewport.height / 2;
  const rE = earthDiscRadiusPx(track, u, viewport.height);
  const earthLabel: CaptionBox = {
    x0: cx - EARTH_LABEL_HALF_WIDTH_PX,
    y0: cy + rE + 2,
    x1: cx + EARTH_LABEL_HALF_WIDTH_PX,
    y1: cy + rE + 2 + EARTH_LABEL_HEIGHT_PX,
  };
  return {
    cx,
    cy,
    rE,
    clearOfEarth: (box) =>
      box.x0 >= EDGE_PX &&
      box.x1 <= viewport.width - EDGE_PX &&
      !boxHitsCircle(box, cx, cy, rE) &&
      !intersects(box, earthLabel),
  };
}

/** The bottom edge, just above Skip and Next: centered, else slid aside until clear of the disc. */
function bottomEdgeAt(input: PlaceCaptionInput, u: number): CaptionPlacement {
  const { viewport, size } = input;
  const { clearOfEarth } = earthZone(input, u);
  const centered = bottomEdgeBox(viewport, size);
  const minX = EDGE_PX;
  const maxX = viewport.width - EDGE_PX - size.width;
  for (let shift = 0; centered.x0 - shift >= minX || centered.x0 + shift <= maxX; shift += BOTTOM_SLIDE_STEP_PX) {
    for (const x0 of shift === 0 ? [centered.x0] : [centered.x0 + shift, centered.x0 - shift]) {
      if (x0 < minX || x0 > maxX) continue;
      const box = { ...centered, x0, x1: x0 + size.width };
      if (clearOfEarth(box)) return { kind: "bottom-edge", box };
    }
  }
  // The steps from the center can miss the very ends of the edge: try them too.
  for (const x0 of [minX, maxX]) {
    if (x0 < minX || x0 > maxX) continue;
    const box = { ...centered, x0, x1: x0 + size.width };
    if (clearOfEarth(box)) return { kind: "bottom-edge", box };
  }
  return { kind: "hidden" };
}

type Candidate = { readonly box: CaptionBox; readonly side: "left" | "right" };

/**
 * The places beside the caption's thing with the camera at `u`, in the order they are tried,
 * and the test a place must pass; null where none can be worked out (the picture drawn
 * compressed, the camera's view unknown for the closest NEO, or its marker behind the camera).
 */
function candidatesAt(
  input: PlaceCaptionInput,
  u: number,
): { readonly list: readonly Candidate[]; readonly fits: (box: CaptionBox) => boolean } | null {
  if (drawnCompressedAt(input, u)) return null;
  const { id, track, viewport, size } = input;
  const safeTop = Math.max(input.safeTopPx ?? CAPTION_SAFE_TOP_PX, EDGE_PX);
  const H = viewport.height;
  const w = size.width;
  const h = size.height;
  const { cx, cy, rE, clearOfEarth } = earthZone(input, u);
  const inFrameAndClear = (box: CaptionBox): boolean =>
    clearOfEarth(box) && box.y0 >= safeTop && box.y1 <= H - CAPTION_SAFE_BOTTOM_PX;
  const at = (x0: number, y0: number, side: "left" | "right"): Candidate => ({
    box: { x0, y0, x1: x0 + w, y1: y0 + h },
    side,
  });
  const nameRow = (p: { readonly x: number; readonly y: number }): CaptionBox => ({
    x0: p.x - NAME_ROW_REACH_PX,
    x1: p.x + NAME_ROW_REACH_PX,
    y0: p.y - NAME_ROW_HALF_HEIGHT_PX,
    y1: p.y + NAME_ROW_HALF_HEIGHT_PX,
  });

  switch (id) {
    case "earth": {
      // Right or left of the disc at its height (centered on it, else just above); else off its
      // upper or lower shoulder.
      const d = (rE + GAP_PX) * Math.SQRT1_2;
      const list = [
        at(cx + rE + GAP_PX, cy - h / 2, "right"),
        at(cx + rE + GAP_PX, cy - 4 - h, "right"),
        at(cx - rE - GAP_PX - w, cy - h / 2, "left"),
        at(cx - rE - GAP_PX - w, cy - 4 - h, "left"),
        at(cx + d, cy - d - h, "right"),
        at(cx - d - w, cy - d - h, "left"),
        at(cx + d, cy + d, "right"),
        at(cx - d - w, cy + d, "left"),
      ];
      return { list, fits: inFrameAndClear };
    }
    case "moon": {
      // Points round the ring, from where it crosses Earth's height on the right, then the left,
      // then upward and downward from those; outside the ring at each, then just inside it. Clear
      // of every NEO's name row.
      const view = input.view ?? TRACK_VIEW;
      const rows = neoScreenPoints(track, u, viewport, view).map(nameRow);
      const order: number[] = [0, RING_POINTS / 2];
      for (let k = 1; k < RING_POINTS / 2; k += 1) {
        order.push(k, RING_POINTS - k, RING_POINTS / 2 - k, RING_POINTS / 2 + k);
      }
      const seen = new Set<number>();
      const outside: Candidate[] = [];
      const inside: Candidate[] = [];
      for (const k of order) {
        if (seen.has(k)) continue;
        seen.add(k);
        // The ring's rightmost point on screen is at angle -azimuth.
        const t = -view.azimuth + (2 * Math.PI * k) / RING_POINTS;
        const r = track.moonOrbitRadius;
        const p = projectFromView(track, u, view, { x: r * Math.cos(t), y: 0, z: r * Math.sin(t) });
        const px = p ? ((p.nx + 1) / 2) * viewport.width : NaN;
        const py = p ? ((1 - p.ny) / 2) * H : NaN;
        const len = Math.hypot(px - cx, py - cy);
        if (!(len > 0)) {
          // Not placeable here (behind the camera): it keeps its index and never fits.
          outside.push(at(NaN, NaN, "right"));
          inside.push(at(NaN, NaN, "right"));
          continue;
        }
        const dx = (px - cx) / len;
        const dy = (py - cy) / len;
        outside.push(awayFrom(px, py, dx, dy, w, h));
        inside.push(awayFrom(px, py, -dx, -dy, w, h));
      }
      return {
        list: [...outside, ...inside],
        fits: (box) => inFrameAndClear(box) && !rows.some((row) => intersects(box, row)),
      };
    }
    // Beat 3's jet line names the closest NEO too: it is placed as the Today caption is.
    case "today":
    case "light": {
      if (!input.view) return null;
      const points = neoScreenPoints(track, u, viewport, input.view);
      const marker = points.find((p) => p.closest);
      if (!marker) return null;
      const others = points.filter((p) => !p.closest);
      // Beat 3 stacks the light's arrival line under every name, the closest's own included.
      const rows =
        id === "light"
          ? points.map((p) => {
              const row = nameRow(p);
              return { ...row, y1: row.y1 + ARRIVAL_ROW_PX };
            })
          : others.map(nameRow);
      const list: Candidate[] = [];
      // Off the marker's row, so its own name pill keeps it: nearest first.
      for (const [across, up] of MARKER_OFFSETS_PX) {
        const right = marker.x + across;
        const left = marker.x - across - w;
        const below = marker.y + up;
        const above = marker.y - up - h;
        list.push(at(right, below, "right"), at(left, below, "left"), at(right, above, "right"), at(left, above, "left"));
      }
      return {
        list,
        fits: (box) => {
          if (!inFrameAndClear(box) || rows.some((row) => intersects(box, row))) return false;
          const own = boxToPoint(box, marker);
          return others.every((p) => boxToPoint(box, p) >= own + OWN_MARKER_MARGIN_PX);
        },
      };
    }
  }
}

/**
 * A caption box GAP_PX from the point (px, py), away from it along (dx, dy): its nearest edge or
 * corner faces the point.
 */
function awayFrom(px: number, py: number, dx: number, dy: number, w: number, h: number): Candidate {
  const m = Math.max(Math.abs(dx), Math.abs(dy));
  const sx = dx / m;
  const sy = dy / m;
  const ax = px + dx * GAP_PX;
  const ay = py + dy * GAP_PX;
  const x0 = ax - (w * (1 - sx)) / 2;
  const y0 = ay - (h * (1 - sy)) / 2;
  return { box: { x0, y0, x1: x0 + w, y1: y0 + h }, side: dx >= 0 ? "right" : "left" };
}

/** The first clear place beside the caption's thing with the camera at `u`, or null. */
function besideAt(input: PlaceCaptionInput, u: number): Candidate | null {
  const frame = candidatesAt(input, u);
  return frame?.list.find((c) => frame.fits(c.box)) ?? null;
}

/** Centered on the bottom edge, just above Skip and Next (a caption with no place beside its thing). */
function bottomEdgeBox(
  viewport: { readonly width: number; readonly height: number },
  size: { readonly width: number; readonly height: number },
): CaptionBox {
  const x0 = Math.max(EDGE_PX, (viewport.width - size.width) / 2);
  const y1 = viewport.height - CAPTION_SAFE_BOTTOM_PX + 8;
  return { x0, y0: y1 - size.height, x1: x0 + size.width, y1 };
}

// ---------------------------------------------------------------------------
// The distance line and the live region
// ---------------------------------------------------------------------------

export interface PullbackDistanceLine {
  readonly heading: string;
  readonly amount: string;
}

/**
 * The quiet line on the bottom edge: the camera's distance from Earth in km and lunar distances,
 * under the readout's heading. While the picture is drawn compressed a distance would be read
 * off a picture that is not to scale (Vision principle 3, the readout's rule), and the Scene's
 * own label already says "Distances compressed": no line then.
 */
export function pullbackDistanceLine(
  track: CameraTrack,
  u: number,
  drawnCompressed: boolean,
): PullbackDistanceLine | null {
  if (drawnCompressed) return null;
  const readout = cameraReadout(distanceAtTrackPosition(track, u));
  return {
    heading: READOUT_HEADING,
    amount: distanceAmountLine(readout.kilometers, readout.lunarDistances),
  };
}

// ---------------------------------------------------------------------------
// Beat 3: the jet line and the clock (guided-tour 04)
// ---------------------------------------------------------------------------

/**
 * Beat 3's one caption, the beat's "how far" lesson for the closest NEO: its light time and a
 * passenger jet's (900 km/h), worked from NASA's Miss distance. None on a day with no NEOs.
 */
export function lightBeatCaption(closest: ClosestNeo | null): PullbackCaption | null {
  if (!closest) return null;
  const kilometers = closest.lunarDistances * LUNAR_DISTANCE_KM;
  return {
    id: "light",
    text: jetCaption(closest.name, lightTravelSeconds(kilometers), kilometers),
    phoneText: jetPhoneCaption(kilometers),
    tag: "NASA",
    note: WORKED_FROM_NOTE,
  };
}

export interface LightClockLine {
  readonly heading: string;
  readonly amount: string;
  /** The whole line, as read: "Light time: 1.3 s · 1x light speed". */
  readonly text: string;
}

/**
 * Beat 3's clock on the bottom edge, in place of beat 2's distance line: the light time traveled
 * and the rate's multiple, named at every rate.
 */
export function lightClockLine(ruler: {
  readonly traveledLightSeconds: number;
  readonly multiple: number;
}): LightClockLine {
  return {
    heading: LIGHT_CLOCK_HEADING,
    amount: tourClockAmount(ruler.traveledLightSeconds, ruler.multiple),
    text: tourClockLine(ruler.traveledLightSeconds, ruler.multiple),
  };
}

/**
 * What the polite live region holds: the caption on screen, read as one line with its tag and
 * note, or nothing. It changes only when a caption appears or goes (a removal is not read), so
 * each caption is read once as it appears; the still lines of reduced motion are read together,
 * once, when the beat cuts to its final frame.
 */
export function liveCaptionText(captions: readonly PullbackCaption[]): string {
  return captions.map((c) => captionSpokenText(c.text, c.tag, c.note)).join(" ");
}
