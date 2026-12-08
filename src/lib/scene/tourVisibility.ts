/**
 * Visibility rules for HUD surfaces and Scene labels across the tour's states.
 * Pure: no DOM, no `three`, no React.
 *
 * In `ended`, ticket 01 restores everything `master` shows today unchanged;
 * ticket 03 changes the `ended` branch to the HUD verdict.
 */
import type { TourPhase } from "@/lib/scene/tourController";
import type { TourBeatId, TourLabelException, TourLayout } from "@/lib/scene/tourPlan";

export interface TourVisibilityInput {
  readonly phase: TourPhase;
  readonly beatId: TourBeatId | null;
  readonly labelException: TourLabelException;
  readonly layout?: TourLayout;
  readonly layoutLabeled?: boolean;
  /**
   * True while the picture on screen is still drawn compressed (the Scene's effective layout, not
   * the control's value): the label stays until the picture is true, and beat 1's block, which
   * sits where the label does, waits for it.
   */
  readonly drawnCompressed?: boolean;
}

export interface TourVisibility {
  /** Skip and Next on the bottom edge. */
  readonly showTourControls: boolean;
  /** Beat 1's "What are NEOs?" block. */
  readonly showIntroBlock: boolean;
  /** Visible compressed-view label during the tour whenever distances are compressed (or still tweening out). */
  readonly showCompressedLabel: boolean;
  /** "Start the tour again" button (in `ended`). */
  readonly showRestartButton: boolean;
  /** Master's SceneHud (readout, stops, legend, ruler, distance control, NEO picker). */
  readonly showSceneHud: boolean;
  /** How NeoViewHud renders its card: hidden, tour mode (beat 4), or full (`ended`). */
  readonly neoViewCardMode: "hidden" | "tour" | "full";
  /** Whether NEO name pills show in SceneLabels. */
  readonly showNeoLabels: boolean;
  /** Whether ruler arrival-time lines under NEO pills show in SceneLabels. */
  readonly showArrivalLabels: boolean;
  /** Whether the Moon's label shows in SceneLabels. */
  readonly showMoonLabel: boolean;
  /** Whether Earth's label shows (`EarthPip`). */
  readonly showEarthLabel: boolean;
  /** Whether ruler ring labels show (`RulerLayer`). */
  readonly showRulerRingLabels: boolean;
}

export function tourVisibility(input: TourVisibilityInput): TourVisibility {
  if (input.phase === "ended") {
    return {
      showTourControls: false,
      showIntroBlock: false,
      showCompressedLabel: false,
      showRestartButton: true,
      showSceneHud: true,
      neoViewCardMode: "full",
      showNeoLabels: true,
      showArrivalLabels: true,
      showMoonLabel: true,
      showEarthLabel: true,
      showRulerRingLabels: true,
    };
  }

  const drawnCompressed = input.drawnCompressed === true;
  const compressedActive =
    (input.layout === "compressed" && input.layoutLabeled === true) ||
    drawnCompressed;

  return {
    showTourControls: true,
    showIntroBlock: input.beatId === "intro" && !drawnCompressed,
    showCompressedLabel: compressedActive,
    showRestartButton: false,
    showSceneHud: false,
    neoViewCardMode: input.beatId === "rock" ? "tour" : "hidden",
    showNeoLabels: input.labelException === "neo-names",
    showArrivalLabels: input.labelException === "arrival-times",
    showMoonLabel: input.labelException === "earth-and-moon",
    showEarthLabel:
      input.labelException === "earth-and-moon" || input.beatId === "pullback",
    showRulerRingLabels: input.beatId === "light",
  };
}
