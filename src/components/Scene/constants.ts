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

// Drawn, not data: Earth surface material tuning and subtle atmospheric rim opacity.
export const EARTH_ROUGHNESS = 0.72;
export const EARTH_METALNESS = 0.04;
export const EARTH_EMISSIVE_COLOR = "#10284a";
export const EARTH_EMISSIVE_INTENSITY = 0.28;
export const EARTH_ATMOSPHERE_OPACITY = 0.22;

// Drawn, not data: Scene light intensities keeping Earth and NEOs legible against space.
export const AMBIENT_LIGHT_INTENSITY = 1.05;
export const HEMISPHERE_LIGHT_INTENSITY = 0.75;
export const KEY_LIGHT_INTENSITY = 2.6;
export const FILL_LIGHT_INTENSITY = 0.65;

// Drawn, not data: Scene camera vertical field of view in degrees and far clipping plane.
export const CAMERA_FOV = 45;
export const CAMERA_FAR = 600;

// Drawn, not data: default camera elevation factors and derived oblique angle over Moon's orbit.
const CAMERA_ELEVATION_Y_FACTOR = 0.62;
const CAMERA_ELEVATION_Z_FACTOR = 1.48;
export const CAMERA_ELEVATION_RAD = Math.atan2(
  CAMERA_ELEVATION_Y_FACTOR,
  CAMERA_ELEVATION_Z_FACTOR
);

// Drawn, not data: default camera position framing Earth, Moon's orbit, and today's NEOs.
export const DEFAULT_CAMERA_POSITION: [number, number, number] = [
  0,
  MAX_NEO_DISTANCE * CAMERA_ELEVATION_Y_FACTOR,
  MAX_NEO_DISTANCE * CAMERA_ELEVATION_Z_FACTOR,
];

// Drawn, not data: visual radius multiplier around each NEO when computing the camera fit sphere.
export const NEO_FIT_SIZE_MULTIPLIER = 2;

// Drawn, not data: zoom-out headroom multiplier above the aspect-fitted default camera distance.
export const CAMERA_MAX_DISTANCE_MULTIPLIER = 1.8;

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
