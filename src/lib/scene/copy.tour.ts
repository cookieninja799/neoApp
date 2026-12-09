/**
 * Words for the guided tour (ticket 01). Pure strings and string functions:
 * American spelling, calm tone, no alarm words or impact claims.
 *
 * Exports `TOUR_BANNED_PATTERNS` and `hasTourBannedWord` so tickets 02 to 05
 * test their own copy files against the same spec list.
 */
import { formatNeoLines } from "@/lib/neo/format";
import type { Neo } from "@/lib/neo/types";
import { CLOSEST_TAG, neoLabelDistance } from "@/lib/scene/copy.labels";
import { LUNAR_DISTANCE_KM } from "@/lib/scene/space";
import { TERMS } from "@/lib/terms";

export { CLOSEST_TAG };

/**
 * Words and impact-claim phrases banned across every tour string in this plan:
 * "danger", "threat", "most dangerous", "hazardous" alone, and any impact
 * claim ("will hit", "won't hit", "will not hit", "safe", "no risk", "impact").
 */
export const TOUR_BANNED_PATTERNS: readonly RegExp[] = [
  /\bdanger\b/i,
  /\bdangerous\b/i,
  /\bmost dangerous\b/i,
  /\bthreats?\b/i,
  /\bhazardous\b/i,
  /\bwill hit\b/i,
  /\bwon't hit\b/i,
  /\bwill not hit\b/i,
  /\bsafe\b/i,
  /\bno risk\b/i,
  /\bimpact\b/i,
];

const APPROVED_GLOSSARY_PHRASES: readonly RegExp[] = [
  /it is not a danger on the day shown\.?/gi,
  /potentially hazardous/gi,
];

function stripApprovedPhrases(text: string): string {
  let cleaned = text;
  for (const phrase of APPROVED_GLOSSARY_PHRASES) {
    cleaned = cleaned.replace(phrase, "");
  }
  return cleaned;
}

/** True when `text` contains any banned alarm word or impact claim. */
export function hasTourBannedWord(text: string): boolean {
  const cleaned = stripApprovedPhrases(text);
  return TOUR_BANNED_PATTERNS.some((pattern) => pattern.test(cleaned));
}

export const BEAT1_HEADING = "What are NEOs?";

export const BEAT1_DESCRIPTION =
  "A NEO, or near-Earth object, is an asteroid or comet whose orbit brings it close to Earth's orbit. NASA lists the ones that pass close on a given day.";

export const BEAT1_LIST_LABEL = "Today's NEOs";

export const POTENTIALLY_HAZARDOUS_NOTE =
  "Potentially hazardous is NASA's classification of a NEO whose orbit comes close to Earth's and which is above a size threshold. It describes the orbit over the long term. It is not a danger on the day shown.";

export const BEAT1_SCROLL_MORE_CUE = "Scroll for more";

/** Short one-line gloss of "lunar distance" on first use in beat 1, using `LUNAR_DISTANCE_KM`. */
export const LUNAR_DISTANCE_GLOSS = `A lunar distance is the distance from Earth to the Moon, about ${LUNAR_DISTANCE_KM.toLocaleString("en-US")} km.`;

/** Shown with the name pills on a phone, where they write lunar distances as "LD". */
export const SHORT_DISTANCE_GLOSS = "LD means lunar distances: 1 LD is from Earth to the Moon.";

export const MORE_ABOUT_NEOS_LABEL = "More about NEOs";
export const MORE_ABOUT_NEOS_URL = TERMS.neo.url;

export const SKIP_LABEL = "Skip";
export const NEXT_LABEL = "Next";
export const NEXT_CUE_DESKTOP = "Scroll or press Next";
export const NEXT_CUE_PHONE = "Swipe up or tap Next";
export const RESTART_TOUR_LABEL = "Start the tour again";

export const TOUR_REGION_LABEL = "Guided tour";
export const TOUR_CONTROLS_LABEL = "Tour controls";

export interface Beat1NeoLine {
  readonly id: string;
  readonly name: string;
  readonly distanceText: string;
  readonly sizeText: string;
  readonly sizeTag: "NASA";
  readonly closestTag: string | null;
  readonly isPotentiallyHazardous: boolean;
  readonly summary: string;
}

/**
 * Format one NEO row for beat 1's list: name, Miss distance in lunar distances,
 * NASA's estimated diameter as the NEO panel words it, and "Closest" on the nearest.
 */
export function formatBeat1NeoLine(
  neo: Neo,
  options: { readonly closest: boolean },
): Beat1NeoLine {
  const formatted = formatNeoLines(neo);
  const distanceText = neoLabelDistance(neo.missDistanceLunar, false);
  const sizeText = formatted.estimatedDiameter.value;
  const closestTag = options.closest ? CLOSEST_TAG : null;
  const parts = [neo.name, distanceText, sizeText];
  if (closestTag) parts.push(closestTag);
  return {
    id: neo.id,
    name: neo.name,
    distanceText,
    sizeText,
    sizeTag: formatted.estimatedDiameter.tag,
    closestTag,
    isPotentiallyHazardous: neo.isPotentiallyHazardous,
    summary: parts.join(" · "),
  };
}

export function formatMoreNeosLine(remainingCount: number): string {
  const count = Math.max(0, Math.round(remainingCount));
  return `and ${count.toLocaleString("en-US")} more`;
}
