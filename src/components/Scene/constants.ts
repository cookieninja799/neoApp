import {
  EARTH_RADII_PER_LUNAR_DISTANCE,
  MOON_RADIUS_KM,
  EARTH_RADIUS_KM,
} from "@/lib/scene/space";

// Unit: one Earth radius. Earth's radius is 1; the Moon's orbit is at 60.336.

// Drawn, not data: local NASA SVS Blue Marble equirectangular texture path.
export const EARTH_TEXTURE_PATH = "/textures/earth-blue-marble.png";

// Drawn, not data: slow decorative axial rotation speed for Earth (rad/s).
export const EARTH_ROTATION_RAD_PER_SEC = 0.04;

// True: the Moon's orbit radius in Earth radii (60.336).
export const MOON_ORBIT_RADIUS_TRUE = EARTH_RADII_PER_LUNAR_DISTANCE;

// True: the Moon's radius in Earth radii (0.2727).
export const MOON_RADIUS = MOON_RADIUS_KM / EARTH_RADIUS_KM;

// Drawn, not data: slow decorative orbital rate for the Moon (rad/s).
export const MOON_ORBIT_RAD_PER_SEC = 0.025;

// Drawn, not data: screen-space width of the Moon's orbit line, in CSS pixels.
export const MOON_RING_LINE_WIDTH_PX = 1.5;

// Drawn, not data: segments in the Moon's orbit line.
export const MOON_RING_SEGMENTS = 192;

// Drawn, not data: background star count for subtle depth without competing with NEOs.
export const STAR_COUNT = 380;

// Drawn, not data: star size in CSS pixels (stars do not scale with distance).
export const STAR_POINT_SIZE_PX = 1.6;

// Drawn, not data: dim star color (the old 0.32 opacity of #5b7396 over the background,
// as a plain color, so the sky can be drawn before everything else with no transparency).
export const STAR_COLOR = "#2f3d57";

// Drawn, not data: radius of the sky shell around the camera. Any value inside the
// near and far planes works: the sky is drawn first with depth testing off.
export const STAR_SKY_RADIUS = 100;

// Drawn, not data: fixed seed so the decorative starfield is identical on every load.
export const STARFIELD_SEED = 0x51a7f1ed;

// Drawn, not data: spin rate multiplier for a NEO mesh's decorative rotation.
export const NEO_SPIN_RATE_RAD_PER_SEC = 0.35;

// Drawn, not data: smallest pick target of a NEO, in CSS pixels across (spec: at least 24).
export const NEO_MIN_PICK_PX = 24;

// Drawn, not data: how far outside a marker its gold halo ring sits, in CSS pixels across.
export const NEO_HALO_EXTRA_PX = 8;

// Drawn, not data: how far outside a marker its selection or hover ring sits, in CSS pixels across.
export const NEO_SELECTION_EXTRA_PX = 14;

// Drawn, not data: size of the locator pip for Earth when it is under a couple of pixels.
export const EARTH_PIP_PX = 6;

// Drawn, not data: Earth is labeled with a pip while its drawn diameter is under this many CSS pixels.
export const EARTH_PIP_BELOW_PX = 2;

// Drawn, not data: Earth, surface material tuning and subtle atmospheric rim opacity.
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

// Drawn, not data: NEO-view light intensities (hard sunlight, dark shadow side, readable backlit crescents).
export const NEO_VIEW_AMBIENT_LIGHT_INTENSITY = 0.08;
export const NEO_VIEW_HEMISPHERE_LIGHT_INTENSITY = 0;
export const NEO_VIEW_KEY_LIGHT_INTENSITY = 3.6;
export const NEO_VIEW_FILL_LIGHT_INTENSITY = 0.65;

// Drawn, not data: Scene camera vertical field of view in degrees.
export const CAMERA_FOV = 45;

// Drawn, not data: near and far planes. With the logarithmic depth buffer the
// ratio (2e7) is held; a NEO view's ratio is about 7e6 to 1e9 (spec Slice 2).
export const CAMERA_NEAR = 0.05;
export const CAMERA_FAR = 1_000_000;

// Drawn, not data: default camera elevation factors and derived oblique angle over the Moon's orbit.
const CAMERA_ELEVATION_Y_FACTOR = 0.62;
const CAMERA_ELEVATION_Z_FACTOR = 1.48;
export const CAMERA_ELEVATION_RAD = Math.atan2(
  CAMERA_ELEVATION_Y_FACTOR,
  CAMERA_ELEVATION_Z_FACTOR
);

// Drawn, not data: a placeholder camera position before the first fit.
export const INITIAL_CAMERA_POSITION: [number, number, number] = [0, 40, 100];

// Drawn, not data: zoom-out headroom multiplier above the fitted default camera distance.
export const CAMERA_MAX_DISTANCE_MULTIPLIER = 1.8;

// Drawn, not data: closest zoom limit, a little above Earth's surface.
export const MIN_CAMERA_DISTANCE = 1.8;

// Drawn, not data: margins keeping the outermost NEO and the Moon's orbit clear of edges and overlays.
export const HORIZONTAL_FIT_PADDING = 1.12;
export const VERTICAL_FIT_PADDING = 1.18;

// Drawn, not data: calm astronomical color palette (never red or alarmist).
export const SCENE_COLORS = {
  background: "#050814",
  earthFallback: "#254c7c",
  earthAtmosphere: "#6aa6e8",
  earthPip: "#8fc2ff",
  moonOrbitRing: "#7f9bb8",
  moonSurface: "#c7cfd9",
  neoStandard: "#b8c9dc",
  neoStandardEmissive: "#5e7fa3",
  neoHazardous: "#ebd8b5",
  neoHazardousEmissive: "#c99b52",
  neoHazardousHalo: "#e5b869",
  neoSelectedRing: "#f8fafc",
} as const;
