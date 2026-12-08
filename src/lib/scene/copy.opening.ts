// Words for the camera track's HUD: the readout, the slider, Skip and the
// captions that ticket 05 adds to the ones in `copy.ts`. Pure strings and
// string functions: every number is passed in, none is worked out here, and
// this file imports no other module. American spelling. Calm tone: never
// "danger", "threat" or "hazardous" alone.

export const SKIP_LABEL = "Skip";
export const SKIP_DESCRIPTION = "Skip the opening and go to Today's NEOs";

// The readout's visible heading (and the region's name): whose distance the
// big number is.
export const READOUT_HEADING = "Distance from Earth to your view";
export const SLIDER_LABEL = "Camera track";
export const STOPS_GROUP_LABEL = "Stops along the track";

// The two fold buttons on a phone (ticket 16): the readout's second-level
// lines, and the legend's lines after its first.
export const MORE_LABEL = "More";
export const KEY_LABEL = "Key";

// A stop's kind, as the track module names it (`OnTrackStopKind`); written out
// here so this file stays import-free.
export type StopKind = "earth" | "moon" | "nearest" | "today";

// What a visitor reads for each stop (buttons, the readout, the slider's
// value text, captions). The track module's own names ("Nearest", "Today")
// are internal.
const STOP_DISPLAY_NAMES: Record<StopKind, string> = {
  earth: "Earth",
  moon: "Moon's orbit",
  nearest: "Closest NEO",
  today: "All of today's NEOs",
};

// The same names inside a sentence: "Between Earth and the Moon's orbit".
const STOP_IN_SENTENCE: Record<StopKind, string> = {
  earth: "Earth",
  moon: "the Moon's orbit",
  nearest: "the closest NEO",
  today: "all of today's NEOs",
};

export function stopDisplayName(kind: StopKind): string {
  return STOP_DISPLAY_NAMES[kind];
}

export function stopInSentence(kind: StopKind): string {
  return STOP_IN_SENTENCE[kind];
}

// Said under the readout while the visitor has not yet moved the camera.
export const KEYS_HINT =
  "Scroll or pinch to travel. Space plays or pauses, [ and ] step between stops, Esc goes back.";

const NUMBER_LOCALE = "en-US";

function formatNumber(value: number, maximumFractionDigits: number): string {
  return value.toLocaleString(NUMBER_LOCALE, {
    minimumFractionDigits: 0,
    maximumFractionDigits,
  });
}

function usable(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

// "384,400" below a million, then "29.6 million" below 100 million, then "384 million".
function kilometerAmount(kilometers: number): string {
  const km = usable(kilometers);
  if (km < 1_000_000) {
    return formatNumber(Math.round(km), 0);
  }
  const millions = km / 1_000_000;
  return `${formatNumber(millions, millions < 100 ? 1 : 0)} million`;
}

// Fewer decimals as the number grows: 0.05, 1.28, 12.5, 100.
function lunarAmount(lunarDistances: number): string {
  const value = usable(lunarDistances);
  if (value < 10) return formatNumber(value, 2);
  if (value < 100) return formatNumber(value, 1);
  return formatNumber(value, 0);
}

function lunarPhrase(lunarDistances: number): string {
  const amount = lunarAmount(lunarDistances);
  return `${amount} ${amount === "1" ? "lunar distance" : "lunar distances"}`;
}

// "384,400 km from Earth, 1 lunar distance"
export function distanceFromEarthLine(
  kilometers: number,
  lunarDistances: number,
): string {
  return `${kilometerAmount(kilometers)} km from Earth, ${lunarPhrase(lunarDistances)}`;
}

// The slider's spoken value: "Moon, 384,400 kilometers, 1 lunar distance"
export function sliderValueText(
  stopLabel: string,
  kilometers: number,
  lunarDistances: number,
): string {
  return `${stopLabel}, ${kilometerAmount(kilometers)} kilometers, ${lunarPhrase(lunarDistances)}`;
}

// The big number's two parts: "17,520 km" and "0.05 lunar distances".
export function kilometersAmount(kilometers: number): string {
  return `${kilometerAmount(kilometers)} km`;
}

export function lunarDistancesAmount(lunarDistances: number): string {
  return lunarPhrase(lunarDistances);
}

// What light crosses at the camera's distance; `duration` is already worded
// ("0.06 s", "2 min 8 s"). A NEO's own line ("to reach it") is in `copy.ts`.
export function lightFromEarthLine(duration: string): string {
  return `Light from Earth takes ${duration} to reach your view`;
}

// The readout's button that opens the closest NEO's panel.
export function closestTodayLine(name: string, lunarDistances: number): string {
  return `Closest today: ${name}, ${lunarPhrase(lunarDistances)}`;
}

// The readout's stretch line at a NEO view: the camera is beside that NEO, off the track.
export function neoViewStretchLabel(name: string): string {
  return `Beside ${name}`;
}

// The Closest NEO stop's caption (the pull-back's own three are in `copy.ts`).
export function nearestCaption(name: string, lunarDistances: number): string {
  return `Closest NEO: ${name} at ${lunarPhrase(lunarDistances)}`;
}

// A stretch of the track between two stops where nothing is to be seen.
export function stretchBetweenLabel(from: string, to: string): string {
  return `Empty space between ${from} and ${to}`;
}

export function closerThanLabel(stop: string): string {
  return `Close to ${stop}`;
}

export function beyondLabel(stop: string): string {
  return `Farther out than ${stop}`;
}

export function betweenLabel(from: string, to: string): string {
  return `Between ${from} and ${to}`;
}
