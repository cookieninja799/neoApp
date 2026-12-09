/**
 * The opening's rules and captions. Pure: no DOM, no `three`.
 *
 * - Every page load (guided-tour 01): the page opens on the Earth stop and
 *   waits for the tour's first step, both with and without reduced motion.
 *   Nothing is remembered between loads.
 * - A caption is one calm line for the stop the camera is at, with the tag and
 *   note the spec asks for; between stops it is a label for the empty stretch.
 */
import {
  WORKED_FROM_NOTE,
  earthCaption,
  moonOrbitCaption,
  todayCaption,
} from "@/lib/scene/copy";
import {
  nearestCaption,
  stopInSentence,
  stretchBetweenLabel,
} from "@/lib/scene/copy.opening";
import { currentStopLabel } from "@/lib/scene/readout";
import type { ClosestNeo } from "@/lib/scene/sceneState";
import { EARTH_RADIUS_KM, LUNAR_DISTANCE_KM } from "@/lib/scene/space";
import {
  getFirstVisitLandingStop,
  getTodayStop,
  type CameraTrack,
  type OnTrackStop,
} from "@/lib/scene/track";

/** How near (in track position) a stop the camera must be for its caption. */
export const CAPTION_WINDOW = 0.06;

/**
 * What `TrackLayer` passes to the track controller's `open` (a file guided-tour 01 does not
 * own). The opening no longer depends on it: it is the same with and without reduced motion.
 */
export interface OpeningInput {
  readonly reducedMotion: boolean;
}

export interface OpeningPlan {
  readonly startStop: OnTrackStop;
}

/** Every load opens on the Earth stop, still; the tour's first step starts the pull-back. */
export function planOpening(track: CameraTrack): OpeningPlan {
  return { startStop: getFirstVisitLandingStop(track, false) };
}

/**
 * A key-value store the size of `sessionStorage`. The opening no longer uses it
 * (ticket 13); the distance mode's own choice does (ticket 10), so it stays here.
 */
export interface FlagStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** `window.sessionStorage`, or null when the browser refuses even to hand it over. */
export function browserSessionStorage(): FlagStorage | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

export interface Caption {
  readonly text: string;
  /** "NASA" when the number is NASA's; null on an empty stretch. */
  readonly tag: "NASA" | null;
  /** "worked from NASA's Miss distance" when a number is derived. */
  readonly note: string | null;
}

export function captionAt(
  track: CameraTrack,
  u: number,
  closest: ClosestNeo | null,
): Caption {
  let nearStop: OnTrackStop | null = null;
  for (const stop of track.trackStops) {
    const gap = Math.abs(stop.trackPosition - u);
    if (
      gap <= CAPTION_WINDOW &&
      (nearStop === null ||
        gap < Math.abs(nearStop.trackPosition - u))
    ) {
      nearStop = stop;
    }
  }

  if (nearStop) {
    switch (nearStop.kind) {
      case "earth":
        return {
          text: earthCaption(2 * EARTH_RADIUS_KM),
          tag: "NASA",
          note: null,
        };
      case "moon":
        return {
          text: moonOrbitCaption(LUNAR_DISTANCE_KM, 1),
          tag: "NASA",
          note: WORKED_FROM_NOTE,
        };
      case "nearest":
        if (closest) {
          return {
            text: nearestCaption(closest.name, closest.lunarDistances),
            tag: "NASA",
            note: null,
          };
        }
        break;
      case "today":
        if (closest) {
          return {
            text: todayCaption(closest.name, closest.lunarDistances),
            tag: "NASA",
            note: null,
          };
        }
        break;
    }
  }

  const stops = track.trackStops;
  const before = [...stops].reverse().find((stop) => stop.trackPosition < u);
  const after = stops.find((stop) => stop.trackPosition > u);
  const text =
    before && after
      ? stretchBetweenLabel(stopInSentence(before.kind), stopInSentence(after.kind))
      : currentStopLabel(track, u);
  return { text, tag: null, note: null };
}
