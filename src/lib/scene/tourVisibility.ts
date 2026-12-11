/**
 * Visibility rules for HUD surfaces and Scene labels across the tour's states.
 * Pure: no DOM, no `three`, no React.
 *
 * The tour's branch is ticket 01's. The `ended` branch (free exploration) is guided-tour 03's,
 * the HUD verdict of 2026-12-07: no cards and no name pills at rest; a NEO's or Earth's label
 * shows only while it is hovered or focused (desktop), or after a tap on it (phone); the
 * controls are one dim line on the bottom edge; every number a hidden card held is one tap away.
 */
import type { RulerState } from "@/lib/scene/rulerController";
import type { TourPhase } from "@/lib/scene/tourController";
import type { TourBeatId, TourLabelException, TourLayout } from "@/lib/scene/tourPlan";

/** Earth, as a reveal target; any other target is a NEO's id. */
export const EARTH_TARGET = "earth";

/** What a label can be revealed for: a NEO's id, or `EARTH_TARGET`. */
export type RevealTarget = string;

/** What the pointer, the keyboard and a finger are on (each null when on nothing of the Scene). */
export interface RevealInput {
  /** Under a mouse or pen (desktop). */
  readonly hovered?: RevealTarget | null;
  /** Holding keyboard focus. */
  readonly focused?: RevealTarget | null;
  /** The last tap's object (phone); a tap on empty space sets it to null. */
  readonly tapped?: RevealTarget | null;
}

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
  /** The phone tier: a tap stands in for hover. */
  readonly phone?: boolean;
  /** Free exploration only: what is hovered, focused or tapped. */
  readonly reveal?: RevealInput;
  /**
   * Free exploration only: true where true and compressed differ (the overview stops); false at
   * the Earth stop and at a NEO view, where the picture stays true whatever the control says.
   */
  readonly canCompress?: boolean;
  /** Free exploration only: the camera is at a NEO view. */
  readonly inNeoView?: boolean;
  readonly reducedMotion?: boolean;
  /** Free exploration only: the light run holds the line (`rulerHoldsLine`). */
  readonly lightRunActive?: boolean;
}

/**
 * Whether the light run holds the line (its strip shown, its arrival labels on the NEOs): while
 * it runs, or is paused with light time traveled, so its clock always names the rate. The tour's
 * light beat leaves the ruler paused at 0 s, which is a rest, not a run.
 */
export function rulerHoldsLine(ruler: Pick<RulerState, "status" | "traveledLightSeconds">): boolean {
  return (
    ruler.status === "running" || (ruler.status === "paused" && ruler.traveledLightSeconds > 0)
  );
}

export interface TourVisibility {
  /** Skip and Next on the bottom edge. */
  readonly showTourControls: boolean;
  /** Beat 1's "What are NEOs?" block. */
  readonly showIntroBlock: boolean;
  /** The visible compressed-view label, whenever distances are drawn compressed. */
  readonly showCompressedLabel: boolean;
  /** The free-exploration HUD host (`SceneHud`). */
  readonly showSceneHud: boolean;
  /** The one dim line of controls on the bottom edge (free exploration). */
  readonly showDimLine: boolean;
  /** The distance control's True and Compressed, in the line. */
  readonly showDistanceControl: boolean;
  /** "Earth and NEO views are always in true proportion", in the line where the control is not. */
  readonly showTrueOnlyNote: boolean;
  /** The light run's button, in the line. */
  readonly showLightRun: boolean;
  /** "View from a NEO…", in the line. */
  readonly showNeoPicker: boolean;
  /** How NeoViewHud renders its card: hidden, tour mode (beat 4), or full (`ended`). */
  readonly neoViewCardMode: "hidden" | "tour" | "full";
  /**
   * Whether every NEO name pill shows (the tour's beat 2). False in free exploration, where
   * only `revealed`'s pill shows (`labelShows`).
   */
  readonly showNeoLabels: boolean;
  /** Whether ruler arrival-time lines under NEO pills may show in SceneLabels. */
  readonly showArrivalLabels: boolean;
  /** Whether the Moon's label shows in SceneLabels. */
  readonly showMoonLabel: boolean;
  /**
   * Whether Earth's label may show at all (`SceneLoader` hides it with CSS when false). In free
   * exploration it shows only when `revealed` is Earth (`labelShows`).
   */
  readonly showEarthLabel: boolean;
  /** Whether ruler ring labels show (`RulerLayer`). */
  readonly showRulerRingLabels: boolean;
  /** Labels show only for `revealed` (free exploration), not for a beat's subject. */
  readonly labelsOnlyWhenRevealed: boolean;
  /**
   * The object whose label shows now in free exploration: the keyboard-focused one, else the
   * hovered one (desktop) or the tapped one (phone); focus wins so it never sits on nothing.
   * Ticket 04 shows that NEO's light arrival time with its name.
   */
  readonly revealed: RevealTarget | null;
}

function revealedTarget(phone: boolean, reveal: RevealInput | undefined): RevealTarget | null {
  if (!reveal) return null;
  const pointer = phone ? reveal.tapped : reveal.hovered;
  // Keyboard focus wins: a focused object always shows (focus never sits on nothing).
  return reveal.focused ?? pointer ?? null;
}

export function tourVisibility(input: TourVisibilityInput): TourVisibility {
  if (input.phase === "ended") {
    const inNeoView = input.inNeoView === true;
    const canCompress = input.canCompress !== false && !inNeoView;
    const revealed = revealedTarget(input.phone === true, input.reveal);
    const revealedNeo = revealed !== null && revealed !== EARTH_TARGET;
    return {
      showTourControls: false,
      showIntroBlock: false,
      showCompressedLabel: input.drawnCompressed === true,
      showSceneHud: true,
      showDimLine: true,
      showDistanceControl: canCompress,
      showTrueOnlyNote: !canCompress,
      showLightRun: !inNeoView && input.reducedMotion !== true,
      showNeoPicker: !inNeoView,
      neoViewCardMode: "full",
      showNeoLabels: false,
      // While the light run the visitor started holds the line; at rest only with a revealed
      // NEO, whose arrival time shows with its name (guided-tour 04: RulerLayer asks only for it).
      showArrivalLabels: (input.lightRunActive === true || revealedNeo) && !inNeoView,
      showMoonLabel: true,
      showEarthLabel: true,
      showRulerRingLabels: true,
      labelsOnlyWhenRevealed: true,
      revealed,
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
    showSceneHud: false,
    showDimLine: false,
    showDistanceControl: false,
    showTrueOnlyNote: false,
    showLightRun: false,
    showNeoPicker: false,
    neoViewCardMode: input.beatId === "rock" ? "tour" : "hidden",
    showNeoLabels: input.labelException === "neo-names",
    showArrivalLabels: input.labelException === "arrival-times",
    showMoonLabel: input.labelException === "earth-and-moon",
    showEarthLabel:
      // Not during the pull-back: guided-tour 02's caption beside Earth names it there.
      input.labelException === "earth-and-moon" && input.beatId !== "pullback",
    showRulerRingLabels: input.beatId === "light",
    labelsOnlyWhenRevealed: false,
    revealed: null,
  };
}

/** Whether `target`'s name label (a NEO's pill, or Earth's) shows under `v`. */
export function labelShows(v: TourVisibility, target: RevealTarget): boolean {
  const allowed = target === EARTH_TARGET ? v.showEarthLabel : v.showNeoLabels;
  if (!v.labelsOnlyWhenRevealed) return allowed;
  return v.revealed === target;
}

/**
 * How far from a NEO marker's center a pointer or a tap still names it, in CSS pixels: half the
 * 24 px tap target every marker has (`NEO_MIN_PICK_PX` in the Scene's constants).
 */
export const REVEAL_HIT_RADIUS_PX = 12;

/**
 * How long a hovered object stays revealed after the pointer leaves it, in milliseconds: long
 * enough to cross from a marker to its pill (ticket 14's layout puts the pill beside it) and
 * press it; short enough that a pill does not trail the pointer around the Scene.
 */
export const HOVER_LINGER_MS = 400;

export interface HoverLinger {
  readonly target: RevealTarget | null;
  /** When the pointer was last on `target`. */
  readonly at: number;
}

/** The hovered object this frame, kept for `HOVER_LINGER_MS` after the pointer leaves it. */
export function lingerHover(
  previous: HoverLinger | null,
  hovered: RevealTarget | null,
  now: number,
): HoverLinger {
  if (hovered !== null) return { target: hovered, at: now };
  if (previous && previous.target !== null && now - previous.at <= HOVER_LINGER_MS) {
    return previous;
  }
  return { target: null, at: now };
}

export interface ScreenPoint {
  readonly x: number;
  readonly y: number;
}

/**
 * What a pointer or a tap at `point` is on: the nearest NEO marker within the hit radius, else
 * Earth when inside its drawn disc (`r`, CSS pixels), else nothing. A marker comes before Earth:
 * it is drawn in front of it.
 */
export function revealTargetAt(
  point: ScreenPoint,
  markers: readonly (ScreenPoint & { readonly id: string })[],
  earthDisc: (ScreenPoint & { readonly r: number }) | null,
  hitRadiusPx: number = REVEAL_HIT_RADIUS_PX,
): RevealTarget | null {
  let best: string | null = null;
  let bestDistance = hitRadiusPx;
  for (const marker of markers) {
    const d = Math.hypot(marker.x - point.x, marker.y - point.y);
    if (d <= bestDistance) {
      best = marker.id;
      bestDistance = d;
    }
  }
  if (best !== null) return best;
  // Earth drawn under a pixel (its ring) is still as easy to point at as a NEO.
  const earthRadius = earthDisc ? Math.max(earthDisc.r, hitRadiusPx) : 0;
  if (earthDisc && Math.hypot(earthDisc.x - point.x, earthDisc.y - point.y) <= earthRadius) {
    return EARTH_TARGET;
  }
  return null;
}

/** A finished tap, anywhere on the page. */
export interface FinishedTap {
  /** On the Scene's drawing itself (the canvas), not on a control or a card over it. */
  readonly onScene: boolean;
  /** Where, in the Scene's CSS pixels. */
  readonly at: ScreenPoint;
  /** The NEO whose own pill was tapped, if one was. */
  readonly pill?: string;
  /** The NEO whose panel (or the panel's backdrop, which closes it) the tap was in, if any. */
  readonly panelOf?: string;
}

/**
 * What a finished tap reveals on a phone: what it is on when it lands on the Scene; the NEO when
 * it lands on that NEO's own pill; `current` kept when the tap is in that NEO's own panel or its
 * backdrop (the tap on the marker opened the panel over the pill: closing it leaves the name
 * seen; decided by the chief of staff, fix round 2); otherwise nothing, so any tap that is not on
 * the revealed object (the title card, a stop, More, empty space) hides its pill.
 */
export function tapTarget(
  tap: FinishedTap,
  earthDisc: (ScreenPoint & { readonly r: number }) | null,
  current: RevealTarget | null = null,
): RevealTarget | null {
  if (tap.pill !== undefined) return tap.pill;
  if (tap.panelOf !== undefined && tap.panelOf === current) return current;
  if (!tap.onScene) return null;
  // Earth, or nothing: a NEO is named by the Scene's own pick (`tappedAfterPick`), never guessed here.
  return revealTargetAt(tap.at, [], earthDisc);
}

/** A press the Scene counted as a pick on a NEO (its hit area): which NEO, and whether by touch. */
export interface ScenePick {
  readonly id: string;
  readonly touch: boolean;
}

/**
 * The NEO a tap names is the Scene's own pick, the one that opened that NEO's panel: one source
 * of truth, not a second detector with its own thresholds (a tap that drifts past the label
 * layer's slop still opens a panel, and still names its NEO). A selection with no pick behind it
 * (a key, the picker, the list) leaves what is tapped alone; a mouse pick is the desktop's, where
 * hover shows the pill.
 */
export function tappedAfterPick(
  tapped: RevealTarget | null,
  pick: ScenePick | null,
): RevealTarget | null {
  return pick !== null && pick.touch ? pick.id : tapped;
}

/**
 * Every part of the HUD `master` showed in free exploration before guided-tour 03, named so a
 * test can hold each one to a place.
 */
export const MASTER_HUD_PARTS = [
  "distanceFromEarth",
  "lightLine",
  "stretchLine",
  "stopCaption",
  "closestToday",
  "slider",
  "stops",
  "legendLayoutLine",
  "legendTrailsLine",
  "legendMoonOrbit",
  "legendPotentiallyHazardous",
  "lightRun",
  "distanceControl",
  "neoPicker",
  "neoViewCard",
  "restartTour",
  "neosList",
] as const;

export type MasterHudPart = (typeof MASTER_HUD_PARTS)[number];

/**
 * Where a part is now, one tap at most from the Scene at rest:
 * - `line`: on the dim line itself.
 * - `line-fold`: behind one button on the line (Distance from Earth, Key, Light speed, or on a
 *   compact line More), shown above the line.
 * - `card`: the NEO view's card, at a NEO view (ticket 18's, unchanged).
 * - `panel`: a NEO's panel, summoned by a click, tap or Enter on its marker.
 * - `list`: Today's NEOs list, from its button in the title card's row.
 */
export type HudPlace = "line" | "line-fold" | "card" | "panel" | "list";

/** `compact`: the line is compact (it does not fit in full; `DimLine` measures it). */
export function freeExplorationPlaces(compact: boolean): Record<MasterHudPart, HudPlace> {
  const lineOrFold: HudPlace = compact ? "line-fold" : "line";
  return {
    // Under "Distance from Earth": the readout, whole.
    distanceFromEarth: "line-fold",
    lightLine: "line-fold",
    stretchLine: "line-fold",
    stopCaption: "line-fold",
    closestToday: "line-fold",
    slider: "line-fold",
    // The stops stay on the line at both sizes.
    stops: "line",
    // Under "Key": the legend, whole.
    legendLayoutLine: "line-fold",
    legendTrailsLine: "line-fold",
    legendMoonOrbit: "line-fold",
    legendPotentiallyHazardous: "line-fold",
    // Under "Light speed": the ruler's Run, rates and clock.
    lightRun: "line-fold",
    distanceControl: lineOrFold,
    neoPicker: lineOrFold,
    neoViewCard: "card",
    restartTour: lineOrFold,
    neosList: "list",
  };
}
