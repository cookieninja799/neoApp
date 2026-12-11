/**
 * Pure camera track module for the connected-system Scene.
 * No `three` import and no GPU dependencies. Takes plain numeric data so
 * camera poses, stops, framing, and playback can be tested in numbers.
 */

// ---------------------------------------------------------------------------
// Named exported defaults (spec defaults, easy to tune)
// ---------------------------------------------------------------------------

export const DEFAULT_EARTH_RADIUS = 1;
export const DEFAULT_MOON_ORBIT_RADIUS = 60.336;
export const DEFAULT_CAMERA_FOV_DEG = 45;

/**
 * Target Earth diameter (flat disc) as a share of the shorter viewport side at the Earth stop: 80%
 * (ticket 15, at the user's word; was 40%). The silhouette is a little smaller than the flat disc
 * this close: about 85% of the height at 1280 by 800, about 81% of the width at 390 by 844.
 */
export const DEFAULT_EARTH_SHARE = 0.8;

/** Maximum duration (seconds) of the opening pull-back from Earth to Today at baseline rate 1x. */
export const DEFAULT_PULLBACK_DURATION_SEC = 6;

/** Stand-off distance beside a NEO in NEO views, in multiples of the NEO's true radius. */
export const DEFAULT_NEO_STANDOFF_RADII = 4;

/**
 * Where the near plane sits in a NEO view, as a fraction of the depth of the rock's front surface
 * along the look axis (the camera looks at the rock's center, so that depth is the stand-off minus
 * the rock's radius). Below 1 so the rock is never clipped; derived from the stand-off, so changing
 * `DEFAULT_NEO_STANDOFF_RADII` keeps it true.
 */
export const DEFAULT_NEO_NEAR_FRONT_FRACTION = 0.5;

/**
 * The rock's share of the frame's shorter side at a NEO view (guided tour 05, prototype C: about
 * half; it was a third).
 */
export const NEO_VIEW_SHARE = 0.5;

/**
 * Where the caption sits at a NEO view (guided tour 05), the one source the pose and the HUD both
 * read. On a desktop (aspect 1 or wider) a column beside the rock, `insetX` from the frame's side
 * and `width` wide (fractions of the viewport's width), from `topPx` (under the tour's title card,
 * whose bottom is row 94) to `bottomPx` above the foot (over the tour's Skip and Next, from row 740
 * at 1280 by 800). On a phone the bottom edge, from `topFraction` of the height down to `bottomPx`
 * above the foot, `insetPx` from each side. Chosen from `master`'s tour at 1280 by 800 and 390 by 844.
 */
export const NEO_VIEW_CAPTION_LAYOUT = {
  desktop: { insetX: 0.0125, width: 0.3, topPx: 112, bottomPx: 88 },
  phone: { topFraction: 0.62, insetPx: 12, bottomPx: 72 },
} as const;

/** Which side the caption takes at a NEO view: a column on the left or right, or the phone's bottom edge. */
export type NeoViewCaptionSide = "left" | "right" | "bottom";

/** A point on the screen as fractions of the viewport: `x` from the left edge, `y` from the top. */
export interface ScreenPoint {
  readonly x: number;
  readonly y: number;
}

/** Where the rock's center and Earth's center go on the screen at a NEO view, and the caption's side. */
export interface NeoViewLayout {
  readonly captionSide: NeoViewCaptionSide;
  readonly rock: ScreenPoint;
  readonly earth: ScreenPoint;
}

/** The caption's box in CSS pixels for a viewport of `width` by `height`. */
export function neoViewCaptionBox(
  side: NeoViewCaptionSide,
  width: number,
  height: number
): { readonly left: number; readonly right: number; readonly top: number; readonly bottom: number } {
  if (side === "bottom") {
    const { topFraction, insetPx, bottomPx } = NEO_VIEW_CAPTION_LAYOUT.phone;
    return { left: insetPx, right: width - insetPx, top: topFraction * height, bottom: height - bottomPx };
  }
  const { insetX, width: share, topPx, bottomPx } = NEO_VIEW_CAPTION_LAYOUT.desktop;
  const near = insetX * width;
  const far = (insetX + share) * width;
  return side === "left"
    ? { left: near, right: far, top: topPx, bottom: height - bottomPx }
    : { left: width - far, right: width - near, top: topPx, bottom: height - bottomPx };
}

/**
 * The caption's place as CSS for the HUD's fixed frame, from the same numbers as `neoViewCaptionBox`
 * (a test pins the two to agree), so the box the pose keeps clear is the box that renders.
 */
export function neoViewCaptionCss(side: NeoViewCaptionSide): Readonly<Record<string, string>> {
  const pct = (fraction: number) => `${fraction * 100}%`;
  const px = (value: number) => `${value}px`;
  if (side === "bottom") {
    const { topFraction, insetPx, bottomPx } = NEO_VIEW_CAPTION_LAYOUT.phone;
    return { left: px(insetPx), right: px(insetPx), top: pct(topFraction), bottom: px(bottomPx) };
  }
  const { insetX, width, topPx, bottomPx } = NEO_VIEW_CAPTION_LAYOUT.desktop;
  return { [side]: pct(insetX), width: pct(width), top: px(topPx), bottom: px(bottomPx) };
}

// Desktop: the rock's center sits at least this far across (or the caption column, a gap and its
// half reach, whichever is farther), a little below the middle; Earth high on the far side. Phone:
// the rock in the middle above the caption, Earth high to one side, so the Moon's swing about it
// (about 75 px at 14 lunar distances) clears the title card and the Back to Earth pill.
const NEO_VIEW_DESKTOP_ROCK_MIN_X = 0.56;
const NEO_VIEW_DESKTOP_GAP_X = 0.0125;
const NEO_VIEW_DESKTOP_ROCK_Y = 0.52;
const NEO_VIEW_DESKTOP_EARTH: ScreenPoint = { x: 0.86, y: 0.24 };
const NEO_VIEW_PHONE_ROCK: ScreenPoint = { x: 0.5, y: 0.45 };
const NEO_VIEW_PHONE_EARTH: ScreenPoint = { x: 0.3, y: 0.23 };

/**
 * The two layouts a NEO view can take for a viewport of `aspect`: on a desktop the caption on the
 * left (rock right of it, Earth top right) or the mirror of that; on a phone the caption on the
 * bottom edge with Earth top left or top right. `buildNeoViewStop` keeps the one whose camera sees
 * more of the rock's lit side.
 */
export function neoViewLayouts(aspect: number): readonly NeoViewLayout[] {
  const mirror = (layout: NeoViewLayout, side: NeoViewCaptionSide): NeoViewLayout => ({
    captionSide: side,
    rock: { x: 1 - layout.rock.x, y: layout.rock.y },
    earth: { x: 1 - layout.earth.x, y: layout.earth.y },
  });
  if (Number.isFinite(aspect) && aspect < 1) {
    const phone: NeoViewLayout = {
      captionSide: "bottom",
      rock: NEO_VIEW_PHONE_ROCK,
      earth: NEO_VIEW_PHONE_EARTH,
    };
    return [phone, mirror(phone, "bottom")];
  }
  const safeAspect = Number.isFinite(aspect) && aspect >= 1 ? aspect : 1;
  const { insetX, width } = NEO_VIEW_CAPTION_LAYOUT.desktop;
  // The rock's half reach as a fraction of the width: half its diameter (a share of the height) times the reach.
  const halfReach = (NEO_VIEW_SHARE * NEO_VIEW_ROCK_REACH) / 2 / safeAspect;
  const left: NeoViewLayout = {
    captionSide: "left",
    rock: {
      x: Math.max(NEO_VIEW_DESKTOP_ROCK_MIN_X, insetX + width + NEO_VIEW_DESKTOP_GAP_X + halfReach),
      y: NEO_VIEW_DESKTOP_ROCK_Y,
    },
    earth: NEO_VIEW_DESKTOP_EARTH,
  };
  return [left, mirror(left, "right")];
}

/**
 * The sun's direction in the Scene, a copy of `earthShaders.ts`'s `SUN_DIRECTION` (lib code imports
 * nothing from components; a test pins the two equal). Not a unit vector.
 */
export const NEO_VIEW_SUN_DIRECTION: TrackVec3 = { x: 16, y: 12, z: 26 };

/**
 * How far the drawn rock's surface can reach past the sphere the viewing scale is solved for, in
 * that sphere's radii: the mesh is sculpted within 1.3 true radii (`ROCK_RADIUS_MAX`), the rocks of
 * both fixture days reach 1.24 at most, and a spinning rock turns its far point toward the card at
 * some moment. The rock is kept clear of the caption with this reach, so no turn of it touches it.
 */
export const NEO_VIEW_ROCK_REACH = 1.25;

/**
 * The drawn rock's front surface is never closer than `near / this`, so the viewing scale cannot
 * push the rock into the near plane.
 */
const NEO_VIEW_FRONT_MARGIN = 0.9;

/**
 * Depth strategy for NEO views: NEO views keep `near` below the rock's front surface and `far` past
 * Earth and the Moon's orbit so neither the NEO nor Earth is clipped, giving up the 1e5 standard-buffer ratio cap and
 * requiring the logarithmic depth buffer path (spec Slice 2 / Slice 5). On-track poses keep
 * `far / near <= DEFAULT_MAX_DEPTH_RATIO` (1e5).
 */
export const NEO_VIEW_DEPTH_STRATEGY = "logarithmic-depth-buffer" as const;

/** Minimum camera-distance ratio between adjacent on-track stops; closer stops are merged. */
export const DEFAULT_STOP_MERGE_FACTOR = 1.5;

/** Upper bound on the depth buffer ratio (far / near) for any adaptive on-track pose (spec Slice 2). */
export const DEFAULT_MAX_DEPTH_RATIO = 1e5;

/** Closest distance on the logarithmic track in Earth radii (spec Slice 3). */
export const DEFAULT_MIN_TRACK_DISTANCE_EARTH_RADII = 2.75;

/** Far-end multiplier applied to the farthest NEO distance (spec Slice 3). */
export const DEFAULT_FAR_NEO_MULTIPLIER = 2.5;

/** Minimum far-end multiplier applied to the Moon's orbit radius (spec Slice 3). */
export const DEFAULT_MIN_FAR_MOON_MULTIPLIER = 3.8;

/** Framing margin keeping Earth, the Moon's orbit, and NEOs clear of viewport edges. */
export const DEFAULT_FIT_PADDING = 1.15;

/**
 * The camera's elevation above the Moon's orbital plane at the Earth stop and nearer (ticket 15):
 * about 9 degrees, low enough that the opening Earth is seen from beside, as in the prototype.
 */
export const TRACK_ELEVATION_AT_EARTH_RAD = 0.16;

/**
 * The camera's elevation at the Today stop and farther (ticket 15): about 55 degrees, so today's
 * NEOs read as a map around Earth seen from above. Between the two stops the elevation rises
 * along a smoothstep of the track position (`elevationAtTrackPosition`).
 */
export const TRACK_ELEVATION_AT_TODAY_RAD = 0.96;

/**
 * The elevation the overview is seen from: Today's. The compressed overview's fit
 * (`compressedFit.ts`) frames its picture at this angle.
 */
export const DEFAULT_CAMERA_ELEVATION_RAD = TRACK_ELEVATION_AT_TODAY_RAD;

/**
 * The most the visitor's drag moves the camera's elevation off the track's, either way (the
 * prototype's 0.8 rad). A bound, so dragging past it piles nothing up that travel must undo.
 */
export const CAMERA_DRAG_OFFSET_MAX_RAD = 0.8;

/** The camera's total elevation is kept within these, short of either pole (the prototype's). */
export const CAMERA_ELEVATION_MIN_RAD = -1.2;
export const CAMERA_ELEVATION_MAX_RAD = 1.35;

/**
 * How quickly an elevation the Scene left (a NEO view's move back) eases back to the track's plus
 * the visitor's drag: the time constant, in seconds (about 95% there after three of them).
 */
export const CAMERA_ELEVATION_SETTLE_SEC = 0.35;

/** A change in the camera's elevation smaller than this between frames is rounding, not a drag. */
const CAMERA_DRAG_EPSILON_RAD = 1e-6;

/**
 * Default framing choice for the Today stop (Open question 2 / Spec question 3):
 * - "all-neos": every NEO and the Moon's orbit in frame (true proportion default).
 * - "nearest-neo": frame through the nearest NEO and the Moon's orbit.
 */
export type TodayStopMode = "all-neos" | "nearest-neo";
export const DEFAULT_TODAY_STOP_MODE: TodayStopMode = "all-neos";

/**
 * Default first-visit landing stop (Open question 1 / Spec question 2):
 * - "earth": open on the large Earth stop and pull back to Today.
 * - "today": open directly on the Today stop.
 */
export type FirstVisitStopChoice = "earth" | "today";
export const DEFAULT_FIRST_VISIT_STOP: FirstVisitStopChoice = "earth";

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export interface TrackVec3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface TrackNeoInput {
  readonly id: string;
  /** What the NEO's stop is called (defaults to its id). */
  readonly name?: string;
  /** Distance from Earth's center in Earth radii. */
  readonly distance: number;
  /** True NEO radius in Earth radii. */
  readonly radius: number;
  /** Optional unit direction from Earth to the NEO (defaults to +X). */
  readonly direction?: TrackVec3;
}

export interface TrackInput {
  /** NEOs ordered nearest first (also defensively sorted by distance, then id). */
  readonly neos: readonly TrackNeoInput[];
  /** Viewport aspect ratio (width / height). */
  readonly aspect: number;
  /** Vertical field of view in degrees (default: DEFAULT_CAMERA_FOV_DEG). */
  readonly fovDeg?: number;
  /** Earth radius in Scene units (default: DEFAULT_EARTH_RADIUS). */
  readonly earthRadius?: number;
  /** Moon's orbit radius in Earth radii (default: DEFAULT_MOON_ORBIT_RADIUS). */
  readonly moonOrbitRadius?: number;
  /** Framing mode for the Today stop (default: DEFAULT_TODAY_STOP_MODE). */
  readonly todayStopMode?: TodayStopMode;
}

export interface CameraPose {
  readonly position: TrackVec3;
  readonly lookAt: TrackVec3;
  readonly near: number;
  readonly far: number;
}

export type OnTrackStopKind = "earth" | "moon" | "nearest" | "today";

export interface OnTrackStop {
  readonly id: OnTrackStopKind;
  readonly kind: OnTrackStopKind;
  readonly name: string;
  readonly captionId: string;
  /** Scalar position in [0, 1] along the logarithmic camera track. */
  readonly trackPosition: number;
  /** Camera distance from Earth in Earth radii. */
  readonly distance: number;
  readonly pose: CameraPose;
}

export interface NeoViewStop {
  readonly id: string;
  readonly kind: "neo";
  readonly neoId: string;
  readonly name: string;
  readonly captionId: string;
  readonly neoDistance: number;
  readonly neoRadius: number;
  readonly standOffDistance: number;
  /** The NEO's center, in Earth radii from Earth's center (the camera looks here). */
  readonly neoCenter: TrackVec3;
  /**
   * The viewing scale (drawn): the factor on the NEO's true radius that makes the rock fill
   * `NEO_VIEW_SHARE` of the shorter side of the viewport at this pose. Below 1 means the
   * rock is drawn smaller than its true size from this stand-off; above 1, larger.
   */
  readonly viewingScale: number;
  /** Where the pose puts the rock and Earth on the screen, and so which side the caption takes. */
  readonly layout: NeoViewLayout;
  /** Earth's apparent angular diameter in radians seen from this NEO. */
  readonly earthAngularDiameterRad: number;
  /** True when `pose.far / pose.near` exceeds `DEFAULT_MAX_DEPTH_RATIO` and requires the log-depth path. */
  readonly requiresLogDepth: boolean;
  readonly pose: CameraPose;
}

export type TrackStop = OnTrackStop | NeoViewStop;

/**
 * How the camera's elevation changes along the track (ticket 15): `fromRad` at and below
 * `fromPosition` (the Earth stop), `toRad` at and above `toPosition` (the Today stop, or the last
 * on-track stop when Today merged), a smoothstep between.
 */
export interface TrackElevation {
  readonly fromPosition: number;
  readonly toPosition: number;
  readonly fromRad: number;
  readonly toRad: number;
}

export interface CameraTrack {
  readonly minDistance: number;
  readonly maxDistance: number;
  readonly logMin: number;
  readonly logMax: number;
  readonly earthRadius: number;
  readonly moonOrbitRadius: number;
  readonly maxSceneRadius: number;
  readonly fovDeg: number;
  readonly aspect: number;
  /** Replaces the single `elevationRad` (ticket 15): read it with `elevationAtTrackPosition`. */
  readonly elevation: TrackElevation;
  readonly trackStops: readonly OnTrackStop[];
  readonly neoStops: readonly NeoViewStop[];
  readonly stops: readonly TrackStop[];
}

// ---------------------------------------------------------------------------
// Internal math helpers
// ---------------------------------------------------------------------------

const ORIGIN: TrackVec3 = { x: 0, y: 0, z: 0 };
const DEFAULT_NEO_DIRECTION: TrackVec3 = { x: 1, y: 0, z: 0 };

// Named internal sanitization and near/far framing factors.
const DEFAULT_ASPECT_FALLBACK = 16 / 9;
const MIN_CAMERA_FOV_DEG = 1;
const MAX_CAMERA_FOV_DEG = 179;

const ON_TRACK_FAR_CAMERA_MULTIPLIER = 4;
const ON_TRACK_FAR_SCENE_MARGIN = 1.1;
const MIN_FAR_EARTH_MULTIPLIER = 10;
const ON_TRACK_NEAR_DISTANCE_FRACTION = 1e-3;
const ON_TRACK_MAX_SAFE_NEAR_FRACTION = 0.5;
const MIN_SAFE_NEAR = 1e-6;
const MIN_NEO_SAFE_NEAR = 1e-9;
const FALLBACK_FAR_TO_NEAR_RATIO = 10;
const MIN_MAX_TO_MIN_DISTANCE_RATIO = 2;

const NEO_FAR_EARTH_MARGIN_RADII = 2;
const NEO_FAR_STANDOFF_MULTIPLIER = 10;

/**
 * Apparent angular diameter in radians of a sphere of `radius` at `distance`.
 * Uses the plain formula `2 * Math.atan(radius / distance)`, meant to equal
 * ticket 01's space module helper.
 */
export function computeApparentAngularDiameterRad(
  radius: number,
  distance: number
): number {
  if (
    !Number.isFinite(radius) ||
    !Number.isFinite(distance) ||
    radius <= 0 ||
    distance <= 0
  ) {
    return 0;
  }
  return 2 * Math.atan(radius / distance);
}

function normalizeVec3(v: TrackVec3 | undefined, fallback: TrackVec3): TrackVec3 {
  if (!v) return fallback;
  const len = Math.hypot(v.x, v.y, v.z);
  if (!Number.isFinite(len) || len === 0) return fallback;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

/**
 * The factor on a rock's true radius that makes it fill `share` of the shorter viewport side when
 * a camera at `position` looking at `lookAt` sees its center at `center` (camera up is +Y).
 *
 * A sphere of radius rho whose center is at camera coordinates (A across the measured axis, B in
 * depth) projects to a span of 2 rho sqrt(A^2 + B^2 - rho^2) / (B^2 - rho^2) in tangent units
 * (the two tangent planes through the camera); setting that equal to `share` of the full tangent
 * span of the shorter side and solving for rho (a quadratic in rho^2) gives the drawn radius, so
 * it is exact for a rock off the look axis too. Returns 1 when the numbers are not usable.
 */
function computeViewingScale(
  radius: number,
  position: TrackVec3,
  center: TrackVec3,
  lookAt: TrackVec3,
  fovDeg: number,
  aspect: number,
  share: number
): number {
  const f = {
    x: lookAt.x - position.x,
    y: lookAt.y - position.y,
    z: lookAt.z - position.z,
  };
  const fLength = Math.hypot(f.x, f.y, f.z);
  const rightLength = Math.hypot(f.x, f.z);
  if (!(radius > 0) || !(fLength > 0) || !(rightLength > 1e-9 * fLength)) {
    return 1;
  }
  const forward = { x: f.x / fLength, y: f.y / fLength, z: f.z / fLength };
  // right = forward x (0, 1, 0), made a unit vector.
  const planar = Math.hypot(forward.x, forward.z);
  const right = { x: -forward.z / planar, y: 0, z: forward.x / planar };
  const up = {
    x: right.y * forward.z - right.z * forward.y,
    y: right.z * forward.x - right.x * forward.z,
    z: right.x * forward.y - right.y * forward.x,
  };
  const toCenter = {
    x: center.x - position.x,
    y: center.y - position.y,
    z: center.z - position.z,
  };
  const tanHalfV = Math.tan((fovDeg * Math.PI) / 360);
  const landscape = aspect >= 1;
  const axis = landscape ? up : right;
  const tanHalfShort = landscape ? tanHalfV : tanHalfV * aspect;
  const across = toCenter.x * axis.x + toCenter.y * axis.y + toCenter.z * axis.z;
  const depth = toCenter.x * forward.x + toCenter.y * forward.y + toCenter.z * forward.z;
  if (!(depth > 0)) return 1;

  const t2 = (share * tanHalfShort) ** 2;
  const b2 = depth * depth;
  const s = across * across + b2;
  const mid = s + 2 * t2 * b2;
  const disc = mid * mid - 4 * (1 + t2) * t2 * b2 * b2;
  const rhoSquared = (mid - Math.sqrt(Math.max(disc, 0))) / (2 * (1 + t2));
  return Math.sqrt(Math.max(rhoSquared, 0)) / radius;
}

/** The camera's axes, with no roll (up is +Y as `three`'s `lookAt` builds it). */
interface CameraFrame {
  readonly forward: TrackVec3;
  readonly right: TrackVec3;
  readonly up: TrackVec3;
}

// Short of straight up or down, where a camera with +Y up has no defined yaw.
const NEO_VIEW_MAX_PITCH_RAD = Math.PI / 2 - 0.01;
// The camera's place moves by about 1e-4 of the distance between rounds, so a few rounds settle it.
const NEO_VIEW_SOLVE_ROUNDS = 6;

function rotateAboutY(v: TrackVec3, angle: number): TrackVec3 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { x: v.x * c + v.z * s, y: v.y, z: -v.x * s + v.z * c };
}

/** The tangent-plane offsets of a screen point: (x, y) on the plane one unit in front of the camera. */
function screenTangents(point: ScreenPoint, fovDeg: number, aspect: number): { X: number; Y: number } {
  const tanHalfV = Math.tan((fovDeg * Math.PI) / 360);
  return { X: (2 * point.x - 1) * tanHalfV * aspect, Y: (1 - 2 * point.y) * tanHalfV };
}

/**
 * The camera frame with no roll that sees the world direction `target` (a unit vector) at the
 * screen point `point`. Pitch θ solves Y cos θ + sin θ = n sin ε, where (X, Y) are the point's
 * tangents, n = |(X, Y, 1)| and ε the target's elevation; then a turn about +Y matches the azimuths.
 */
function frameThrough(target: TrackVec3, point: ScreenPoint, fovDeg: number, aspect: number): CameraFrame {
  const { X, Y } = screenTangents(point, fovDeg, aspect);
  const n = Math.hypot(X, Y, 1);
  const amplitude = Math.hypot(Y, 1);
  const sinTarget = clamp((n * target.y) / amplitude, -1, 1);
  const pitch = clamp(
    Math.asin(sinTarget) - Math.atan2(Y, 1),
    -NEO_VIEW_MAX_PITCH_RAD,
    NEO_VIEW_MAX_PITCH_RAD
  );
  // At yaw 0 the camera looks along -Z: right = forward x up = +X.
  const forward0 = { x: 0, y: Math.sin(pitch), z: -Math.cos(pitch) };
  const right0 = { x: 1, y: 0, z: 0 };
  const up0 = { x: 0, y: Math.cos(pitch), z: Math.sin(pitch) };
  const ray0 = {
    x: X * right0.x + Y * up0.x + forward0.x,
    y: X * right0.y + Y * up0.y + forward0.y,
    z: X * right0.z + Y * up0.z + forward0.z,
  };
  const yaw = Math.atan2(target.x, target.z) - Math.atan2(ray0.x, ray0.z);
  return {
    forward: rotateAboutY(forward0, yaw),
    right: rotateAboutY(right0, yaw),
    up: rotateAboutY(up0, yaw),
  };
}

/** The world direction of the camera ray through a screen point. */
function rayThrough(frame: CameraFrame, point: ScreenPoint, fovDeg: number, aspect: number): TrackVec3 {
  const { X, Y } = screenTangents(point, fovDeg, aspect);
  return normalizeVec3(
    {
      x: X * frame.right.x + Y * frame.up.x + frame.forward.x,
      y: X * frame.right.y + Y * frame.up.y + frame.forward.y,
      z: X * frame.right.z + Y * frame.up.z + frame.forward.z,
    },
    frame.forward
  );
}

/**
 * Where the camera stands and looks at a NEO view (guided tour 05): `standOff` from the rock's
 * `center`, turned so Earth's center (the Scene's origin, never moved) falls at `layout.earth` and
 * the rock's center at `layout.rock`. Solved, not searched: the frame that puts Earth at its point
 * fixes the ray to the rock's point, the camera steps back along that ray, and a few rounds settle
 * the small change in Earth's direction that the step makes.
 */
export function placeNeoViewCamera(
  center: TrackVec3,
  standOff: number,
  fovDeg: number,
  aspect: number,
  layout: NeoViewLayout
): { readonly position: TrackVec3; readonly lookAt: TrackVec3 } {
  let position = center;
  let frame = frameThrough(normalizeVec3({ x: -center.x, y: -center.y, z: -center.z }, DEFAULT_NEO_DIRECTION), layout.earth, fovDeg, aspect);
  for (let round = 0; round < NEO_VIEW_SOLVE_ROUNDS; round++) {
    const toEarth = normalizeVec3({ x: -position.x, y: -position.y, z: -position.z }, DEFAULT_NEO_DIRECTION);
    frame = frameThrough(toEarth, layout.earth, fovDeg, aspect);
    const toRock = rayThrough(frame, layout.rock, fovDeg, aspect);
    position = {
      x: center.x - toRock.x * standOff,
      y: center.y - toRock.y * standOff,
      z: center.z - toRock.z * standOff,
    };
  }
  const reach = standOff > 0 ? standOff : 1;
  return {
    position,
    lookAt: {
      x: position.x + frame.forward.x * reach,
      y: position.y + frame.forward.y * reach,
      z: position.z + frame.forward.z * reach,
    },
  };
}

function buildNeoViewStop(
  neo: TrackNeoInput,
  earthRadius: number,
  moonOrbitRadius: number,
  fovDeg: number,
  aspect: number
): NeoViewStop {
  const dir = normalizeVec3(neo.direction, DEFAULT_NEO_DIRECTION);
  const standOff = DEFAULT_NEO_STANDOFF_RADII * neo.radius;
  const neoCenter: TrackVec3 = {
    x: dir.x * neo.distance,
    y: dir.y * neo.distance,
    z: dir.z * neo.distance,
  };

  // Earth in frame first, the lit side second (the user, 2026-12-07: "earth wins"): of the two
  // layouts, both with Earth and the rock at their points, keep the one whose camera faces the sun more.
  const sun = normalizeVec3(NEO_VIEW_SUN_DIRECTION, DEFAULT_NEO_DIRECTION);
  let layout: NeoViewLayout | null = null;
  let placed: { position: TrackVec3; lookAt: TrackVec3 } | null = null;
  let bestFacing = -Infinity;
  for (const candidate of neoViewLayouts(aspect)) {
    const pose = placeNeoViewCamera(neoCenter, standOff, fovDeg, aspect, candidate);
    const side = normalizeVec3(
      {
        x: pose.position.x - neoCenter.x,
        y: pose.position.y - neoCenter.y,
        z: pose.position.z - neoCenter.z,
      },
      DEFAULT_NEO_DIRECTION
    );
    const facing = side.x * sun.x + side.y * sun.y + side.z * sun.z;
    if (facing > bestFacing) {
      bestFacing = facing;
      layout = candidate;
      placed = pose;
    }
  }
  const { position, lookAt } = placed!;

  // A near plane clips by depth along the view axis, not by straight-line distance. The rock sits a
  // little off the axis (its layout point), so its front is about `standOff * cos(offset) - radius *
  // viewingScale` deep along the axis; near sits `DEFAULT_NEO_NEAR_FRONT_FRACTION`
  // of the way to `standOff - radius`, well short of that (the test measures the real depth along the look
  // axis). Far reaches past Earth and the Moon's orbit; this gives up the
  // 1e5 standard-buffer ratio cap and requires the logarithmic depth buffer path (signaled via
  // `requiresLogDepth` and `NEO_VIEW_DEPTH_STRATEGY`).
  const frontDepth = standOff - neo.radius;
  const near =
    frontDepth > 0
      ? frontDepth * DEFAULT_NEO_NEAR_FRONT_FRACTION
      : MIN_NEO_SAFE_NEAR;
  // Never let the viewing scale push the drawn rock's front into the near plane.
  const viewingScale =
    neo.radius > 0
      ? Math.min(
          computeViewingScale(
            neo.radius,
            position,
            neoCenter,
            lookAt,
            fovDeg,
            aspect,
            NEO_VIEW_SHARE
          ),
          (standOff - near / NEO_VIEW_FRONT_MARGIN) / neo.radius
        )
      : 1;
  const far = Math.max(
    neo.distance + earthRadius * NEO_FAR_EARTH_MARGIN_RADII + moonOrbitRadius,
    standOff * NEO_FAR_STANDOFF_MULTIPLIER,
    earthRadius * MIN_FAR_EARTH_MULTIPLIER,
    near * FALLBACK_FAR_TO_NEAR_RATIO
  );
  const requiresLogDepth = far / near > DEFAULT_MAX_DEPTH_RATIO;

  return {
    id: `neo:${neo.id}`,
    kind: "neo",
    neoId: neo.id,
    name: neo.name ?? neo.id,
    captionId: `stop.neo.${neo.id}`,
    neoDistance: neo.distance,
    neoRadius: neo.radius,
    standOffDistance: standOff,
    neoCenter,
    viewingScale,
    layout: layout!,
    earthAngularDiameterRad: computeApparentAngularDiameterRad(
      earthRadius,
      neo.distance
    ),
    requiresLogDepth,
    pose: {
      position,
      lookAt,
      near,
      far,
    },
  };
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

function sanitizePositive(value: number | undefined, fallback: number): number {
  if (value === undefined || !Number.isFinite(value) || value <= 0) {
    return fallback;
  }
  return value;
}

function sanitizeFovDeg(value: number | undefined): number {
  if (
    value === undefined ||
    !Number.isFinite(value) ||
    value <= MIN_CAMERA_FOV_DEG ||
    value >= MAX_CAMERA_FOV_DEG
  ) {
    return DEFAULT_CAMERA_FOV_DEG;
  }
  return value;
}

function computeEarthStopDistance(
  earthRadius: number,
  fovDeg: number,
  aspect: number
): number {
  const halfV = (fovDeg * Math.PI) / 360;
  const tanHalfV = Math.tan(halfV);
  const tanHalfShort = Math.min(tanHalfV, tanHalfV * aspect);
  // Flat-disc projected diameter share = earthRadius / (d * tanHalfShort).
  return earthRadius / (DEFAULT_EARTH_SHARE * tanHalfShort);
}

function computeFitDistance(
  fitRadius: number,
  fovDeg: number,
  aspect: number
): number {
  const halfV = (fovDeg * Math.PI) / 360;
  const halfH = Math.atan(Math.tan(halfV) * aspect);
  const paddedRadius = fitRadius * DEFAULT_FIT_PADDING;
  const verticalDistance = paddedRadius / Math.sin(halfV);
  const horizontalDistance = paddedRadius / Math.sin(halfH);
  return Math.max(verticalDistance, horizontalDistance);
}

function computeAdaptiveNearFar(
  cameraDistance: number,
  earthRadius: number,
  maxSceneRadius: number
): { near: number; far: number } {
  const desiredFar = Math.max(
    cameraDistance * ON_TRACK_FAR_CAMERA_MULTIPLIER,
    cameraDistance + maxSceneRadius * ON_TRACK_FAR_SCENE_MARGIN,
    earthRadius * MIN_FAR_EARTH_MULTIPLIER
  );
  const minNearFromRatio = desiredFar / DEFAULT_MAX_DEPTH_RATIO;
  let near = Math.max(
    cameraDistance * ON_TRACK_NEAR_DISTANCE_FRACTION,
    minNearFromRatio
  );
  const maxSafeNear = Math.max(
    MIN_SAFE_NEAR,
    (cameraDistance - earthRadius) * ON_TRACK_MAX_SAFE_NEAR_FRACTION
  );

  let far = desiredFar;
  if (near > maxSafeNear) {
    near = maxSafeNear;
    far = Math.min(desiredFar, near * DEFAULT_MAX_DEPTH_RATIO);
  }
  if (far <= near) {
    far = near * FALLBACK_FAR_TO_NEAR_RATIO;
  }
  return { near, far };
}

function elevationAt(elevation: TrackElevation, u: number): number {
  const { fromPosition, toPosition, fromRad, toRad } = elevation;
  const position = clamp(u, 0, 1);
  if (!(toPosition > fromPosition)) {
    return position >= toPosition ? toRad : fromRad;
  }
  const t = clamp((position - fromPosition) / (toPosition - fromPosition), 0, 1);
  return fromRad + (toRad - fromRad) * t * t * (3 - 2 * t);
}

/**
 * The camera's elevation above the Moon's orbital plane at track position `u` (ticket 15): about
 * 0.16 rad at the Earth stop and nearer, about 0.96 at the Today stop and farther, and between them
 * a smoothstep of the track position, so it never falls as the camera pulls back, has no jump, and
 * starts and ends its climb gently. Every on-track pose uses it.
 */
export function elevationAtTrackPosition(track: CameraTrack, u: number): number {
  return elevationAt(track.elevation, u);
}

export interface CameraElevationInput {
  /** The offset above or below the track applied on the last frame, in radians. */
  readonly offset: number;
  /** The visitor's own drag offset kept so far (default: `offset`). */
  readonly drag?: number;
  /**
   * True when the camera was moved by the Scene itself since the last frame, not by the visitor
   * (a NEO view's move back to the track). Such a move is not a drag.
   */
  readonly movedByScene?: boolean;
  /** Seconds since the last frame (default 0). */
  readonly deltaSec?: number;
  /**
   * How quickly an offset the Scene left eases back to the visitor's drag, in seconds (the time
   * constant; default `CAMERA_ELEVATION_SETTLE_SEC`). 0 cuts back at once (reduced motion).
   */
  readonly settleSec?: number;
  /** The camera's elevation now, after the controls moved it (the visitor's drag and damping). */
  readonly cameraElevation: number;
  /** The elevation the camera was set to on the last frame. */
  readonly lastSetElevation: number;
  /** The track's elevation on the last frame. */
  readonly lastTrackElevation: number;
  /** The track's elevation at the current track position. */
  readonly trackElevation: number;
}

/**
 * The camera's elevation for this frame: the track's elevation plus the visitor's own drag offset
 * (ticket 15). When the controls moved the camera since the last frame, the visitor dragged, and the
 * drag becomes what the visitor now sees above or below the track (bounded by
 * `CAMERA_DRAG_OFFSET_MAX_RAD`); otherwise the drag is kept, so travel never undoes a drag. The
 * total is clamped short of either pole; the offset is not, so leaving the clamp gives the drag back.
 * A camera nobody dragged follows the track exactly.
 *
 * A move by the Scene itself (`movedByScene`: a NEO view's move back to the track) is not a drag:
 * the offset follows where the Scene put the camera and the drag is kept; afterwards the offset
 * eases back to the drag (`settleSec`), so the camera returns to the track's elevation with no jump.
 */
export function composeCameraElevation(input: CameraElevationInput): {
  readonly drag: number;
  readonly offset: number;
  readonly elevation: number;
} {
  let drag = input.drag ?? input.offset;
  let offset: number;
  if (input.movedByScene) {
    offset = input.cameraElevation - input.lastTrackElevation;
  } else if (
    Math.abs(input.cameraElevation - input.lastSetElevation) > CAMERA_DRAG_EPSILON_RAD
  ) {
    drag = clamp(
      input.cameraElevation - input.lastTrackElevation,
      -CAMERA_DRAG_OFFSET_MAX_RAD,
      CAMERA_DRAG_OFFSET_MAX_RAD
    );
    offset = drag;
  } else {
    const settleSec = input.settleSec ?? CAMERA_ELEVATION_SETTLE_SEC;
    const deltaSec = input.deltaSec ?? 0;
    if (!(settleSec > 0)) {
      offset = drag;
    } else {
      const keep = deltaSec > 0 ? Math.exp(-deltaSec / settleSec) : 1;
      offset = drag + (input.offset - drag) * keep;
    }
  }
  if (!Number.isFinite(offset)) offset = drag;
  const elevation = clamp(
    input.trackElevation + offset,
    CAMERA_ELEVATION_MIN_RAD,
    CAMERA_ELEVATION_MAX_RAD
  );
  return { drag, offset, elevation };
}

function computeTrackPoseForDistance(
  distance: number,
  elevationRad: number,
  earthRadius: number,
  maxSceneRadius: number
): CameraPose {
  const position: TrackVec3 = {
    x: 0,
    y: distance * Math.sin(elevationRad),
    z: distance * Math.cos(elevationRad),
  };
  const { near, far } = computeAdaptiveNearFar(
    distance,
    earthRadius,
    maxSceneRadius
  );
  return {
    position,
    lookAt: ORIGIN,
    near,
    far,
  };
}

function sortNeos(neos: readonly TrackNeoInput[]): TrackNeoInput[] {
  return [...neos]
    .filter(
      (n) =>
        Number.isFinite(n.distance) &&
        n.distance > 0 &&
        Number.isFinite(n.radius) &&
        n.radius >= 0
    )
    .sort((a, b) => {
      if (a.distance !== b.distance) return a.distance - b.distance;
      if (a.id < b.id) return -1;
      if (a.id > b.id) return 1;
      return 0;
    });
}

// ---------------------------------------------------------------------------
// Track construction and pose lookup
// ---------------------------------------------------------------------------

interface StopCandidate {
  readonly kind: OnTrackStopKind;
  readonly name: string;
  readonly captionId: string;
  readonly distance: number;
  readonly priority: number;
}

function mergeCloseCandidates(
  candidates: readonly StopCandidate[],
  mergeFactor: number
): StopCandidate[] {
  const sorted = [...candidates].sort((a, b) => {
    if (a.distance !== b.distance) return a.distance - b.distance;
    return b.priority - a.priority;
  });

  const kept: StopCandidate[] = [];
  for (const candidate of sorted) {
    const prev = kept[kept.length - 1];
    if (!prev) {
      kept.push(candidate);
      continue;
    }
    const ratio = candidate.distance / prev.distance;
    if (ratio < mergeFactor) {
      if (candidate.priority > prev.priority) {
        kept[kept.length - 1] = candidate;
      }
    } else {
      kept.push(candidate);
    }
  }
  return kept;
}

export function createCameraTrack(input: TrackInput): CameraTrack {
  const earthRadius = sanitizePositive(input.earthRadius, DEFAULT_EARTH_RADIUS);
  const moonOrbitRadius = sanitizePositive(
    input.moonOrbitRadius,
    DEFAULT_MOON_ORBIT_RADIUS
  );
  const fovDeg = sanitizeFovDeg(input.fovDeg);
  const aspect = sanitizePositive(input.aspect, DEFAULT_ASPECT_FALLBACK);
  const todayStopMode = input.todayStopMode ?? DEFAULT_TODAY_STOP_MODE;

  const neos = sortNeos(input.neos);
  const nearestNeo = neos[0];
  const farthestNeo = neos[neos.length - 1];

  const maxNeoOuterRadius = farthestNeo
    ? Math.max(...neos.map((n) => n.distance + n.radius))
    : 0;
  const maxSceneRadius = Math.max(moonOrbitRadius, maxNeoOuterRadius);

  const earthDistance = computeEarthStopDistance(earthRadius, fovDeg, aspect);
  const moonDistance = computeFitDistance(moonOrbitRadius, fovDeg, aspect);

  const todayTargetRadius =
    todayStopMode === "nearest-neo" && nearestNeo
      ? Math.max(moonOrbitRadius, nearestNeo.distance + nearestNeo.radius)
      : maxSceneRadius;
  const todayDistance = computeFitDistance(todayTargetRadius, fovDeg, aspect);

  const minDistance = Math.min(
    DEFAULT_MIN_TRACK_DISTANCE_EARTH_RADII * earthRadius,
    earthDistance
  );
  const maxDistance = Math.max(
    minDistance * MIN_MAX_TO_MIN_DISTANCE_RATIO,
    farthestNeo ? farthestNeo.distance * DEFAULT_FAR_NEO_MULTIPLIER : 0,
    moonOrbitRadius * DEFAULT_MIN_FAR_MOON_MULTIPLIER,
    todayDistance
  );

  const logMin = Math.log(minDistance);
  const logMax = Math.log(maxDistance);

  const candidates: StopCandidate[] = [
    {
      kind: "earth",
      name: "Earth",
      captionId: "stop.earth",
      distance: earthDistance,
      priority: 4,
    },
    {
      kind: "moon",
      name: "Moon",
      captionId: "stop.moon",
      distance: moonDistance,
      priority: neos.length <= 1 ? 3 : 2,
    },
  ];

  if (nearestNeo) {
    const nearestFitRadius = Math.max(
      earthRadius,
      nearestNeo.distance + nearestNeo.radius
    );
    candidates.push({
      kind: "nearest",
      name: "Nearest",
      captionId: "stop.nearest",
      distance: computeFitDistance(nearestFitRadius, fovDeg, aspect),
      priority: 1,
    });
    candidates.push({
      kind: "today",
      name: "Today",
      captionId: "stop.today",
      distance: todayDistance,
      priority: neos.length <= 1 ? 2 : 3,
    });
  }

  const merged = mergeCloseCandidates(candidates, DEFAULT_STOP_MERGE_FACTOR);

  const placedStops = merged.map((c) => {
    const trackPosition = clamp(
      (Math.log(c.distance) - logMin) / (logMax - logMin),
      0,
      1
    );
    return { candidate: c, trackPosition };
  });

  // The climb runs from the Earth stop to the Today stop (the last on-track stop when Today merged,
  // as `getTodayStop` reads it).
  const earthPlaced =
    placedStops.find((s) => s.candidate.kind === "earth") ?? placedStops[0];
  const todayPlaced =
    placedStops.find((s) => s.candidate.kind === "today") ??
    placedStops[placedStops.length - 1];
  const elevation: TrackElevation = {
    fromPosition: earthPlaced.trackPosition,
    toPosition: todayPlaced.trackPosition,
    fromRad: TRACK_ELEVATION_AT_EARTH_RAD,
    toRad: TRACK_ELEVATION_AT_TODAY_RAD,
  };

  const trackStops: OnTrackStop[] = placedStops.map(({ candidate: c, trackPosition }) => {
    const exactDistance = Math.exp(logMin + (logMax - logMin) * trackPosition);
    return {
      id: c.kind,
      kind: c.kind,
      name: c.name,
      captionId: c.captionId,
      trackPosition,
      distance: exactDistance,
      pose: computeTrackPoseForDistance(
        exactDistance,
        elevationAt(elevation, trackPosition),
        earthRadius,
        maxSceneRadius
      ),
    };
  });

  const neoStops: NeoViewStop[] = neos.map((neo) =>
    buildNeoViewStop(neo, earthRadius, moonOrbitRadius, fovDeg, aspect)
  );
  const stops: TrackStop[] = [...trackStops, ...neoStops];

  return {
    minDistance,
    maxDistance,
    logMin,
    logMax,
    earthRadius,
    moonOrbitRadius,
    maxSceneRadius,
    fovDeg,
    aspect,
    elevation,
    trackStops,
    neoStops,
    stops,
  };
}

export type StepDirection = "next" | "prev";

export interface ReducedMotionPath {
  readonly landingStop: OnTrackStop;
  readonly stops: readonly TrackStop[];
}

export function getPoseAtTrackPosition(
  track: CameraTrack,
  u: number
): CameraPose {
  const clamped = clamp(u, 0, 1);
  const distance = Math.exp(
    track.logMin + (track.logMax - track.logMin) * clamped
  );
  return computeTrackPoseForDistance(
    distance,
    elevationAt(track.elevation, clamped),
    track.earthRadius,
    track.maxSceneRadius
  );
}

// ---------------------------------------------------------------------------
// Navigation, playback, easing, and reduced motion
// ---------------------------------------------------------------------------

/**
 * Steps one stop forward or backward across `track.stops`.
 * Stepping past the first or last stop does nothing (returns the current stop).
 */
export function stepStop(
  track: CameraTrack,
  currentStopId: string,
  direction: StepDirection
): TrackStop {
  const index = track.stops.findIndex((s) => s.id === currentStopId);
  if (index < 0) {
    return track.stops[0];
  }
  if (direction === "next") {
    return track.stops[Math.min(index + 1, track.stops.length - 1)];
  }
  return track.stops[Math.max(index - 1, 0)];
}

/**
 * Steps between NEO views ordered nearest to farthest.
 * Stops (clamps) at the first and last NEO without wrapping.
 * Returns `null` when the day has no NEOs.
 */
export function stepNeoView(
  track: CameraTrack,
  currentNeoId: string | null,
  direction: StepDirection
): NeoViewStop | null {
  if (track.neoStops.length === 0) {
    return null;
  }
  if (currentNeoId === null) {
    return direction === "next"
      ? track.neoStops[0]
      : track.neoStops[track.neoStops.length - 1];
  }
  const index = track.neoStops.findIndex(
    (s) => s.neoId === currentNeoId || s.id === currentNeoId
  );
  if (index < 0) {
    return track.neoStops[0];
  }
  if (direction === "next") {
    return track.neoStops[Math.min(index + 1, track.neoStops.length - 1)];
  }
  return track.neoStops[Math.max(index - 1, 0)];
}

/**
 * Advances a scalar track position in [0, 1] by `deltaSec` at `playbackRate`
 * (where 1 is the baseline pace and 20 is twenty times baseline pace).
 */
export function advanceTrackPosition(
  trackPosition: number,
  deltaSec: number,
  playbackRate = 1
): number {
  const current = clamp(trackPosition, 0, 1);
  if (
    !Number.isFinite(deltaSec) ||
    deltaSec <= 0 ||
    !Number.isFinite(playbackRate)
  ) {
    return current;
  }
  const deltaU = (deltaSec * playbackRate) / DEFAULT_PULLBACK_DURATION_SEC;
  return clamp(current + deltaU, 0, 1);
}

/**
 * Returns the Today stop (or the outermost on-track stop when Today merged into Moon).
 */
export function getTodayStop(track: CameraTrack): OnTrackStop {
  return (
    track.trackStops.find((s) => s.kind === "today") ??
    track.trackStops[track.trackStops.length - 1]
  );
}

/**
 * Duration in seconds for the opening pull-back from Earth to Today at `playbackRate`.
 * Never exceeds DEFAULT_PULLBACK_DURATION_SEC at baseline rate 1.
 */
export function getPullbackDurationSec(
  track: CameraTrack,
  playbackRate = 1
): number {
  const earthStop =
    track.trackStops.find((s) => s.kind === "earth") ?? track.trackStops[0];
  const todayStop = getTodayStop(track);
  const span = Math.max(0, todayStop.trackPosition - earthStop.trackPosition);
  const safeRate =
    Number.isFinite(playbackRate) && playbackRate > 0 ? playbackRate : 1;
  return (span * DEFAULT_PULLBACK_DURATION_SEC) / safeRate;
}

/**
 * Smooth cubic ease-in-out curve for moves between stops.
 */
export function easeTrackMove(t: number): number {
  const u = clamp(t, 0, 1);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

/**
 * Interpolates between two track positions using `easeTrackMove`.
 */
export function interpolateTrackPosition(
  fromU: number,
  toU: number,
  t: number
): number {
  const start = clamp(fromU, 0, 1);
  const end = clamp(toU, 0, 1);
  return clamp(start + (end - start) * easeTrackMove(t), 0, 1);
}

/**
 * Reduced-motion path: only the discrete stop poses (cuts, no in-between poses),
 * with the first-visit landing set to the Today stop.
 */
export function getReducedMotionPath(track: CameraTrack): ReducedMotionPath {
  return {
    landingStop: getTodayStop(track),
    stops: track.stops,
  };
}

/**
 * Returns the initial stop for a first visit, honoring reduced motion and
 * `DEFAULT_FIRST_VISIT_STOP`.
 */
export function getFirstVisitLandingStop(
  track: CameraTrack,
  reducedMotion: boolean
): OnTrackStop {
  if (reducedMotion || DEFAULT_FIRST_VISIT_STOP === "today") {
    return getTodayStop(track);
  }
  return (
    track.trackStops.find((s) => s.kind === "earth") ?? track.trackStops[0]
  );
}
