/**
 * Visibility rules for HUD surfaces and Scene labels across the tour's states.
 * Pure: no DOM, no `three`, no React.
 *
 * In `ended`, ticket 01 restores everything `master` shows today unchanged;
 * ticket 03 changes the `ended` branch to the HUD verdict.
 */
import type { TourPhase } from "@/lib/scene/tourController";
import type { TourBeatId, TourLabelException } from "@/lib/scene/tourPlan";

export interface TourVisibilityInput {
  readonly phase: TourPhase;
  readonly beatId: TourBeatId | null;
  readonly labelException: TourLabelException;
}

export interface TourVisibility {
  /** Skip and Next on the bottom edge. */
  readonly showTourControls: boolean;
  /** Beat 1's "What are NEOs?" block. */
  readonly showIntroBlock: boolean;
  /** "Start the tour again" button (in `ended`). */
  readonly showRestartButton: boolean;
  /** Master's SceneHud (readout, stops, legend, ruler, distance control, NEO picker). */
  readonly showSceneHud: boolean;
  /** How NeoViewHud renders its card: hidden, caption-only (beat 4), or full (`ended`). */
  readonly neoViewCardMode: "hidden" | "tour-caption" | "full";
  /** Whether NEO name pills show in SceneLabels. */
  readonly showNeoLabels: boolean;
  /** Whether the Moon's label shows in SceneLabels. */
  readonly showMoonLabel: boolean;
  /** Whether Earth's label shows. */
  readonly showEarthLabel: boolean;
}

export function tourVisibility(input: TourVisibilityInput): TourVisibility {
  if (input.phase === "ended") {
    return {
      showTourControls: false,
      showIntroBlock: false,
      showRestartButton: true,
      showSceneHud: true,
      neoViewCardMode: "full",
      showNeoLabels: true,
      showMoonLabel: true,
      showEarthLabel: true,
    };
  }

  return {
    showTourControls: true,
    showIntroBlock: input.beatId === "intro",
    showRestartButton: false,
    showSceneHud: false,
    neoViewCardMode: input.beatId === "rock" ? "tour-caption" : "hidden",
    showNeoLabels: input.labelException === "neo-names",
    showMoonLabel: input.labelException === "earth-and-moon",
    showEarthLabel: input.labelException === "earth-and-moon",
  };
}
