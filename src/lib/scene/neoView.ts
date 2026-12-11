/**
 * The pure parts of the view from a NEO (spec Slice 5): where Earth is from the
 * camera (and so where its edge marker goes), the blend between two camera
 * poses that lets the camera move continuously to, between and away from NEO
 * views, and the track position that matches a camera distance. No `three`, no
 * DOM; plain numbers, so it is tested without a GPU.
 */
import type {
  CameraPose,
  CameraTrack,
  NeoViewCaptionSide,
  TrackVec3,
} from "@/lib/scene/track";

const WORLD_UP: TrackVec3 = { x: 0, y: 1, z: 0 };
const ORIGIN: TrackVec3 = { x: 0, y: 0, z: 0 };

/** How long a move to, between or away from NEO views takes, in seconds (a cut under reduced motion). */
export const NEO_VIEW_MOVE_SEC = 1.4;

/** The Earth edge marker keeps this far (in the half-height unit) inside the frame's edge. */
export const EARTH_MARKER_INSET = 0.12;

function sub(a: TrackVec3, b: TrackVec3): TrackVec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function add(a: TrackVec3, b: TrackVec3): TrackVec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

function scale(a: TrackVec3, k: number): TrackVec3 {
  return { x: a.x * k, y: a.y * k, z: a.z * k };
}

function dot(a: TrackVec3, b: TrackVec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function cross(a: TrackVec3, b: TrackVec3): TrackVec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function length(a: TrackVec3): number {
  return Math.hypot(a.x, a.y, a.z);
}

function unit(a: TrackVec3, fallback: TrackVec3): TrackVec3 {
  const len = length(a);
  if (!Number.isFinite(len) || len === 0) return fallback;
  return scale(a, 1 / len);
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(Math.max(value, 0), 1);
}

// ---------------------------------------------------------------------------
// Where Earth is, seen from the camera
// ---------------------------------------------------------------------------

export interface EarthDirection {
  /** True when Earth's center projects inside the frame. */
  readonly inFrame: boolean;
  /** Angle between the look axis and the direction to Earth, in degrees, 0 to 180. */
  readonly degreesOffAxis: number;
  /** Screen direction of Earth: radians counterclockwise from "right", so pi/2 is straight up. */
  readonly screenAngleRad: number;
  /**
   * Where the edge marker sits, in normalized device coordinates (-1 to 1, +y up): on the frame's
   * edge (inset by `EARTH_MARKER_INSET`) along the screen direction of Earth. Only meaningful
   * when `inFrame` is false.
   */
  readonly edge: { readonly x: number; readonly y: number };
  /**
   * Where Earth's center projects, in normalized device coordinates (-1 to 1, +y up), where its
   * label goes. Only meaningful when `inFrame` is true.
   */
  readonly ndc: { readonly x: number; readonly y: number };
}

/**
 * Where Earth's center is, seen from a camera posed by `pose` (a pinhole camera with +Y up, as
 * `three`'s `lookAt` builds it) with a vertical field of view `fovDeg` and a viewport of `aspect`
 * (width over height).
 */
export function earthDirectionFromPose(
  pose: CameraPose,
  fovDeg: number,
  aspect: number,
  earthCenter: TrackVec3 = ORIGIN,
  inset: number = EARTH_MARKER_INSET
): EarthDirection {
  const forward = unit(sub(pose.lookAt, pose.position), { x: 0, y: 0, z: -1 });
  const right = unit(cross(forward, WORLD_UP), { x: 1, y: 0, z: 0 });
  const up = cross(right, forward);

  const toEarth = sub(earthCenter, pose.position);
  const distance = length(toEarth);
  const xc = dot(toEarth, right);
  const yc = dot(toEarth, up);
  const zc = dot(toEarth, forward);

  const cosOff = distance > 0 ? Math.min(Math.max(zc / distance, -1), 1) : 1;
  const degreesOffAxis = (Math.acos(cosOff) * 180) / Math.PI;

  const tanHalfV = Math.tan((fovDeg * Math.PI) / 360);
  const tanHalfH = tanHalfV * aspect;
  const inFrame =
    zc > 0 && Math.abs(xc / zc) <= tanHalfH && Math.abs(yc / zc) <= tanHalfV;

  const planar = Math.hypot(xc, yc);
  const screenAngleRad = planar > 0 ? Math.atan2(yc, xc) : 0;

  // The ray from the frame's center along that direction, in units where the half height is 1 and
  // the half width is `aspect`, stopped at the inset rectangle.
  const cos = Math.cos(screenAngleRad);
  const sin = Math.sin(screenAngleRad);
  const halfW = Math.max(aspect - inset * aspect, 0);
  const halfH = Math.max(1 - inset, 0);
  const tx = Math.abs(cos) > 1e-12 ? halfW / Math.abs(cos) : Number.POSITIVE_INFINITY;
  const ty = Math.abs(sin) > 1e-12 ? halfH / Math.abs(sin) : Number.POSITIVE_INFINITY;
  const t = Math.min(tx, ty);
  return {
    inFrame,
    degreesOffAxis,
    screenAngleRad,
    edge: { x: (t * cos) / aspect, y: t * sin },
    ndc: zc > 0 ? { x: xc / zc / tanHalfH, y: yc / zc / tanHalfV } : { x: 0, y: 0 },
  };
}

// ---------------------------------------------------------------------------
// The two discs beside the rock (guided tour 05)
// ---------------------------------------------------------------------------

/** The larger of the two discs, in CSS pixels; the smaller is drawn at the true ratio to it. */
export const TWO_DISCS_LARGER_PX = { desktop: 40, phone: 28 } as const;

/** Under this many CSS pixels across, a disc gets a thin ring around it so a visitor sees where it is. */
const DISC_RING_BELOW_PX = 2;

/**
 * The two discs' diameters in CSS pixels: the full Moon as seen from Earth, and Earth as seen from
 * the rock, at their true ratio (`ratioToFullMoon`, Earth's apparent width over the full Moon's).
 * The larger is `largerPx`; the smaller is exactly that times the ratio, never clamped, so the
 * ratio is true even where the smaller is under a pixel (then it needs a ring to be found).
 */
export function twoDiscSizes(
  ratioToFullMoon: number,
  largerPx: number
): {
  readonly moonPx: number;
  readonly earthPx: number;
  readonly moonNeedsRing: boolean;
  readonly earthNeedsRing: boolean;
} {
  const ratio = Number.isFinite(ratioToFullMoon) && ratioToFullMoon > 0 ? ratioToFullMoon : 0;
  const moonPx = ratio > 1 ? largerPx / ratio : largerPx;
  const earthPx = ratio > 1 ? largerPx : largerPx * ratio;
  return {
    moonPx,
    earthPx,
    moonNeedsRing: moonPx < DISC_RING_BELOW_PX,
    earthNeedsRing: earthPx < DISC_RING_BELOW_PX,
  };
}

/**
 * How near, in px, two bodies' labels may sit before they overlap when both hang under their
 * body: a short label is about 40 px wide and 16 px tall, so these leave a gap.
 */
export const SKY_LABEL_CLEAR_PX = { x: 64, y: 22 } as const;

/**
 * Whether the Moon's label goes above the Moon rather than under it. At the far day's distances
 * the Moon sits a few px from Earth in the rock's sky, so both labels under their bodies would
 * print on top of each other; Earth keeps its place under Earth and the Moon's label moves up.
 */
export function moonLabelGoesAbove(
  earthPx: { x: number; y: number } | null,
  moonPx: { x: number; y: number }
): boolean {
  if (!earthPx) return false;
  return (
    Math.abs(moonPx.x - earthPx.x) < SKY_LABEL_CLEAR_PX.x &&
    Math.abs(moonPx.y - earthPx.y) < SKY_LABEL_CLEAR_PX.y
  );
}

/** How far, in px, a sky label sits from its body's center (clear of the Earth pip's ring). */
export const SKY_LABEL_DROP_PX = 10;

/** Where a sky label goes: its body's point in px, the label under it or above it. */
export interface SkyLabelPlace {
  readonly x: number;
  readonly y: number;
  readonly above: boolean;
}

/** What the NEO view draws over the sky in one settled frame. */
export interface SkyOverlay {
  /** Earth's label, when Earth is in frame. */
  readonly earthLabel: SkyLabelPlace | null;
  /** The Moon's label, when the Moon is in frame and in front of the camera. */
  readonly moonLabel: SkyLabelPlace | null;
  /**
   * The edge marker, only when Earth is out of frame: its point on the frame's edge (NDC), and
   * whether the caption is below it (on the bottom edge), so it stays above the caption's top.
   */
  readonly marker: { readonly edge: { readonly x: number; readonly y: number }; readonly belowIsCaption: boolean } | null;
}

/**
 * The labels and edge marker for a settled NEO view frame, from where Earth is (`earthDirectionFromPose`)
 * and where the Moon projects (`Vector3.project`'s NDC, z above 1 behind the far plane or camera).
 */
export function skyOverlay(input: {
  readonly earth: EarthDirection;
  readonly moonNdc: { readonly x: number; readonly y: number; readonly z: number } | null;
  readonly width: number;
  readonly height: number;
  readonly captionSide: NeoViewCaptionSide;
}): SkyOverlay {
  const { earth, moonNdc, width, height, captionSide } = input;
  const toPx = (ndc: { x: number; y: number }) => ({
    x: ((ndc.x + 1) / 2) * width,
    y: ((1 - ndc.y) / 2) * height,
  });
  const earthPx = earth.inFrame ? toPx(earth.ndc) : null;
  const moonInFrame =
    moonNdc !== null && moonNdc.z < 1 && Math.abs(moonNdc.x) <= 1 && Math.abs(moonNdc.y) <= 1;
  const moonPx = moonInFrame ? toPx(moonNdc) : null;
  return {
    earthLabel: earthPx ? { ...earthPx, above: false } : null,
    moonLabel: moonPx ? { ...moonPx, above: moonLabelGoesAbove(earthPx, moonPx) } : null,
    marker: earth.inFrame ? null : { edge: earth.edge, belowIsCaption: captionSide === "bottom" },
  };
}

/** The CSS transform that puts a label's box under its body (or above it), centered on it. */
export function skyLabelTransform(place: SkyLabelPlace): string {
  return place.above
    ? `translate(${place.x}px, ${place.y - SKY_LABEL_DROP_PX}px) translate(-50%, -100%)`
    : `translate(${place.x}px, ${place.y + SKY_LABEL_DROP_PX}px) translate(-50%, 0)`;
}

// ---------------------------------------------------------------------------
// A continuous move between two camera poses
// ---------------------------------------------------------------------------

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function geometricLerp(a: number, b: number, t: number): number {
  const safeA = Math.max(a, Number.MIN_VALUE);
  const safeB = Math.max(b, Number.MIN_VALUE);
  return Math.exp(lerp(Math.log(safeA), Math.log(safeB), t));
}

/** Spherical interpolation of two unit vectors; straight and renormalized when nearly parallel. */
function slerpUnit(a: TrackVec3, b: TrackVec3, t: number): TrackVec3 {
  const cosAngle = Math.min(Math.max(dot(a, b), -1), 1);
  const angle = Math.acos(cosAngle);
  if (angle < 1e-9) {
    return unit(add(scale(a, 1 - t), scale(b, t)), a);
  }
  if (Math.PI - angle < 1e-6) {
    // Opposite: turn about any axis perpendicular to a.
    const axis = unit(cross(a, WORLD_UP), { x: 0, y: 0, z: 1 });
    const turned = Math.PI * t;
    return add(scale(a, Math.cos(turned)), scale(cross(axis, a), Math.sin(turned)));
  }
  const sinAngle = Math.sin(angle);
  return add(
    scale(a, Math.sin((1 - t) * angle) / sinAngle),
    scale(b, Math.sin(t * angle) / sinAngle)
  );
}

/**
 * A pose a fraction `t` (0 to 1) of the way from `from` to `to`, for a move to, between or away
 * from NEO views. The camera's offset from `pivot` (the NEO the move is near the end of, or the
 * start of) turns smoothly and its length changes by the same factor each moment (geometrically),
 * so a move from thousands of Earth radii to four rock radii spends equal time on each power of
 * ten and never jumps. The look-at point moves in a straight line; near and far change
 * geometrically. At `t` 0 it is exactly `from`, at 1 exactly `to`.
 */
export function blendPoses(
  from: CameraPose,
  to: CameraPose,
  pivot: TrackVec3,
  t: number
): CameraPose {
  const e = clamp01(t);
  if (e <= 0) return from;
  if (e >= 1) return to;

  const offsetFrom = sub(from.position, pivot);
  const offsetTo = sub(to.position, pivot);
  const lengthFrom = length(offsetFrom);
  const lengthTo = length(offsetTo);
  const direction = slerpUnit(
    unit(offsetFrom, { x: 0, y: 0, z: 1 }),
    unit(offsetTo, { x: 0, y: 0, z: 1 }),
    e
  );
  return {
    position: add(pivot, scale(direction, geometricLerp(lengthFrom, lengthTo, e))),
    lookAt: {
      x: lerp(from.lookAt.x, to.lookAt.x, e),
      y: lerp(from.lookAt.y, to.lookAt.y, e),
      z: lerp(from.lookAt.z, to.lookAt.z, e),
    },
    near: geometricLerp(from.near, to.near, e),
    far: geometricLerp(from.far, to.far, e),
  };
}

/**
 * The track position whose camera distance from Earth is `distance` (the inverse of the track's
 * logarithmic mapping), clamped to the track. At a NEO view the camera is about as far from Earth
 * as the NEO is, so this is the position the readout should show, and the one a move back to the
 * track starts from.
 */
export function trackPositionForDistance(
  track: CameraTrack,
  distance: number
): number {
  const span = track.logMax - track.logMin;
  if (!(span > 0) || !(distance > 0) || !Number.isFinite(distance)) return 0;
  return clamp01((Math.log(distance) - track.logMin) / span);
}
