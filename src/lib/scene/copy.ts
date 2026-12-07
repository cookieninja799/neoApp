// Words for the Scene. Pure strings and string functions: every number is
// passed in, none is worked out here, and this file imports no other module.
// American spelling. Calm tone: never "danger", "threat" or "hazardous" alone.

// Legend lines, one per layout.
export const TRUE_LEGEND =
  "Distances in true proportion; markers drawn larger than true size";
export const COMPRESSED_LEGEND = "Distances compressed";

// The "Distances: true / compressed" control. Open question (user): whether
// the control exists at all; these are cheap to drop or reword.
export const DISTANCE_CONTROL_LABEL = "Distances";
export const DISTANCE_CONTROL_TRUE_LABEL = "True";
export const DISTANCE_CONTROL_COMPRESSED_LABEL = "Compressed";

// Open question (user): Earth under a pixel on a far day.
export const EARTH_UNDER_PIXEL_LABEL =
  "Earth, a pip smaller than a pixel at this scale";

// Open question (user): tag for derived numbers. One edit changes the note.
export const WORKED_FROM_NOTE = "worked from NASA's Miss distance";

// Said where a NEO is drawn larger than life (the view from a NEO).
export const DRAWN_NOTE =
  "The rock is drawn larger than life to be seen; Earth and the Moon are at their true apparent size";

const NUMBER_LOCALE = "en-US";

function isUsable(value: number): boolean {
  return Number.isFinite(value);
}

function formatNumber(value: number, maximumFractionDigits: number): string {
  return value.toLocaleString(NUMBER_LOCALE, {
    minimumFractionDigits: 0,
    maximumFractionDigits,
  });
}

function formatKilometers(kilometers: number): string {
  return `${formatNumber(Math.round(kilometers), 0)} km`;
}

// A kilometer count for a sentence: "384,400 km" below a million,
// "3.8 million km" below ten million, "38 million km" above.
function formatKilometersForSentence(kilometers: number): string {
  if (!isUsable(kilometers) || kilometers < 0) {
    return "0 km";
  }
  if (kilometers < 1_000_000) {
    return formatKilometers(kilometers);
  }
  const millions = kilometers / 1_000_000;
  return `${formatNumber(millions, millions < 10 ? 1 : 0)} million km`;
}

// Fewer decimals as the number grows: 0.34, 1.28, 12.5, 100, 1,235.
function formatLunarDistances(lunarDistances: number): string {
  if (!isUsable(lunarDistances) || lunarDistances < 0) {
    return "0";
  }
  if (lunarDistances < 10) {
    return formatNumber(lunarDistances, 2);
  }
  if (lunarDistances < 100) {
    return formatNumber(lunarDistances, 1);
  }
  return formatNumber(lunarDistances, 0);
}

function lunarDistanceNoun(lunarDistances: number): string {
  return formatLunarDistances(lunarDistances) === "1"
    ? "lunar distance"
    : "lunar distances";
}

function lunarDistancePhrase(lunarDistances: number): string {
  return `${formatLunarDistances(lunarDistances)} ${lunarDistanceNoun(lunarDistances)}`;
}

function ordinalSuffix(n: number): string {
  const lastTwo = n % 100;
  if (lastTwo >= 11 && lastTwo <= 13) {
    return "th";
  }
  switch (n % 10) {
    case 1:
      return "st";
    case 2:
      return "nd";
    case 3:
      return "rd";
    default:
      return "th";
  }
}

// "about 1/27th as wide as" for a ratio under 1, "about 3.7 times as wide as"
// at or above 1. The ratio is Earth's apparent width over the full Moon's
// apparent width, passed in.
// Returns null when the ratio cannot be worded.
function formatMoonRatio(ratio: number): string | null {
  if (!isUsable(ratio) || ratio <= 0) {
    return null;
  }
  if (ratio >= 1) {
    if (formatNumber(ratio, 1) === "1") {
      return "about the same width as";
    }
    return `about ${formatNumber(ratio, 1)} times as wide as`;
  }
  const denominator = Math.round(1 / ratio);
  if (denominator <= 1) {
    return "about the same width as";
  }
  if (denominator === 2) {
    return "half as wide as";
  }
  return `about 1/${denominator}${ordinalSuffix(denominator)} as wide as`;
}

// Two significant figures, trailing zeros dropped: 0.019, 1.9, 38.
function formatDegrees(degrees: number): string {
  if (!isUsable(degrees) || degrees <= 0) {
    return "0";
  }
  return String(Number(degrees.toPrecision(2)));
}

// Seconds, minutes and hours: "1.28 s", "45 s", "2 min 8 s", "1 h 5 min".
export function formatDuration(totalSeconds: number): string {
  if (!isUsable(totalSeconds) || totalSeconds <= 0) {
    return "0 s";
  }
  if (totalSeconds < 10) {
    const rounded = Math.round(totalSeconds * 100) / 100;
    if (rounded < 10) {
      return `${formatNumber(rounded, 2)} s`;
    }
  }
  if (totalSeconds < 3600) {
    const whole = Math.round(totalSeconds);
    const minutes = Math.floor(whole / 60);
    const seconds = whole % 60;
    if (minutes === 0) {
      return `${seconds} s`;
    }
    if (minutes === 60) {
      return "1 h";
    }
    return seconds === 0 ? `${minutes} min` : `${minutes} min ${seconds} s`;
  }
  const wholeMinutes = Math.round(totalSeconds / 60);
  const hours = Math.floor(wholeMinutes / 60);
  const minutes = wholeMinutes % 60;
  return minutes === 0
    ? `${formatNumber(hours, 0)} h`
    : `${formatNumber(hours, 0)} h ${minutes} min`;
}

// "light takes 2 min 8 s to reach it"
export function lightTravelTimeLine(seconds: number): string {
  return `light takes ${formatDuration(seconds)} to reach it`;
}

// Pull-back captions. The numbers come from the space module, later.
export function earthCaption(diameterKm: number): string {
  if (!isUsable(diameterKm) || diameterKm < 0) {
    return "Earth";
  }
  return `Earth, ${formatKilometers(diameterKm)} across`;
}

export function moonOrbitCaption(
  distanceKm: number,
  lunarDistances: number
): string {
  if (!isUsable(distanceKm) || distanceKm < 0) {
    return `The Moon's orbit, ${lunarDistancePhrase(lunarDistances)}`;
  }
  return `The Moon's orbit: ${formatKilometers(distanceKm)}, ${lunarDistancePhrase(lunarDistances)}`;
}

export function todayCaption(
  closestName: string,
  lunarDistances: number
): string {
  return `Today's NEOs: closest ${closestName} at ${lunarDistancePhrase(lunarDistances)}`;
}

// The view from a NEO: "From here Earth is 38 million km away (100 lunar
// distances) and looks about 1/27th as wide as the full Moon does from your
// backyard". The ratio is Earth's apparent width over the full Moon's.
export function viewFromNeoSentence(
  lunarDistances: number,
  kilometers: number,
  moonRatio: number
): string {
  const away = `From here Earth is ${formatKilometersForSentence(kilometers)} away (${lunarDistancePhrase(lunarDistances)})`;
  const ratio = formatMoonRatio(moonRatio);
  if (ratio === null) {
    return away;
  }
  return `${away} and looks ${ratio} the full Moon does from your backyard`;
}

// Earth's apparent size as one line for the list, the panel and the fallback.
export function earthApparentSizeLine(
  degrees: number,
  moonRatio: number
): string {
  const lead = `From here Earth looks ${formatDegrees(degrees)} degrees across`;
  const ratio = formatMoonRatio(moonRatio);
  if (ratio === null) {
    return lead;
  }
  return `${lead}, ${ratio} the full Moon`;
}
