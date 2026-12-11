/**
 * Words beside a rock (guided tour 05, beat 4 and every NEO view): the Earth and Moon labels, the
 * two discs, and the lines that put the closest pass in true numbers. American spelling, calm, and
 * never a claim about whether anything will or will not hit Earth (Vision tension 2): only a true
 * number, NASA's classification in the glossary's words, or a link out. Tested against the tour's
 * banned-words list (`hasTourBannedWord`).
 */
import { POTENTIALLY_HAZARDOUS_NOTE } from "@/lib/scene/copy.tour";

export const EARTH_LABEL = "Earth";
export const MOON_LABEL = "Moon";

export const DISC_MOON_LABEL = "The full Moon from Earth";
export const DISC_EARTH_LABEL = "Earth from here";

/** The gold badge on a Potentially hazardous rock, NASA's classification by name. */
export const PHA_BADGE_LABEL = "Potentially hazardous";

export const NASA_WATCH_LABEL = "How NASA watches NEOs";
/** The cue at the caption's foot while more of it is below (the user, 2026-12-11: "a scroll cue is fine"). */
export const CAPTION_MORE_LABEL = "More below";
export const NASA_WATCH_URL = "https://science.nasa.gov/planetary-defense/";

const NUMBER_LOCALE = "en-US";

function formatNumber(value: number, maximumFractionDigits: number): string {
  return value.toLocaleString(NUMBER_LOCALE, { maximumFractionDigits });
}

// Within this of 1 lunar distance, the line says "about the Moon's distance".
const ABOUT_THE_MOON_BELOW = 0.95;
const ABOUT_THE_MOON_ABOVE = 1.05;

/**
 * How far the rock passes, against the Moon's distance, as a true number. Outside the Moon's
 * orbit: "It passes 14 times farther away than the Moon." Inside it, the number as it is: "It
 * passes at 0.4 times the Moon's distance."
 */
export function passLine(lunarDistances: number): string {
  const safe = Number.isFinite(lunarDistances) && lunarDistances > 0 ? lunarDistances : 1;
  if (safe >= ABOUT_THE_MOON_ABOVE) {
    const times = safe >= 10 ? formatNumber(Math.round(safe), 0) : formatNumber(safe, 1);
    return `It passes ${times} times farther away than the Moon.`;
  }
  if (safe < ABOUT_THE_MOON_BELOW) {
    const times = safe >= 0.1 ? formatNumber(safe, 1) : formatNumber(safe, 2);
    return `It passes at ${times} times the Moon's distance.`;
  }
  return "It passes at about the Moon's distance.";
}

/** NASA's classification in the glossary's words, for a Potentially hazardous rock or any other. */
export function classificationLine(isPotentiallyHazardous: boolean): string {
  if (isPotentiallyHazardous) return POTENTIALLY_HAZARDOUS_NOTE;
  return "NASA does not classify this NEO as Potentially hazardous, its label for a NEO above a size threshold whose orbit comes close to Earth's over the long term.";
}

function percentPhrase(ratio: number): string {
  const percent = ratio * 100;
  if (percent >= 10) return formatNumber(Math.round(percent), 0);
  if (percent >= 1) return formatNumber(percent, 1);
  return percent.toLocaleString(NUMBER_LOCALE, { maximumSignificantDigits: 1 });
}

/** The two-disc picture in words: its text equivalent, with the true ratio of Earth's width here to the full Moon's. */
export function twoDiscsDescription(ratioToFullMoon: number): string {
  const safe = Number.isFinite(ratioToFullMoon) && ratioToFullMoon > 0 ? ratioToFullMoon : 0;
  return `${DISC_MOON_LABEL} beside ${DISC_EARTH_LABEL}, at their true ratio: Earth from here is ${percentPhrase(safe)}% as wide.`;
}
