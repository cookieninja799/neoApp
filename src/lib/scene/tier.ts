/**
 * Pure Scene tier decision module (phone tier and reduced-motion tier).
 *
 * Pure. No `three`, no DOM, no React, no GPU dependencies.
 *
 * Spec Slice 6 defines the phone tier by "viewport width and/or coarse pointer".
 * This module uses logical OR (`narrowViewport || pointer === "coarse"`):
 * - A narrow viewport (`viewportWidth < PHONE_WIDTH_BREAKPOINT_PX`) gets the
 *   phone tier even with a fine pointer (for example a narrow desktop window or
 *   responsive preview), matching Tailwind's `md` (768 px) layout breakpoint.
 * - A coarse pointer (`pointer === "coarse"`) gets the phone tier even on a
 *   wide viewport (for example a landscape phone or tablet), so touch devices
 *   with mobile GPUs stay on the lighter tier and keep the 1.5 DPR cap.
 *
 * Reduced motion (`prefers-reduced-motion: reduce`) is orthogonal and combines
 * with the phone tier: a phone with reduced motion gets the still, light tier.
 */

// ---------------------------------------------------------------------------
// Exported constants for later Scene wiring
// ---------------------------------------------------------------------------

/** Viewport width threshold in CSS pixels below which the phone tier applies (matches Tailwind `md`). */
export const PHONE_WIDTH_BREAKPOINT_PX = 768;

/** Maximum device pixel ratio on the phone tier (spec Slice 6). */
export const PHONE_DPR_CAP = 1.5;

/** Maximum device pixel ratio on the desktop tier (matches SceneCanvas's `[1, 2]` cap). */
export const DESKTOP_DPR_CAP = 2;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type PointerType = "coarse" | "fine";

export type SceneFrameloop = "always" | "demand";

export interface SceneTierInput {
  /** Viewport width in CSS pixels. */
  readonly viewportWidth: number;
  /** Primary pointer precision (`coarse` for touch, `fine` for mouse/trackpad). */
  readonly pointer: PointerType;
  /** Whether the visitor has `prefers-reduced-motion: reduce` enabled. */
  readonly reducedMotion: boolean;
}

export interface SceneTier {
  /** True on narrow viewports or coarse-pointer devices (lighter Scene). */
  readonly phone: boolean;
  /** True when `prefers-reduced-motion: reduce` is active (still Scene). */
  readonly reducedMotion: boolean;
  /** Upper device pixel ratio cap (1.5 on phone, 2 on desktop). */
  readonly dprCap: number;
  /** `@react-three/fiber` frameloop mode: `"demand"` under reduced motion, `"always"` otherwise. */
  readonly frameloop: SceneFrameloop;
  /** Whether Scene elements may move on their own (`false` under reduced motion). */
  readonly allowsAutoMotion: boolean;
}

// ---------------------------------------------------------------------------
// Pure tier resolver
// ---------------------------------------------------------------------------

function isNarrowViewport(viewportWidth: number): boolean {
  return (
    Number.isFinite(viewportWidth) &&
    viewportWidth > 0 &&
    viewportWidth < PHONE_WIDTH_BREAKPOINT_PX
  );
}

/**
 * Resolves the Scene's rendering tier from viewport width, pointer precision,
 * and reduced-motion preference.
 */
export function resolveSceneTier(input: SceneTierInput): SceneTier {
  const phone =
    isNarrowViewport(input.viewportWidth) || input.pointer === "coarse";
  const reducedMotion = Boolean(input.reducedMotion);

  return {
    phone,
    reducedMotion,
    dprCap: phone ? PHONE_DPR_CAP : DESKTOP_DPR_CAP,
    frameloop: reducedMotion ? "demand" : "always",
    allowsAutoMotion: !reducedMotion,
  };
}

/**
 * The part of a frame's `delta` (seconds) that a self-driven motion (Earth's
 * spin, the Moon's orbit, a NEO's tumble) may advance by. Zero under reduced
 * motion: a frame drawn on demand for the visitor's drag turns nothing.
 */
export function autoMotionDelta(tier: SceneTier, delta: number): number {
  if (!tier.allowsAutoMotion || !Number.isFinite(delta) || delta <= 0) return 0;
  return delta;
}
