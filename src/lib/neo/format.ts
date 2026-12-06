import type { Neo, NeoDay } from "@/lib/neo/types";
import { getNeoJplLink, TERMS, type ExternalLink } from "@/lib/terms";

export type ValueTag = "NASA" | "drawn";

export type FormattableNeo = Omit<Neo, "missDistanceLunar"> & {
  missDistanceLunar?: number | null;
};

export interface FormattedValueLine {
  readonly label: string;
  readonly value: string;
  readonly secondaryValue?: string;
  readonly tag: "NASA";
}

export interface FormattedPotentiallyHazardous {
  readonly isPotentiallyHazardous: boolean;
  readonly statusLabel: string;
  readonly explanation: string | null;
  readonly linkUrl: string | null;
  readonly linkLabel: string | null;
  readonly tag: "NASA";
}

export interface FormattedSceneNote {
  readonly text: string;
  readonly tag: "drawn";
}

export interface FormattedNeoPanel {
  readonly lines: FormattedNeo;
  readonly terms: typeof TERMS;
  readonly sceneNote: FormattedSceneNote;
}

export interface FormattedNeo {
  readonly id: string;
  readonly name: string;
  readonly missDistance: FormattedValueLine;
  readonly missDistanceSummary: string;
  readonly estimatedDiameter: FormattedValueLine;
  readonly speed: FormattedValueLine;
  readonly closeApproach: FormattedValueLine;
  readonly classification: FormattedPotentiallyHazardous;
  readonly jplLink: ExternalLink | null;
}

const INTEGER_FORMAT = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

const ONE_DECIMAL_FORMAT = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const TWO_DECIMAL_FORMAT = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const THREE_DECIMAL_FORMAT = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
});

function isValidNonNegative(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function formatLunarDistance(lunar: number | null | undefined): string {
  if (!isValidNonNegative(lunar)) {
    return "Lunar distance not reported";
  }

  const formatted =
    lunar > 0 && lunar < 0.01
      ? THREE_DECIMAL_FORMAT.format(lunar)
      : TWO_DECIMAL_FORMAT.format(lunar);

  const unit = formatted === "1.00" ? "lunar distance" : "lunar distances";
  return `${formatted} ${unit}`;
}

function formatKilometers(km: number): string {
  if (!isValidNonNegative(km)) {
    return "Kilometers not reported";
  }
  return `${INTEGER_FORMAT.format(Math.round(km))} kilometers`;
}

function formatDiameterValue(meters: number, useOneDecimal: boolean): string {
  return useOneDecimal
    ? ONE_DECIMAL_FORMAT.format(meters)
    : INTEGER_FORMAT.format(Math.round(meters));
}

function formatEstimatedDiameter(min: number, max: number): string {
  if (!isValidNonNegative(min) || !isValidNonNegative(max)) {
    return "Diameter not reported";
  }

  const low = Math.min(min, max);
  const high = Math.max(min, max);
  const useOneDecimal = high < 10;
  const lowText = formatDiameterValue(low, useOneDecimal);
  const highText = formatDiameterValue(high, useOneDecimal);

  if (lowText === highText) {
    return `${lowText} meters (estimated)`;
  }

  return `${lowText}–${highText} meters (estimated)`;
}

function formatRelativeSpeed(kmPerSec: number): string {
  if (!isValidNonNegative(kmPerSec)) {
    return "Speed not reported";
  }
  return `${TWO_DECIMAL_FORMAT.format(kmPerSec)} km/s`;
}

function formatCloseApproach(date: string, epochMs: number | null): string {
  const safeDate = date.trim() || "Date not reported";
  if (typeof epochMs !== "number" || !Number.isFinite(epochMs)) {
    return `${safeDate} (exact time not reported)`;
  }
  const instant = new Date(epochMs);
  const hours = String(instant.getUTCHours()).padStart(2, "0");
  const minutes = String(instant.getUTCMinutes()).padStart(2, "0");
  return `${safeDate} at ${hours}:${minutes} UTC`;
}

export function formatNeoLines(neo: FormattableNeo): FormattedNeo {
  const classification: FormattedPotentiallyHazardous =
    neo.isPotentiallyHazardous
      ? {
          isPotentiallyHazardous: true,
          statusLabel: TERMS.potentiallyHazardous.label,
          explanation: TERMS.potentiallyHazardous.explanation,
          linkUrl: TERMS.potentiallyHazardous.url,
          linkLabel: TERMS.potentiallyHazardous.linkLabel,
          tag: "NASA",
        }
      : {
          isPotentiallyHazardous: false,
          statusLabel: "Not classified by NASA as Potentially hazardous",
          explanation: null,
          linkUrl: null,
          linkLabel: null,
          tag: "NASA",
        };

  const lunarText = formatLunarDistance(neo.missDistanceLunar);
  const kmText = formatKilometers(neo.missDistanceKm);
  const missDistanceSummary = isValidNonNegative(neo.missDistanceLunar)
    ? `${lunarText} (${kmText})`
    : kmText;

  return {
    id: neo.id,
    name: neo.name,
    missDistance: {
      label: TERMS.missDistance.label,
      value: lunarText,
      secondaryValue: kmText,
      tag: "NASA",
    },
    missDistanceSummary,
    estimatedDiameter: {
      label: "Estimated diameter",
      value: formatEstimatedDiameter(
        neo.estimatedDiameterMeters.min,
        neo.estimatedDiameterMeters.max
      ),
      tag: "NASA",
    },
    speed: {
      label: "Relative speed",
      value: formatRelativeSpeed(neo.relativeSpeedKmPerSec),
      tag: "NASA",
    },
    closeApproach: {
      label: TERMS.closeApproach.label,
      value: formatCloseApproach(
        neo.closeApproachDate,
        neo.closeApproachEpochMs
      ),
      tag: "NASA",
    },
    classification,
    jplLink: getNeoJplLink(neo.nasaJplUrl, neo.name),
  };
}

function compareByMissDistanceThenId(a: FormattableNeo, b: FormattableNeo): number {
  const aLunar = isValidNonNegative(a.missDistanceLunar)
    ? a.missDistanceLunar
    : Number.POSITIVE_INFINITY;
  const bLunar = isValidNonNegative(b.missDistanceLunar)
    ? b.missDistanceLunar
    : Number.POSITIVE_INFINITY;

  if (aLunar !== bLunar) {
    return aLunar < bLunar ? -1 : 1;
  }

  const aKm = isValidNonNegative(a.missDistanceKm)
    ? a.missDistanceKm
    : Number.POSITIVE_INFINITY;
  const bKm = isValidNonNegative(b.missDistanceKm)
    ? b.missDistanceKm
    : Number.POSITIVE_INFINITY;

  if (aKm !== bKm) {
    return aKm < bKm ? -1 : 1;
  }

  if (a.id < b.id) return -1;
  if (a.id > b.id) return 1;
  return 0;
}

const PANEL_SCENE_NOTE: FormattedSceneNote = {
  text: "Shape, glow, and approach direction in the Scene are invented; distances and sizes are compressed.",
  tag: "drawn",
};

export function formatNeoPanel(neo: FormattableNeo): FormattedNeoPanel {
  return {
    lines: formatNeoLines(neo),
    terms: TERMS,
    sceneNote: PANEL_SCENE_NOTE,
  };
}

export function formatNeoDayList(
  neos: readonly FormattableNeo[]
): FormattedNeo[] {
  return [...neos].sort(compareByMissDistanceThenId).map(formatNeoLines);
}

export function formatNeoCount(count: number): string {
  return `${count} ${count === 1 ? "NEO" : "NEOs"}`;
}

export function formatEmptyDaySentence(date: string): string {
  return `No NEOs have a Close approach on ${date}.`;
}

export function formatDaySourceNotice(day: NeoDay): string | null {
  if (day.source === "live") {
    return null;
  }
  return `Showing ${day.date}: NASA's feed is not available right now.`;
}
