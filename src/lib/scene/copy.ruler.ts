// Words for the light ruler. Pure strings and string functions: every number is
// passed in. American spelling. Calm tone: never "danger", "threat" or
// "hazardous" alone. A rate that is not real time never poses as real time:
// every clock line names its multiple.
import { WORKED_FROM_NOTE, formatDuration, lightTravelTimeLine } from "@/lib/scene/copy";

export { WORKED_FROM_NOTE };

export const NASA_TAG = "NASA";

export const RULER_REGION_LABEL = "Light ruler";
export const RATE_GROUP_LABEL = "Light-speed rate";
export const PLAY_LABEL = "Run at light speed";
export const PAUSE_LABEL = "Pause";
export const DAY_PACE_NOTE = "crosses the day in about 6 seconds";

function formatMultiple(multiple: number): string {
  const safe = Number.isFinite(multiple) && multiple > 0 ? multiple : 1;
  return safe.toLocaleString("en-US", { maximumFractionDigits: 1 });
}

// "20x light speed", "1x light speed"
export function rateLabel(multiple: number): string {
  return `${formatMultiple(multiple)}x light speed`;
}

// "20x light speed · light time traveled 2 min 8 s"
export function clockLine(multiple: number, lightSecondsTraveled: number): string {
  return `${rateLabel(multiple)} · light time traveled ${formatDuration(lightSecondsTraveled)}`;
}

// Under the clock while the light is on its way: "Next to be reached: (2016 NV), in 13.7 s"
export function nextArrivalLine(name: string, timeLeft: string): string {
  return `Next to be reached: ${name}, in ${timeLeft}`;
}

// Beside a NEO's marker: "light takes 2 min 8 s to reach it"
export function arrivalLine(seconds: number): string {
  return lightTravelTimeLine(seconds);
}

// On a ring: "10 lunar distances · 13 s of light travel"; the Moon's ring names the Moon,
// "1 lunar distance · Moon · 1.28 s of light travel".
export function ringLabel(lunarDistances: number, seconds: number): string {
  const noun = lunarDistances === 1 ? "lunar distance · Moon" : "lunar distances";
  return `${formatMultiple(lunarDistances)} ${noun} · ${formatDuration(seconds)} of light travel`;
}
