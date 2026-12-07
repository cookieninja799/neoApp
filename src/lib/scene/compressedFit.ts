/**
 * The compressed overview as a layout parameter: where the camera stands and how
 * far out the farthest NEO may sit so that Earth is at least 15% of the shorter
 * side with every NEO and the whole Moon's orbit in frame. Pure. No `three`, no
 * DOM.
 *
 * The compressed curve itself is the space module's (`compressedDistance`:
 * Earth 1, the Moon's orbit 6, farthest at most 18). Here only the outer part is
 * tightened: a NEO beyond the Moon's orbit is pulled in toward it by one factor,
 * which never reorders NEOs by Miss distance and never moves the Moon's orbit.
 *
 * Also: the default mode by tier, and where in the track the mode applies.
 */
import {
  compressedDistance,
  MAX_NEO_DISTANCE,
  MOON_ORBIT_RADIUS,
} from "@/lib/scene/space";
import {
  DEFAULT_CAMERA_ELEVATION_RAD,
  type CameraTrack,
} from "@/lib/scene/track";

/** The user's number (spec question 4): Earth's share of the shorter side at the compressed overview. */
export const COMPRESSED_EARTH_SHARE_TARGET = 0.15;

/** Aims tried in order, largest first, each at or above the target; the first that holds wins. */
export const COMPRESSED_EARTH_SHARE_AIMS: readonly number[] = [
  0.16, 0.155, 0.1505,
];

/** Everything must sit inside this fraction of the half-frame (a little air at the edges). */
export const COMPRESSED_FRAME_MARGIN = 0.97;

const FOV_DEG = 45;
const FARTHEST_STEP = 0.25;
const RING_SAMPLES = 96;

export interface CompressedVec3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface CompressedNeoInput {
  readonly missDistanceLunar: number;
  /** Unit direction from Earth (the NEO's invented direction). */
  readonly direction: CompressedVec3;
}

export interface CompressedNeoPlaced {
  readonly missDistanceLunar: number;
  readonly distance: number;
  readonly position: CompressedVec3;
}

export interface CompressedFit {
  /** Camera distance from Earth's center, in Earth radii, at the compressed overview. */
  readonly cameraDistance: number;
  /** The farthest NEO's distance after tightening (between the Moon's orbit and 18). */
  readonly farthest: number;
  /** Earth's drawn diameter over the shorter side, at `cameraDistance`. */
  readonly earthShare: number;
  /** False when even the tightest layout cannot hold the target share in frame. */
  readonly fits: boolean;
}

export interface CompressedFitInput {
  readonly neos: readonly CompressedNeoInput[];
  /** Viewport width over height. */
  readonly aspect: number;
  readonly fovDeg?: number;
  readonly elevationRad?: number;
}

function tanHalfFov(fovDeg: number): number {
  return Math.tan((fovDeg * Math.PI) / 360);
}

function safeAspect(aspect: number): number {
  return Number.isFinite(aspect) && aspect > 0 ? aspect : 16 / 9;
}

/** Earth's diameter over the shorter side for a camera at `distance`. */
export function earthShareAt(
  distance: number,
  aspect: number,
  fovDeg: number = FOV_DEG,
): number {
  const a = safeAspect(aspect);
  const tanV = tanHalfFov(fovDeg);
  const tanShort = Math.min(tanV, tanV * a);
  if (!(distance > 1)) return Number.POSITIVE_INFINITY;
  return 1 / Math.sqrt(distance * distance - 1) / tanShort;
}

/** The camera distance at which Earth is exactly `share` of the shorter side. */
export function distanceForEarthShare(
  share: number,
  aspect: number,
  fovDeg: number = FOV_DEG,
): number {
  const a = safeAspect(aspect);
  const tanV = tanHalfFov(fovDeg);
  const tanShort = Math.min(tanV, tanV * a);
  const tanAlpha = share * tanShort;
  return Math.sqrt(1 + 1 / (tanAlpha * tanAlpha));
}

/** A NEO's distance in the compressed layout with the outer part pulled in to `farthest`. */
export function tightenedCompressedDistance(
  missDistanceLunar: number,
  farthest: number,
): number {
  const c = compressedDistance(missDistanceLunar);
  if (c <= MOON_ORBIT_RADIUS) return c;
  const cap = Math.min(Math.max(farthest, MOON_ORBIT_RADIUS), MAX_NEO_DISTANCE);
  return (
    MOON_ORBIT_RADIUS +
    ((c - MOON_ORBIT_RADIUS) * (cap - MOON_ORBIT_RADIUS)) /
      (MAX_NEO_DISTANCE - MOON_ORBIT_RADIUS)
  );
}

function normalize(v: CompressedVec3): CompressedVec3 {
  const length = Math.hypot(v.x, v.y, v.z);
  if (!Number.isFinite(length) || length === 0) return { x: 0, y: 1, z: 0 };
  return { x: v.x / length, y: v.y / length, z: v.z / length };
}

/** Each NEO's compressed place for a tightened farthest radius. */
export function compressedPlacement(
  neos: readonly CompressedNeoInput[],
  farthest: number,
): CompressedNeoPlaced[] {
  return neos.map((neo) => {
    const distance = tightenedCompressedDistance(neo.missDistanceLunar, farthest);
    const dir = normalize(neo.direction);
    return {
      missDistanceLunar: neo.missDistanceLunar,
      distance,
      position: { x: dir.x * distance, y: dir.y * distance, z: dir.z * distance },
    };
  });
}

/**
 * Normalized device coordinates of a point for the camera the track uses: on
 * the orbit-plane's elevation line at `distance`, looking at Earth, vertical
 * field of view `fovDeg`.
 */
function ndcOf(
  point: CompressedVec3,
  distance: number,
  aspect: number,
  fovDeg: number,
  elevationRad: number,
): { x: number; y: number } {
  const sinE = Math.sin(elevationRad);
  const cosE = Math.cos(elevationRad);
  // Forward is -(0, sinE, cosE); up is (0, cosE, -sinE); right is +x.
  const depth = distance - (point.y * sinE + point.z * cosE);
  const up = point.y * cosE - point.z * sinE;
  const tanV = tanHalfFov(fovDeg);
  if (depth <= 1e-6) return { x: Infinity, y: Infinity };
  return {
    x: point.x / (depth * tanV * aspect),
    y: up / (depth * tanV),
  };
}

function everythingInFrame(
  placed: readonly CompressedNeoPlaced[],
  distance: number,
  aspect: number,
  fovDeg: number,
  elevationRad: number,
): boolean {
  const inside = (p: CompressedVec3) => {
    const n = ndcOf(p, distance, aspect, fovDeg, elevationRad);
    return (
      Math.abs(n.x) <= COMPRESSED_FRAME_MARGIN &&
      Math.abs(n.y) <= COMPRESSED_FRAME_MARGIN
    );
  };
  for (let i = 0; i < RING_SAMPLES; i += 1) {
    const angle = (i / RING_SAMPLES) * Math.PI * 2;
    if (
      !inside({
        x: Math.cos(angle) * MOON_ORBIT_RADIUS,
        y: 0,
        z: Math.sin(angle) * MOON_ORBIT_RADIUS,
      })
    ) {
      return false;
    }
  }
  return placed.every((neo) => inside(neo.position));
}

/**
 * Where the camera stands for the compressed overview, and how far out the
 * farthest NEO sits. The largest Earth that holds (a share of at least
 * `COMPRESSED_EARTH_SHARE_TARGET`) wins, then the widest spread of NEOs; when
 * nothing holds, `fits` is false and the result is the tightest layout at the
 * smallest share tried, so the caller can say so instead of lowering the bar.
 */
export function fitCompressedOverview(input: CompressedFitInput): CompressedFit {
  const aspect = safeAspect(input.aspect);
  const fovDeg = input.fovDeg ?? FOV_DEG;
  const elevationRad = input.elevationRad ?? DEFAULT_CAMERA_ELEVATION_RAD;

  for (const aim of COMPRESSED_EARTH_SHARE_AIMS) {
    const distance = distanceForEarthShare(aim, aspect, fovDeg);
    for (
      let farthest = MAX_NEO_DISTANCE;
      farthest >= MOON_ORBIT_RADIUS - 1e-9;
      farthest -= FARTHEST_STEP
    ) {
      const placed = compressedPlacement(input.neos, farthest);
      if (everythingInFrame(placed, distance, aspect, fovDeg, elevationRad)) {
        return {
          cameraDistance: distance,
          farthest,
          earthShare: earthShareAt(distance, aspect, fovDeg),
          fits: true,
        };
      }
    }
  }

  const last = COMPRESSED_EARTH_SHARE_AIMS[COMPRESSED_EARTH_SHARE_AIMS.length - 1];
  const distance = distanceForEarthShare(last, aspect, fovDeg);
  return {
    cameraDistance: distance,
    farthest: MOON_ORBIT_RADIUS,
    earthShare: earthShareAt(distance, aspect, fovDeg),
    fits: false,
  };
}

// ---------------------------------------------------------------------------
// The mode: default by tier, and where in the track it applies
// ---------------------------------------------------------------------------

/** Same framing margin the camera track uses (`DEFAULT_FIT_PADDING`). */
const TRACK_FIT_PADDING = 1.15;

/** The camera distance at which a sphere of `radius` around Earth fits the frame, padded like the track's own stops. */
export function fitRadiusDistance(
  radius: number,
  aspect: number,
  fovDeg: number = FOV_DEG,
): number {
  const halfV = (fovDeg * Math.PI) / 360;
  const halfH = Math.atan(Math.tan(halfV) * safeAspect(aspect));
  const padded = radius * TRACK_FIT_PADDING;
  return Math.max(padded / Math.sin(halfV), padded / Math.sin(halfH));
}

/**
 * Where the compressed layout applies along the track: 0 in a NEO view and at
 * the Earth stop, the control's value (`distanceMode`) from the first overview
 * stop outward, a smooth rise between. Earth and NEO views stay true because
 * Earth's apparent size from a NEO would be a lie otherwise.
 */
export function effectiveLayout(
  track: CameraTrack,
  trackPosition: number,
  distanceMode: number,
  neoViewTarget: string | null,
): number {
  if (neoViewTarget !== null) return 0;
  const mode = Number.isFinite(distanceMode)
    ? Math.min(Math.max(distanceMode, 0), 1)
    : 0;
  if (mode === 0) return 0;
  const earth = track.trackStops.find((stop) => stop.kind === "earth");
  const overview = track.trackStops.filter((stop) => stop.kind !== "earth");
  if (!earth || overview.length === 0) return 0;
  const firstOverview = Math.min(...overview.map((stop) => stop.distance));
  const u = Number.isFinite(trackPosition)
    ? Math.min(Math.max(trackPosition, 0), 1)
    : 0;
  const distance = Math.exp(track.logMin + (track.logMax - track.logMin) * u);
  return mode * overviewWeight(distance, earth.distance, firstOverview, false);
}

/**
 * The option the picture is drawn in, for the Distances control (ticket 18): True (0) below half
 * the layout, Compressed (1) from half up, the nearer one while the two blend. A value that is not
 * a number reads as True, as the legend reads it. Pass `effectiveLayout`, so the control, the legend
 * and the readout all follow the same number.
 */
export function shownDistanceMode(layout: number): 0 | 1 {
  return Number.isFinite(layout) && layout >= 0.5 ? 1 : 0;
}

/**
 * The camera's distance in the compressed layout, from its distance in the true
 * one: Earth's stop maps to itself, each overview stop to the distance that
 * frames the compressed picture, and in between the logarithm is interpolated.
 * Never decreases as the true distance grows. Beyond the last stop the ratio of
 * the last stop holds.
 */
export function buildCompressedCameraMap(
  track: CameraTrack,
  fit: CompressedFit,
  neos: readonly CompressedNeoInput[],
  fovDeg: number = FOV_DEG,
): (trueDistance: number) => number {
  const earth = track.trackStops.find((stop) => stop.kind === "earth");
  const overview = track.trackStops.filter((stop) => stop.kind !== "earth");
  if (!earth || overview.length === 0) return (d) => d;

  const placed = compressedPlacement(neos, fit.farthest);
  const nearest = placed.length
    ? Math.min(...placed.map((neo) => neo.distance))
    : 1;

  const anchors: { from: number; to: number }[] = [
    { from: earth.distance, to: earth.distance },
  ];
  overview.forEach((stop, index) => {
    const last = index === overview.length - 1;
    let to: number;
    if (last) {
      to = fit.cameraDistance;
    } else if (stop.kind === "nearest") {
      to = fitRadiusDistance(Math.max(1, nearest), track.aspect, fovDeg);
    } else {
      to = fitRadiusDistance(MOON_ORBIT_RADIUS, track.aspect, fovDeg);
    }
    anchors.push({ from: stop.distance, to: Math.max(to, earth.distance) });
  });
  // Never farther at an inner stop than at the next one out.
  for (let i = anchors.length - 2; i >= 1; i -= 1) {
    anchors[i].to = Math.min(anchors[i].to, anchors[i + 1].to);
  }

  const lastAnchor = anchors[anchors.length - 1];
  const outerRatio = lastAnchor.to / lastAnchor.from;

  return (trueDistance: number) => {
    if (!(trueDistance > 0)) return trueDistance;
    if (trueDistance <= anchors[0].from) return trueDistance;
    if (trueDistance >= lastAnchor.from) return trueDistance * outerRatio;
    for (let i = 1; i < anchors.length; i += 1) {
      const a = anchors[i - 1];
      const b = anchors[i];
      if (trueDistance <= b.from) {
        const span = Math.log(b.from) - Math.log(a.from);
        const t = span > 0 ? (Math.log(trueDistance) - Math.log(a.from)) / span : 1;
        return Math.exp(Math.log(a.to) + (Math.log(b.to) - Math.log(a.to)) * t);
      }
    }
    return trueDistance * outerRatio;
  };
}

/**
 * The distance mode a visit opens on: compressed on the phone tier, true on the
 * desktop tier (spec questions 4 and 6). Reduced motion changes how the mode
 * switches (at once), not which one it opens on.
 */
export function defaultDistanceMode(tier: {
  phone: boolean;
  reducedMotion: boolean;
}): 0 | 1 {
  return tier.phone ? 1 : 0;
}

/**
 * How much of the chosen mode shows at a camera distance: 0 at the Earth stop
 * and below (Earth views are always true), rising in the logarithm of the
 * distance to 1 at the first overview stop and beyond. 0 in a NEO view.
 */
export function overviewWeight(
  cameraDistance: number,
  earthStopDistance: number,
  firstOverviewDistance: number,
  inNeoView: boolean,
): number {
  if (inNeoView) return 0;
  if (!(firstOverviewDistance > earthStopDistance)) {
    return cameraDistance > earthStopDistance ? 1 : 0;
  }
  const t =
    (Math.log(cameraDistance) - Math.log(earthStopDistance)) /
    (Math.log(firstOverviewDistance) - Math.log(earthStopDistance));
  const clamped = Number.isFinite(t) ? Math.min(Math.max(t, 0), 1) : 0;
  return clamped * clamped * (3 - 2 * clamped);
}
