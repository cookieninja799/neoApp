import { MAX_NEO_DISTANCE, MOON_ORBIT_RADIUS } from "@/lib/scene/values";

// Drawn, not data: local NASA SVS Blue Marble equirectangular texture path.
export const EARTH_TEXTURE_PATH = "/textures/earth-blue-marble.png";

// Drawn, not data: slow decorative axial rotation speed for Earth (rad/s).
export const EARTH_ROTATION_RAD_PER_SEC = 0.04;

// Drawn, not data: subtle Moon marker radius on the Moon's orbit ring.
export const MOON_RADIUS = 0.22;

// Drawn, not data: slow decorative orbital rate for the Moon marker (rad/s).
export const MOON_ORBIT_RAD_PER_SEC = 0.025;

// Drawn, not data: visual thickness of the Moon's orbit yardstick ring.
export const MOON_RING_TUBE_RADIUS = 0.032;

// Drawn, not data: background star count for subtle depth without competing with NEOs.
export const STAR_COUNT = 380;

// Drawn, not data: point size for background stars so they stay smaller than any NEO.
export const STAR_POINT_SIZE = 0.28;

// Drawn, not data: low opacity for background stars so they clearly recede behind data.
export const STAR_OPACITY = 0.32;

// Drawn, not data: inner radius of the decorative background starfield shell.
export const STAR_MIN_RADIUS = 95;

// Drawn, not data: outer radius of the decorative background starfield shell.
export const STAR_MAX_RADIUS = 175;

// Drawn, not data: fixed seed so the decorative starfield is identical on every load.
export const STARFIELD_SEED = 0x51a7f1ed;

// Drawn, not data: angular speed multiplier converting monotonic Scene speed to rad/s.
export const NEO_SPEED_SCALE_RAD_PER_SEC = 0.22;

// Drawn, not data: minimum invisible hit-sphere radius so small NEOs remain clickable.
export const NEO_MIN_PICK_RADIUS = 0.65;

// Drawn, not data: halo ring radius multiplier around a Potentially hazardous NEO.
export const NEO_HALO_RADIUS_MULTIPLIER = 1.85;

// Drawn, not data: selection/hover ring radius multiplier around a NEO.
export const NEO_SELECTION_RING_MULTIPLIER = 2.45;

// Drawn, not data: Scene camera vertical field of view in degrees.
export const CAMERA_FOV = 45;

// Drawn, not data: default camera position framing at least MAX_NEO_DISTANCE (18) vertically at fov 45.
export const DEFAULT_CAMERA_POSITION: [number, number, number] = [
  0,
  MAX_NEO_DISTANCE,
  MAX_NEO_DISTANCE * 2.35,
];

// Drawn, not data: closest zoom limit keeping Earth and the Moon's orbit ring (radius 6) in view.
export const MIN_CAMERA_DISTANCE = MOON_ORBIT_RADIUS * 2.5;

// Drawn, not data: farthest zoom limit keeping Earth and the Moon's orbit readable.
export const MAX_CAMERA_DISTANCE = MAX_NEO_DISTANCE * 4.2;

// Drawn, not data: calm astronomical color palette (never red or alarmist).
export const SCENE_COLORS = {
  background: "#050814",
  earthFallback: "#254c7c",
  earthAtmosphere: "#6aa6e8",
  moonOrbitRing: "#7f9bb8",
  moonSurface: "#c7cfd9",
  starfield: "#5b7396",
  neoStandard: "#b8c9dc",
  neoStandardEmissive: "#5e7fa3",
  neoHazardous: "#ebd8b5",
  neoHazardousEmissive: "#c99b52",
  neoHazardousHalo: "#e5b869",
  neoSelectedRing: "#f8fafc",
} as const;
