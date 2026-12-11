// Words for the tour's light beat and the light run's arrival labels (guided-tour 04). Pure
// strings and string functions: every number is passed in. American spelling. Calm tone: no
// alarm words, no impact words. A rate that is not real time never poses as real time: the clock
// always names its multiple.
import { formatDuration } from "@/lib/scene/copy";
import { rateLabel } from "@/lib/scene/copy.ruler";

/** Prototype B's passenger jet, at cruise (`PASSENGER_JET_KM_PER_HOUR` in its `types.ts`). */
export const PASSENGER_JET_KM_PER_HOUR = 900;

export const ARRIVAL_REACHED_LINE = "light has reached it";

export const LIGHT_CLOCK_HEADING = "Light time";

/**
 * A light time for a countdown or the clock: tenths of a second under a minute ("13.7 s",
 * "1.3 s"), then minutes and seconds as everywhere else ("2 min 8 s").
 */
export function formatLightSeconds(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0.05) return "0 s";
  if (seconds < 59.95) {
    return `${(Math.round(seconds * 10) / 10).toLocaleString("en-US", { maximumFractionDigits: 1 })} s`;
  }
  return formatDuration(seconds);
}

// Under a NEO's name while the light is on its way: "light reaches it in 13.7 s"
export function arrivalCountdownLine(remainingSeconds: number): string {
  return `light reaches it in ${formatLightSeconds(remainingSeconds)}`;
}

// Under a NEO's name with no light run (reduced motion, a label at rest): "light takes 13.7 s to reach it"
export function arrivalStillLine(seconds: number): string {
  return `light takes ${formatLightSeconds(seconds)} to reach it`;
}

// The light beat's clock line: "Light time: 1.3 s · 1x light speed"
export function tourClockAmount(lightSeconds: number, multiple: number): string {
  return `${formatLightSeconds(lightSeconds)} · ${rateLabel(multiple)}`;
}

export function tourClockLine(lightSeconds: number, multiple: number): string {
  return `${LIGHT_CLOCK_HEADING}: ${tourClockAmount(lightSeconds, multiple)}`;
}

// "about 254 days" by passenger jet at 900 km/h.
export function jetTimePhrase(kilometers: number): string {
  const hours = Number.isFinite(kilometers) && kilometers > 0 ? kilometers / PASSENGER_JET_KM_PER_HOUR : 0;
  if (hours < 1) return "less than an hour";
  if (hours < 48) return `about ${Math.round(hours)} hours`;
  const days = hours / 24;
  if (days < 730) return `about ${Math.round(days).toLocaleString("en-US")} days`;
  const years = days / 365.25;
  const shown = years < 10 ? Math.round(years * 10) / 10 : Math.round(years);
  return `about ${shown.toLocaleString("en-US")} years`;
}

// The beat's one caption, beside the closest NEO: "Light takes 18 s to reach (2016 NV). A
// passenger jet would take about 254 days."
/** Beat 3's jet line on a phone, one line beside its tag: "By jet to the closest: about 5.1 years". */
export function jetPhoneCaption(kilometers: number): string {
  return `By jet to the closest: ${jetTimePhrase(kilometers)}`;
}

export function jetCaption(name: string, lightSeconds: number, kilometers: number): string {
  return `Light takes ${formatDuration(lightSeconds)} to reach ${name}. A passenger jet would take ${jetTimePhrase(kilometers)}.`;
}
