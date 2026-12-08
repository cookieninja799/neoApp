/**
 * Input ownership between the guided tour and the track controller.
 * Pure: no DOM, no `three`, no React.
 */
import type { TourPhase } from "@/lib/scene/tourController";

export type TourInputOwner = "tour" | "track" | "none";

export type TourInputKind =
  | "wheel"
  | "swipe"
  | "key-space"
  | "key-arrow"
  | "key-page"
  | "key-escape"
  | "key-bracket"
  | "key-home-end"
  | "key-tab"
  | "drag"
  | "pinch";

export interface TourInputOptions {
  /** True when a NEO panel or the accessible list drawer is open over the Scene. */
  readonly overlayOpen?: boolean;
}

/**
 * Decides who owns a visitor input given the tour's current phase.
 *
 * - While the tour runs (`playing`, `waiting`, `held`): wheel, swipe, Space,
 *   arrows and Page Up/Down go to the tour (or nowhere while `held`); Esc skips
 *   unless an overlay is open; drag still turns the camera (`track`); Tab,
 *   pinch, `[`/`]`, Home and End do nothing (`none`).
 * - Once `ended`: everything returns to `track` unchanged (Tab stays `none`).
 */
export function tourInputOwner(
  phase: TourPhase,
  input: TourInputKind,
  options?: TourInputOptions,
): TourInputOwner {
  if (input === "key-tab") return "none";
  if (input === "drag") return "track";

  if (phase === "ended") {
    return "track";
  }

  // Tour is active (playing, waiting, or held).
  if (input === "pinch" || input === "key-bracket" || input === "key-home-end") {
    return "none";
  }
  if (input === "key-escape") {
    return options?.overlayOpen ? "none" : "tour";
  }
  if (phase === "held") {
    return "none";
  }
  return "tour";
}
