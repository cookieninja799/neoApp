// Drawn, not data: Earth, sky and bloom look values (ticket 08). Kept apart from
// constants.ts so the parallel Scene tickets do not collide on that file.

// Seed of the richer star field (fixed so every load draws the same sky).
export const ART_STARFIELD_SEED = 0x51a7f1ed;

// Radius of the sky shell around the camera (drawn first with depth testing off).
export const ART_SKY_RADIUS = 100;

// How far the atmosphere shell stands out from the Earth's surface (a scale).
export const EARTH_ATMOSPHERE_SCALE = 1.05;

// Bloom (desktop only): strength, radius and the luminance a pixel must pass to glow.
// The threshold is above the gold halo and the NEO emissives, so only the lit
// Earth edge glows and the hazardous halo stays a ring.
export const BLOOM_STRENGTH = 0.55;
export const BLOOM_RADIUS = 0.6;
export const BLOOM_THRESHOLD = 0.95;
