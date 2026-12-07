// Words for the view from a NEO (ticket 07): the button, the pill, the edge
// marker for Earth and the lines about what is drawn. Pure strings and string
// functions: every number is passed in, none is worked out here. The one
// import is `copy.ts`, for the note it already owns. American spelling. Calm
// tone: never "danger", "threat" or "hazardous" alone.
import { DRAWN_NOTE } from "@/lib/scene/copy";

export const VIEW_FROM_HERE_LABEL = "View from here";
export const VIEW_FROM_HERE_DESCRIPTION =
  "Move the camera beside this NEO and look around from there";

export const BACK_TO_EARTH_LABEL = "Back to Earth";
export const BACK_TO_EARTH_DESCRIPTION = "Leave this view and go back to Earth";

export const PREVIOUS_NEO_LABEL = "Previous NEO";
export const NEXT_NEO_LABEL = "Next NEO";

export const NEO_PICKER_LABEL = "View from a NEO";
export const NEO_PICKER_PLACEHOLDER = "View from a NEO…";

export const VIEW_REGION_LABEL = "The view from a NEO";
export const VIEW_CAPTION_LABEL = "What you are looking at";

export const MISS_DISTANCE_LABEL = "Miss distance";
export const SPEED_LABEL = "Speed";
export const VIEW_SHAPE_SPIN_LABEL = "View, shape and spin";
export const WHAT_IS_DRAWN_LABEL = "What is drawn here";

export const EARTH_MARKER_LABEL = "Earth";

// Said under the pill; the keys are the same ones the track uses.
export const NEO_VIEW_KEYS_HINT =
  "[ and ] step between NEOs. Esc or a drag leaves this view.";

const NUMBER_LOCALE = "en-US";

function formatNumber(value: number, maximumFractionDigits: number): string {
  return value.toLocaleString(NUMBER_LOCALE, {
    minimumFractionDigits: 0,
    maximumFractionDigits,
  });
}

// "38 million km" or "384,400 km".
export function missDistanceValue(kilometers: number): string {
  const km = Number.isFinite(kilometers) && kilometers > 0 ? kilometers : 0;
  if (km < 1_000_000) {
    return `${formatNumber(Math.round(km), 0)} km`;
  }
  const millions = km / 1_000_000;
  return `${formatNumber(millions, millions < 10 ? 1 : 0)} million km`;
}

export function speedValue(kmPerSec: number): string {
  const speed = Number.isFinite(kmPerSec) && kmPerSec > 0 ? kmPerSec : 0;
  return `${formatNumber(speed, speed < 10 ? 2 : 1)} km/s`;
}

// Eight screen directions, from the angle counterclockwise from "right".
const DIRECTION_WORDS = [
  "right",
  "upper right",
  "up",
  "upper left",
  "left",
  "lower left",
  "down",
  "lower right",
] as const;

export function screenDirectionWords(screenAngleRad: number): string {
  if (!Number.isFinite(screenAngleRad)) return DIRECTION_WORDS[0];
  const turns = screenAngleRad / (Math.PI * 2);
  const sector = Math.round((turns - Math.floor(turns)) * 8) % 8;
  return DIRECTION_WORDS[sector];
}

function wholeDegrees(degrees: number): string {
  return formatNumber(Math.round(Number.isFinite(degrees) ? degrees : 0), 0);
}

// The caption's second sentence, when Earth is not on the screen.
export function earthOffScreenSentence(
  degreesOffAxis: number,
  screenAngleRad: number,
): string {
  return `Earth is off the screen, ${wholeDegrees(degreesOffAxis)} degrees toward the ${screenDirectionWords(screenAngleRad)} from where you are looking`;
}

// The same, when Earth is on the screen.
export function earthOnScreenSentence(degreesOffAxis: number): string {
  return `Earth is ${wholeDegrees(degreesOffAxis)} degrees from the center of the view`;
}

// The aria label of the edge marker.
export function earthMarkerDescription(
  degreesOffAxis: number,
  screenAngleRad: number,
): string {
  return `Earth, ${wholeDegrees(degreesOffAxis)} degrees toward the ${screenDirectionWords(screenAngleRad)}`;
}

// Past this, the rock is drawn larger than it truly is and `DRAWN_NOTE` is true as it stands.
const LARGER_THAN_LIFE_ABOVE = 1.05;

// "Rock drawn at 55% of true size" / "Rock drawn at 3.2 times true size". Tagged `drawn`.
export function viewingScaleLine(scale: number): string {
  const safe = Number.isFinite(scale) && scale > 0 ? scale : 1;
  if (safe > LARGER_THAN_LIFE_ABOVE) {
    return `Rock drawn at ${formatNumber(safe, 1)} times its true size`;
  }
  return `Rock drawn at ${formatNumber(Math.round(safe * 100), 0)}% of its true size`;
}

// Says what is drawn and what is true. When the rock is drawn larger, it is `DRAWN_NOTE`.
export function viewingScaleNote(scale: number): string {
  const safe = Number.isFinite(scale) && scale > 0 ? scale : 1;
  if (safe > LARGER_THAN_LIFE_ABOVE) {
    return DRAWN_NOTE;
  }
  return "The rock is drawn at a size chosen to fill a third of the frame; Earth and the Moon are at their true apparent size";
}
