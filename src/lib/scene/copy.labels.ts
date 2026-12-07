// Words for the names in the Scene (ticket 14): each NEO's label, Earth's and
// the Moon's. Pure strings and string functions: every number is passed in.
// American spelling. Calm tone: never "danger", "threat" or "hazardous" alone.

export const EARTH_LABEL = "Earth";

export const CLOSEST_TAG = "Closest";

export const HAZARDOUS_NOTE = "Potentially hazardous (NASA's classification)";

const LUNAR_DISTANCE = "lunar distance";
const LUNAR_DISTANCES = "lunar distances";
const LUNAR_DISTANCE_SHORT = "LD";

// Fewer decimals as the number grows: 0.34, 1.8, 12.5, 123.
function formatLunarDistances(lunarDistances: number): string {
  if (!Number.isFinite(lunarDistances) || lunarDistances < 0) return "0";
  const digits = lunarDistances < 1 ? 2 : lunarDistances < 100 ? 1 : 0;
  return lunarDistances.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  });
}

// "1.8 lunar distances", "1 lunar distance"; "1.8 LD" when short (a phone).
export function neoLabelDistance(lunarDistances: number, short: boolean): string {
  const number = formatLunarDistances(lunarDistances);
  if (short) return `${number} ${LUNAR_DISTANCE_SHORT}`;
  return `${number} ${number === "1" ? LUNAR_DISTANCE : LUNAR_DISTANCES}`;
}

// "Moon · 1 lunar distance"; "Moon · 1 LD" when short.
export function moonLabel(short: boolean): string {
  return `Moon · ${neoLabelDistance(1, short)}`;
}

// Text on a label that stands for the labels hidden near it: "+3 nearby".
export function nearbyLine(count: number): string {
  return `+${count} nearby`;
}

export interface NeoLabelNameInput {
  readonly name: string;
  readonly lunarDistances: number;
  readonly closest: boolean;
  readonly hazardous: boolean;
  /** How many NEOs near this one have no label of their own. */
  readonly nearby: number;
}

// The label button's accessible name, every word spelled out:
// "(2024 AB), 1.8 lunar distances, Closest, Potentially hazardous (NASA's
// classification). 2 more NEOs nearby are in the list. Opens its panel".
export function neoLabelAccessibleName(input: NeoLabelNameInput): string {
  const parts = [input.name, neoLabelDistance(input.lunarDistances, false)];
  if (input.closest) parts.push(CLOSEST_TAG);
  if (input.hazardous) parts.push(HAZARDOUS_NOTE);
  let text = parts.join(", ");
  if (input.nearby > 0) {
    text += `. ${input.nearby} more ${input.nearby === 1 ? "NEO" : "NEOs"} nearby ${input.nearby === 1 ? "is" : "are"} in the list`;
  }
  return `${text}. Opens its panel`;
}
