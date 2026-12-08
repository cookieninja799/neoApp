// Words for the tour's beat 2, the pull-back (guided-tour 02). The captions
// themselves are the opening module's (`captionAt` in `opening.ts`, and
// `closestTodayLine` for the closest NEO); the distance line's heading is the
// readout's (`READOUT_HEADING`). This file only joins them: every number is
// passed in. American spelling; calm; checked against the tour's banned words.
import { kilometersAmount, lunarDistancesAmount } from "@/lib/scene/copy.opening";

// The distance line's number: "19,134 km · 0.05 lunar distances".
export function distanceAmountLine(kilometers: number, lunarDistances: number): string {
  return `${kilometersAmount(kilometers)} · ${lunarDistancesAmount(lunarDistances)}`;
}

// A caption as the live region reads it, its tag and note in brackets:
// "The Moon's orbit: 384,400 km, 1 lunar distance (NASA, worked from NASA's Miss distance)".
export function captionSpokenText(
  text: string,
  tag: string | null,
  note: string | null,
): string {
  const extras = [tag, note].filter((part): part is string => Boolean(part));
  return extras.length > 0 ? `${text} (${extras.join(", ")})` : text;
}
