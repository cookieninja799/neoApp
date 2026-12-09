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
  /** Current live distanceMode (0 true to 1 compressed); keeps compressed label visible until tween ends. */
  readonly distanceMode?: number;
  /** The phone layout, where the name pills write lunar distances as "LD". */
  readonly phone?: boolean;
}

export interface TourVisibility {
  /** Skip and Next on the bottom edge. */
  readonly showTourControls: boolean;
  /** Beat 1's "What are NEOs?" block. */
  readonly showIntroBlock: boolean;
  /** Visible compressed-view label during the tour whenever distances are compressed (or still tweening out). */
  readonly showCompressedLabel: boolean;
  /** The line saying what "LD" on the name pills means: on a phone, while the tour shows them. */
  readonly showShortDistanceGloss: boolean;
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
      showShortDistanceGloss: false,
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

  // The beat asks for the compressed view, or the picture is still easing out of it (any beat:
  // a step back to beat 1 eases too).
  const compressedActive =
    (input.layout === "compressed" && input.layoutLabeled === true) ||
    (input.distanceMode ?? 0) > 0.01;
  const showNeoLabels = input.labelException === "neo-names";

  return {
    showTourControls: true,
    showIntroBlock: input.beatId === "intro",
    showCompressedLabel: compressedActive,
    showShortDistanceGloss: input.phone === true && showNeoLabels,
    showRestartButton: false,
    showSceneHud: false,
    neoViewCardMode: input.beatId === "rock" ? "tour" : "hidden",
    showNeoLabels,
    showArrivalLabels: input.labelException === "arrival-times",
    showMoonLabel: input.labelException === "earth-and-moon",
    showEarthLabel:
      input.labelException === "earth-and-moon" || input.beatId === "pullback",
    showRulerRingLabels: input.beatId === "light",
  };
}
