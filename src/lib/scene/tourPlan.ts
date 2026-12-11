/**
 * The guided tour's plan: the five beats, their order, camera targets,
 * durations, layout rules, and label exceptions. Pure: no DOM, no `three`,
 * reads nothing stored.
 */
import type { Neo } from "@/lib/neo/types";
import { NEO_VIEW_MOVE_SEC } from "@/lib/scene/neoView";
import {
  EARTH_RADII_PER_LUNAR_DISTANCE,
  TRUE_LAYOUT,
  compareNeosByMissDistanceThenId,
  mapNeosToSpace,
} from "@/lib/scene/space";
import {
  DEFAULT_CAMERA_FOV_DEG,
  createCameraTrack,
  getTodayStop,
} from "@/lib/scene/track";
import { toTrackInput } from "@/lib/scene/trackAdapter";

/** Beat 2's pull-back duration in seconds (reversal 3: 12 seconds). */
export const PULLBACK_DURATION_SEC = 12;

/** Beat 3's default timed duration in seconds (ticket 04 drives the pulse). */
export const LIGHT_BEAT_DURATION_SEC = 12;

/** Beat 3's duration on a zero-NEO day (light to the Moon's orbit only). */
export const LIGHT_MOON_ONLY_DURATION_SEC = 2;

/** Beat 4's camera arrival duration in seconds. */
export const ROCK_BEAT_DURATION_SEC = NEO_VIEW_MOVE_SEC;

/** Beat 5's return-to-Today duration in seconds. */
export const HANDOVER_DURATION_SEC = NEO_VIEW_MOVE_SEC;

/** Beat 3 uses the compressed view (labeled) whenever the Moon's orbit is under this radius in px. */
export const MOON_ORBIT_MIN_RADIUS_PX = 40;

/** On a close-pass day, beat 3 compresses only under this share of `MOON_ORBIT_MIN_RADIUS_PX`. */
export const CLOSE_PASS_MIN_SHARE = 0.5;

export type TourBeatId = "intro" | "pullback" | "light" | "rock" | "handover";
export type TourLayout = "true" | "compressed";
export type TourLabelException =
  | "none"
  | "neo-names"
  | "arrival-times"
  | "earth-and-moon";

export type TourCameraTarget =
  | { readonly kind: "stop"; readonly stopKind: "earth" | "moon" | "today" }
  | { readonly kind: "neo"; readonly neoId: string };

export interface TourBeat {
  readonly id: TourBeatId;
  readonly index: number;
  readonly cameraTarget: TourCameraTarget;
  /** True when the camera holds still during this beat. */
  readonly cameraStill: boolean;
  /** Timed part in seconds (0 for beat 1 and under reduced motion). */
  readonly durationSec: number;
  readonly layout: TourLayout;
  readonly layoutLabeled: boolean;
  readonly textKey: string;
  readonly captionKeys: readonly string[];
  readonly labelException: TourLabelException;
}

export interface TourPlanInput {
  readonly neos: readonly Neo[];
  readonly phone: boolean;
  readonly reducedMotion: boolean;
  readonly viewport: { readonly width: number; readonly height: number };
  readonly fovDeg?: number;
}

export interface TourPlan {
  readonly beats: readonly TourBeat[];
  readonly closestNeo: Neo | null;
  readonly hasNeos: boolean;
  readonly reducedMotion: boolean;
  readonly phone: boolean;
}

/**
 * Projected CSS pixel radius of the Moon's orbit (1 lunar distance) seen from
 * `cameraDistance` Earth radii in true proportion. Matches `RulerLayer`'s rule.
 */
export function moonOrbitRadiusPx(
  cameraDistance: number,
  viewportHeightPx: number,
  fovDeg: number = DEFAULT_CAMERA_FOV_DEG,
): number {
  if (
    !Number.isFinite(cameraDistance) ||
    !(cameraDistance > 0) ||
    !Number.isFinite(viewportHeightPx) ||
    !(viewportHeightPx > 0)
  ) {
    return 0;
  }
  const fovRad = (fovDeg * Math.PI) / 180;
  return (
    (EARTH_RADII_PER_LUNAR_DISTANCE * (viewportHeightPx / 2)) /
    (cameraDistance * Math.tan(fovRad / 2))
  );
}

/** Build the ordered beat plan for today's NEOs, tier, reduced motion, and viewport. */
export function planTour(input: TourPlanInput): TourPlan {
  const sorted = [...input.neos].sort(compareNeosByMissDistanceThenId);
  const closestNeo = sorted[0] ?? null;
  const hasNeos = sorted.length > 0;
  const { phone, reducedMotion, viewport } = input;
  const fovDeg = input.fovDeg ?? DEFAULT_CAMERA_FOV_DEG;
  const aspect =
    viewport.height > 0 && viewport.width > 0
      ? viewport.width / viewport.height
      : 16 / 9;

  // Measure the Moon's orbit in true proportion at beat 3's framing.
  const space = mapNeosToSpace(sorted, TRUE_LAYOUT);
  const track = createCameraTrack({ ...toTrackInput(space, aspect), fovDeg });
  const beat3Stop = hasNeos
    ? getTodayStop(track)
    : track.trackStops.find((s) => s.kind === "moon") ?? getTodayStop(track);
  const moonPx = moonOrbitRadiusPx(beat3Stop.distance, viewport.height, fovDeg);
  // A close-pass day (its closest NEO inside the Moon's orbit) stays in true proportion while
  // its Moon's orbit is about 40 px (spec: "true proportion otherwise, as on a close-pass day";
  // the close-pass fixture reads 39.2 px at 1280 by 800). Under half that, it compresses too.
  const closePass = closestNeo !== null && closestNeo.missDistanceLunar < 1;
  const minPx = closePass ? MOON_ORBIT_MIN_RADIUS_PX * CLOSE_PASS_MIN_SHARE : MOON_ORBIT_MIN_RADIUS_PX;
  const lightCompressed = phone || moonPx < minPx;
  const lightLayout: TourLayout = lightCompressed ? "compressed" : "true";

  const overviewStopKind = hasNeos ? "today" : "moon";
  const overviewLayout: TourLayout = phone ? "compressed" : "true";

  const rawBeats: Omit<TourBeat, "index">[] = [
    {
      id: "intro",
      cameraTarget: { kind: "stop", stopKind: "earth" },
      cameraStill: true,
      durationSec: 0,
      layout: "true",
      layoutLabeled: false,
      textKey: "tour.beat1",
      captionKeys: [],
      labelException: "none",
    },
    {
      id: "pullback",
      cameraTarget: { kind: "stop", stopKind: overviewStopKind },
      cameraStill: false,
      durationSec: reducedMotion ? 0 : PULLBACK_DURATION_SEC,
      layout: overviewLayout,
      layoutLabeled: phone,
      textKey: "tour.beat2",
      captionKeys: hasNeos ? ["earth", "moon", "today"] : ["earth", "moon"],
      labelException: hasNeos ? "neo-names" : "none",
    },
    {
      id: "light",
      cameraTarget: { kind: "stop", stopKind: overviewStopKind },
      cameraStill: true,
      durationSec: reducedMotion
        ? 0
        : hasNeos
          ? LIGHT_BEAT_DURATION_SEC
          : LIGHT_MOON_ONLY_DURATION_SEC,
      layout: lightLayout,
      layoutLabeled: lightCompressed,
      textKey: "tour.beat3",
      captionKeys: hasNeos ? ["light.clock", "light.closest"] : ["light.clock"],
      labelException: hasNeos ? "arrival-times" : "none",
    },
  ];

  if (closestNeo) {
    rawBeats.push({
      id: "rock",
      cameraTarget: { kind: "neo", neoId: closestNeo.id },
      cameraStill: true,
      durationSec: reducedMotion ? 0 : ROCK_BEAT_DURATION_SEC,
      layout: "true",
      layoutLabeled: false,
      textKey: "tour.beat4",
      captionKeys: ["rock.caption"],
      labelException: "earth-and-moon",
    });
  }

  rawBeats.push({
    id: "handover",
    cameraTarget: { kind: "stop", stopKind: overviewStopKind },
    cameraStill: false,
    durationSec: reducedMotion ? 0 : HANDOVER_DURATION_SEC,
    layout: overviewLayout,
    layoutLabeled: phone,
    textKey: "tour.beat5",
    captionKeys: [],
    labelException: "none",
  });

  const beats: TourBeat[] = rawBeats.map((beat, index) => ({ ...beat, index }));

  return {
    beats,
    closestNeo,
    hasNeos,
    reducedMotion,
    phone,
  };
}
