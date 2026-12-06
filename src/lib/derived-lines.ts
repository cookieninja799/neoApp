// The two numbers the Scene teaches by motion, as text: how long light takes
// to reach a NEO, and how big Earth looks from it. One pure formatter feeds the
// accessible list, the NEO panel, the no-WebGL fallback and (later) the view
// caption, so a caption cannot invent a number. Every number is worked from
// NASA's Miss distance; the wording comes from the Scene's copy module.

import {
  formatNeoLines,
  type FormattableNeo,
  type ValueTag,
} from "@/lib/neo/format";
import {
  earthApparentSizeLine,
  lightTravelTimeLine,
  WORKED_FROM_NOTE,
} from "@/lib/scene/copy";
import {
  apparentAngularDiameter,
  apparentRatioToFullMoon,
  EARTH_RADIUS_KM,
  LUNAR_DISTANCE_KM,
  lightTravelSeconds,
  radiansToDegrees,
} from "@/lib/scene/space";

export interface DerivedLine {
  readonly label: string;
  readonly value: string;
  readonly tag: ValueTag;
  readonly note: string;
}

export interface DerivedNeoLines {
  readonly lightTravelTime: DerivedLine;
  readonly earthApparentSize: DerivedLine;
}

/** A day is "far" when every NEO is beyond this many lunar distances. */
export const FAR_DAY_LUNAR_DISTANCES = 100;

export function formatDerivedLines(missDistanceKm: number): DerivedNeoLines {
  const radians = apparentAngularDiameter(EARTH_RADIUS_KM, missDistanceKm);
  return {
    lightTravelTime: {
      label: "Light travel time",
      value: lightTravelTimeLine(lightTravelSeconds(missDistanceKm)),
      tag: "NASA",
      note: WORKED_FROM_NOTE,
    },
    earthApparentSize: {
      label: "Earth's apparent size",
      value: earthApparentSizeLine(
        radiansToDegrees(radians),
        apparentRatioToFullMoon(radians)
      ),
      tag: "NASA",
      note: WORKED_FROM_NOTE,
    },
  };
}

function usableLunar(neo: FormattableNeo): number {
  const lunar = neo.missDistanceLunar;
  if (typeof lunar === "number" && Number.isFinite(lunar) && lunar >= 0) {
    return lunar;
  }
  return neo.missDistanceKm / LUNAR_DISTANCE_KM;
}

/**
 * The list's lead line on a far day: how far the nearest NEO is in kilometers,
 * lunar distances and light time. Null unless there is at least one NEO and
 * every NEO is beyond `FAR_DAY_LUNAR_DISTANCES`.
 */
export function formatFarDayLead(
  neos: readonly FormattableNeo[]
): string | null {
  if (neos.length === 0) {
    return null;
  }
  let nearest = neos[0];
  for (const neo of neos) {
    if (usableLunar(neo) < FAR_DAY_LUNAR_DISTANCES) {
      return null;
    }
    if (usableLunar(neo) < usableLunar(nearest)) {
      nearest = neo;
    }
  }
  const lines = formatNeoLines({
    ...nearest,
    missDistanceLunar: usableLunar(nearest),
  });
  const light = formatDerivedLines(nearest.missDistanceKm).lightTravelTime;
  return `Every NEO today is more than ${FAR_DAY_LUNAR_DISTANCES} lunar distances away. The nearest, ${nearest.name}, is ${lines.missDistanceSummary} from Earth; ${light.value}.`;
}
