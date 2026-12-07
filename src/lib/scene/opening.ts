/**
 * The opening pull-back's rules and captions. Pure: no DOM, no `three`.
 *
 * - Once per session: a first visit opens on the Earth stop and pulls back to
 *   Today; a reload in the same session, or reduced motion, opens on the Today
 *   stop, still (spec Slice 4, Slice 3).
 * - The session flag lives in `sessionStorage`; it is passed in so a test can
 *   hand it a fake, and every read and write is guarded for private modes.
 * - A caption is one calm line for the stop the camera is at, with the tag and
 *   note the spec asks for; between stops it is a label for the empty stretch.
 */
import {
  WORKED_FROM_NOTE,
  earthCaption,
  moonOrbitCaption,
  todayCaption,
} from "@/lib/scene/copy";
import { nearestCaption, stretchBetweenLabel } from "@/lib/scene/copy.opening";
import { currentStopLabel } from "@/lib/scene/readout";
import type { ClosestNeo } from "@/lib/scene/sceneState";
import { EARTH_RADIUS_KM, LUNAR_DISTANCE_KM } from "@/lib/scene/space";
import {
  getFirstVisitLandingStop,
  getTodayStop,
  type CameraTrack,
  type OnTrackStop,
} from "@/lib/scene/track";

export const PULLBACK_SEEN_KEY = "neoapp.scene.pullback-seen";

/** How near (in track position) a stop the camera must be for its caption. */
export const CAPTION_WINDOW = 0.06;

export interface OpeningInput {
  readonly reducedMotion: boolean;
  readonly seenThisSession: boolean;
}

export interface OpeningPlan {
  readonly startStop: OnTrackStop;
  readonly playPullback: boolean;
}

export function planOpening(
  track: CameraTrack,
  input: OpeningInput,
): OpeningPlan {
  const skipPullback = input.reducedMotion || input.seenThisSession;
  const startStop = skipPullback
    ? getTodayStop(track)
    : getFirstVisitLandingStop(track, false);
  return { startStop, playPullback: !skipPullback };
}

export interface FlagStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function hasSeenPullback(storage: FlagStorage | null): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(PULLBACK_SEEN_KEY) !== null;
  } catch {
    return false;
  }
}

export function markPullbackSeen(storage: FlagStorage | null): void {
  if (!storage) return;
  try {
    storage.setItem(PULLBACK_SEEN_KEY, "1");
  } catch {
    // Private mode or a full store: the pull-back may play again; nothing breaks.
  }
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
      ? stretchBetweenLabel(before.name, after.name)
      : currentStopLabel(track, u);
  return { text, tag: null, note: null };
}
