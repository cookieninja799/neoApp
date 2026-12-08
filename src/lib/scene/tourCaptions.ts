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
import { READOUT_HEADING, closestTodayLine } from "@/lib/scene/copy.opening";
import { captionSpokenText, distanceAmountLine } from "@/lib/scene/copy.tourPullback";
import { captionAt } from "@/lib/scene/opening";
import { cameraReadout, distanceAtTrackPosition } from "@/lib/scene/readout";
import type { ClosestNeo } from "@/lib/scene/sceneState";
import {
  elevationAtTrackPosition,
  getTodayStop,
  type CameraTrack,
  type NeoViewStop,
} from "@/lib/scene/track";

export type PullbackCaptionId = "earth" | "moon" | "today";

export interface PullbackCaption {
  readonly id: PullbackCaptionId;
  readonly text: string;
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
 * Where a point (Earth radii, Earth at the origin) falls on the frame from the track's pose at
 * `u`: the camera looks at Earth's center from the track's elevation, up is +Y, and the
 * azimuth is the track's own (a drag during the beat turns the Scene under this).
 */
function projectFromTrack(
  track: CameraTrack,
  u: number,
  point: { readonly x: number; readonly y: number; readonly z: number },
): Projected | null {
  const d = distanceAtTrackPosition(track, u);
  const e = elevationAtTrackPosition(track, u);
  const cam = { x: 0, y: d * Math.sin(e), z: d * Math.cos(e) };
  const v = { x: point.x - cam.x, y: point.y - cam.y, z: point.z - cam.z };
  // Forward is toward Earth; right is +X; up is (0, cos e, -sin e).
  const depth = -(v.y * Math.sin(e) + v.z * Math.cos(e));
  if (!(depth > 1e-9)) return null;
  const right = v.x;
  const up = v.y * Math.cos(e) - v.z * Math.sin(e);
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
    while (todayStart < t && !inFrame(projectFromTrack(track, todayStart, neo.neoCenter))) {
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
  const today = getTodayStop(track);
  return closest !== null && today.kind === "today" && track.neoStops.length > 0;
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
    }
  | {
      /** No clear place beside its thing (or, for the closest NEO, a drag turned the Scene). */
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
 * Between a caption and a NEO's marker, tried nearest first (diagonal, so the marker's own name
 * pill keeps its row; farther when that place is another NEO's name row).
 */
const MARKER_GAPS_PX = [10, 22, 34] as const;
/** The caption is nearer its own marker than any other NEO's, by at least this. */
const OWN_MARKER_MARGIN_PX = 8;
/** The step of the slide along the bottom edge, away from Earth's disc. */
const BOTTOM_SLIDE_STEP_PX = 8;
/** A NEO's name pill sits in its marker's row: this far above and below the marker... */
export const NAME_ROW_HALF_HEIGHT_PX = 14;
/** ...and up to this far either side of it (the widest name pill, with its gap). */
export const NAME_ROW_REACH_PX = 250;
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

/** Every NEO's marker on screen from the track's pose at `u` (those in front of the camera). */
export function neoScreenPoints(
  track: CameraTrack,
  u: number,
  viewport: { readonly width: number; readonly height: number },
): readonly NeoScreenPoint[] {
  const closest = closestNeoStop(track);
  const points: NeoScreenPoint[] = [];
  for (const stop of track.neoStops) {
    const p = projectFromTrack(track, u, stop.neoCenter);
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

/** The closest NEO's marker on screen from the track's pose at `u`, or null if behind. */
export function closestNeoScreenPoint(
  track: CameraTrack,
  u: number,
  viewport: { readonly width: number; readonly height: number },
): { readonly x: number; readonly y: number } | null {
  return neoScreenPoints(track, u, viewport).find((p) => p.closest) ?? null;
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
   * The visitor dragged during this beat: the Scene has turned, so the closest NEO's marker is
   * no longer where the track's pose puts it, and its caption goes on the bottom edge.
   */
  readonly dragged?: boolean;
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

/**
 * Where one desktop caption goes (a phone's captions sit in the bottom stack, drawn by CSS):
 * beside its thing; else on the bottom edge, slid along it clear of Earth's disc; else hidden.
 * Never over Earth's disc or the Earth label under it. The closest NEO's caption also keeps out
 * of every other NEO's name row and nearer its own marker than any other, so it neither pushes
 * another name off nor reads as naming the wrong NEO.
 */
export function placePullbackCaption(input: PlaceCaptionInput): CaptionPlacement {
  const { id, track, u, viewport, size } = input;
  const safeTop = Math.max(input.safeTopPx ?? CAPTION_SAFE_TOP_PX, EDGE_PX);
  const { width: W, height: H } = viewport;
  const w = size.width;
  const h = size.height;
  if (!(W > 0 && H > 0 && w > 0 && h > 0)) return { kind: "hidden" };

  const cx = W / 2;
  const cy = H / 2;
  const rE = earthDiscRadiusPx(track, u, H);
  const earthLabel: CaptionBox = {
    x0: cx - EARTH_LABEL_HALF_WIDTH_PX,
    y0: cy + rE + 2,
    x1: cx + EARTH_LABEL_HALF_WIDTH_PX,
    y1: cy + rE + 2 + EARTH_LABEL_HEIGHT_PX,
  };
  const clearOfEarth = (box: CaptionBox): boolean =>
    box.x0 >= EDGE_PX &&
    box.x1 <= W - EDGE_PX &&
    !boxHitsCircle(box, cx, cy, rE) &&
    !intersects(box, earthLabel);
  const fits = (box: CaptionBox): boolean =>
    clearOfEarth(box) && box.y0 >= safeTop && box.y1 <= H - CAPTION_SAFE_BOTTOM_PX;

  type Candidate = { readonly box: CaptionBox; readonly side: "left" | "right" };
  const at = (x0: number, y0: number, side: "left" | "right"): Candidate => ({
    box: { x0, y0, x1: x0 + w, y1: y0 + h },
    side,
  });
  // Beside a thing at Earth's height: centered on that height, else just above it.
  const besideRow = (x0: number, side: "left" | "right"): Candidate[] => [
    at(x0, cy - h / 2, side),
    at(x0, cy - 4 - h, side),
  ];

  let candidates: Candidate[] = [];
  let extraFit: (box: CaptionBox) => boolean = () => true;
  switch (id) {
    case "earth": {
      // Right or left of the disc at its height; else off its upper or lower shoulder.
      const d = (rE + GAP_PX) * Math.SQRT1_2;
      candidates = [
        ...besideRow(cx + rE + GAP_PX, "right"),
        ...besideRow(cx - rE - GAP_PX - w, "left"),
        at(cx + d, cy - d - h, "right"),
        at(cx - d - w, cy - d - h, "left"),
        at(cx + d, cy + d, "right"),
        at(cx - d - w, cy + d, "left"),
      ];
      break;
    }
    case "moon": {
      // Where the ring crosses Earth's height: outside it first, else just inside its line.
      const rR = moonRingRadiusPx(track, u, H);
      candidates = [
        ...besideRow(cx + rR + GAP_PX, "right"),
        ...besideRow(cx + rR - GAP_PX - w, "left"),
        ...besideRow(cx - rR - GAP_PX - w, "left"),
        ...besideRow(cx - rR + GAP_PX, "right"),
      ];
      break;
    }
    case "today": {
      if (input.dragged) break;
      const points = neoScreenPoints(track, u, viewport);
      const marker = points.find((p) => p.closest);
      if (!marker) break;
      const others = points.filter((p) => !p.closest);
      const nameRows = others.map((p) => ({
        x0: p.x - NAME_ROW_REACH_PX,
        x1: p.x + NAME_ROW_REACH_PX,
        y0: p.y - NAME_ROW_HALF_HEIGHT_PX,
        y1: p.y + NAME_ROW_HALF_HEIGHT_PX,
      }));
      extraFit = (box) => {
        if (nameRows.some((row) => intersects(box, row))) return false;
        const own = boxToPoint(box, marker);
        return others.every((p) => boxToPoint(box, p) >= own + OWN_MARKER_MARGIN_PX);
      };
      // Diagonal from the marker, so its own name pill keeps its row: nearest first.
      for (const gap of MARKER_GAPS_PX) {
        const right = marker.x + gap;
        const left = marker.x - gap - w;
        const below = marker.y + gap;
        const above = marker.y - gap - h;
        candidates.push(
          at(right, below, "right"),
          at(left, below, "left"),
          at(right, above, "right"),
          at(left, above, "left"),
        );
      }
      break;
    }
  }
  const chosen = candidates.find((c) => fits(c.box) && extraFit(c.box));
  if (chosen) return { kind: "beside", box: chosen.box, side: chosen.side };

  // The bottom edge, just above Skip and Next: centered, else slid toward either side until it
  // is clear of Earth's disc.
  const centered = bottomEdgeBox(viewport, size);
  const minX = EDGE_PX;
  const maxX = W - EDGE_PX - w;
  for (let shift = 0; centered.x0 - shift >= minX || centered.x0 + shift <= maxX; shift += BOTTOM_SLIDE_STEP_PX) {
    for (const x0 of shift === 0 ? [centered.x0] : [centered.x0 + shift, centered.x0 - shift]) {
      if (x0 < minX || x0 > maxX) continue;
      const box = { ...centered, x0, x1: x0 + w };
      if (clearOfEarth(box)) return { kind: "bottom-edge", box };
    }
  }
  return { kind: "hidden" };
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

/**
 * What the polite live region holds: the caption on screen, read as one line with its tag and
 * note, or nothing. It changes only when a caption appears or goes (a removal is not read), so
 * each caption is read once as it appears; the still lines of reduced motion are read together,
 * once, when the beat cuts to its final frame.
 */
export function liveCaptionText(captions: readonly PullbackCaption[]): string {
  return captions.map((c) => captionSpokenText(c.text, c.tag, c.note)).join(" ");
}
