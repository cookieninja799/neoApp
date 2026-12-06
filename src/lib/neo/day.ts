import type { Neo, NeoDayResult } from "./types";

/** Mean Earth–Moon distance in kilometres, used only if NASA omits `miss_distance.lunar`. */
export const LUNAR_DISTANCE_KM = 384_400;

/** Default timeout for a NASA NeoWs feed request, so slow failures fall back promptly. */
export const DEFAULT_FETCH_TIMEOUT_MS = 5_000;

const NEOWS_FEED_BASE_URL = "https://api.nasa.gov/neo/rest/v1/feed";

const MONTH_INDEX: Record<string, number> = {
  Jan: 0,
  Feb: 1,
  Mar: 2,
  Apr: 3,
  May: 4,
  Jun: 5,
  Jul: 6,
  Aug: 7,
  Sep: 8,
  Oct: 9,
  Nov: 10,
  Dec: 11,
};

export interface FetchNeoDayOptions {
  apiKey: string;
  fetchImpl?: typeof fetch;
  now?: () => Date;
  timeoutMs?: number;
}

export function formatUtcDate(date: Date): string {
  const year = String(date.getUTCFullYear()).padStart(4, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseNonNegativeNumber(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) && value >= 0 ? value : null;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
  }
  return null;
}

function parseCloseApproachDateFull(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const match = /^(\d{4})-([A-Za-z]{3})-(\d{2})\s+(\d{2}):(\d{2})$/.exec(
    value.trim()
  );
  if (!match) return null;
  const year = Number(match[1]);
  const month = MONTH_INDEX[match[2]];
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  if (
    month === undefined ||
    day < 1 ||
    day > 31 ||
    hour > 23 ||
    minute > 59
  ) {
    return null;
  }
  const epochMs = Date.UTC(year, month, day, hour, minute, 0, 0);
  const check = new Date(epochMs);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return epochMs;
}

interface ParsedApproach {
  closeApproachDate: string;
  closeApproachEpochMs: number | null;
  relativeSpeedKmPerSec: number;
  missDistanceKm: number;
  missDistanceLunar: number;
}

function parseCloseApproachEpochMs(
  entry: Record<string, unknown>,
  requestedDate: string
): number | null {
  const hasEpoch =
    typeof entry.epoch_date_close_approach === "number" &&
    Number.isFinite(entry.epoch_date_close_approach);
  const rawFull = entry.close_approach_date_full;
  const hasFullString = typeof rawFull === "string" && rawFull.trim() !== "";
  const parsedFull = hasFullString ? parseCloseApproachDateFull(rawFull) : null;

  if (hasEpoch) {
    const epochMs = entry.epoch_date_close_approach as number;
    if (formatUtcDate(new Date(epochMs)) !== requestedDate) {
      return null;
    }
    if (hasFullString) {
      if (
        parsedFull === null ||
        Math.floor(epochMs / 60_000) !== Math.floor(parsedFull / 60_000)
      ) {
        return null;
      }
    }
    return epochMs;
  }

  if (
    parsedFull !== null &&
    formatUtcDate(new Date(parsedFull)) === requestedDate
  ) {
    return parsedFull;
  }

  return null;
}

function parseCloseApproach(
  entry: unknown,
  requestedDate: string
): ParsedApproach | null {
  if (!isRecord(entry)) return null;
  if (entry.close_approach_date !== requestedDate) return null;

  const missDistance = entry.miss_distance;
  const relativeVelocity = entry.relative_velocity;
  if (!isRecord(missDistance) || !isRecord(relativeVelocity)) return null;

  const missDistanceKm = parseNonNegativeNumber(missDistance.kilometers);
  if (missDistanceKm === null) return null;

  const parsedLunar = parseNonNegativeNumber(missDistance.lunar);
  const missDistanceLunar =
    parsedLunar !== null ? parsedLunar : missDistanceKm / LUNAR_DISTANCE_KM;

  const parsedKmPerSec = parseNonNegativeNumber(
    relativeVelocity.kilometers_per_second
  );
  const parsedKmPerHour = parseNonNegativeNumber(
    relativeVelocity.kilometers_per_hour
  );
  const relativeSpeedKmPerSec =
    parsedKmPerSec !== null
      ? parsedKmPerSec
      : parsedKmPerHour !== null
        ? parsedKmPerHour / 3600
        : null;
  if (relativeSpeedKmPerSec === null) return null;

  const closeApproachEpochMs = parseCloseApproachEpochMs(entry, requestedDate);

  return {
    closeApproachDate: requestedDate,
    closeApproachEpochMs,
    relativeSpeedKmPerSec,
    missDistanceKm,
    missDistanceLunar,
  };
}

function selectCloseApproach(
  entries: unknown[],
  requestedDate: string
): ParsedApproach | null {
  let fallback: ParsedApproach | null = null;
  for (const entry of entries) {
    const parsed = parseCloseApproach(entry, requestedDate);
    if (!parsed) continue;
    if (isRecord(entry) && entry.orbiting_body === "Earth") {
      return parsed;
    }
    if (fallback === null) {
      fallback = parsed;
    }
  }
  return fallback;
}

function normaliseNeo(raw: unknown, requestedDate: string): Neo | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.id !== "string" || raw.id.trim() === "") return null;
  if (typeof raw.name !== "string" || raw.name.trim() === "") return null;
  if (typeof raw.nasa_jpl_url !== "string" || raw.nasa_jpl_url.trim() === "") {
    return null;
  }
  if (typeof raw.is_potentially_hazardous_asteroid !== "boolean") return null;

  const diameter = raw.estimated_diameter;
  if (!isRecord(diameter) || !isRecord(diameter.meters)) return null;
  const minMeters = parseNonNegativeNumber(
    diameter.meters.estimated_diameter_min
  );
  const maxMeters = parseNonNegativeNumber(
    diameter.meters.estimated_diameter_max
  );
  if (minMeters === null || maxMeters === null) return null;

  if (!Array.isArray(raw.close_approach_data)) return null;
  const approach = selectCloseApproach(raw.close_approach_data, requestedDate);
  if (!approach) return null;

  return {
    id: raw.id,
    name: raw.name,
    nasaJplUrl: raw.nasa_jpl_url,
    isPotentiallyHazardous: raw.is_potentially_hazardous_asteroid,
    estimatedDiameterMeters: {
      min: minMeters,
      max: maxMeters,
    },
    relativeSpeedKmPerSec: approach.relativeSpeedKmPerSec,
    missDistanceKm: approach.missDistanceKm,
    missDistanceLunar: approach.missDistanceLunar,
    closeApproachDate: approach.closeApproachDate,
    closeApproachEpochMs: approach.closeApproachEpochMs,
  };
}

export function parseNeoDayBody(body: unknown, date: string): NeoDayResult {
  if (!isRecord(body) || !isRecord(body.near_earth_objects)) {
    return {
      ok: false,
      error: {
        code: "malformed-response",
        message: "NASA NeoWs response is missing near_earth_objects.",
      },
    };
  }

  const nearEarthObjects = body.near_earth_objects;
  const rawList = nearEarthObjects[date];

  if (rawList === undefined) {
    const keys = Object.keys(nearEarthObjects);
    if (keys.length === 0 && body.element_count === 0) {
      return {
        ok: true,
        day: {
          date,
          neos: [],
          droppedCount: 0,
          source: "live",
        },
      };
    }
    return {
      ok: false,
      error: {
        code: "malformed-response",
        message: `NASA NeoWs response has no entry for ${date}.`,
      },
    };
  }

  if (!Array.isArray(rawList)) {
    return {
      ok: false,
      error: {
        code: "malformed-response",
        message: `NASA NeoWs entry for ${date} is not an array.`,
      },
    };
  }

  const neos: Neo[] = [];
  let droppedCount = 0;

  for (const rawNeo of rawList) {
    const normalised = normaliseNeo(rawNeo, date);
    if (normalised) {
      neos.push(normalised);
    } else {
      droppedCount += 1;
    }
  }

  return {
    ok: true,
    day: {
      date,
      neos,
      droppedCount,
      source: "live",
    },
  };
}

export async function fetchNeoDay(
  options: FetchNeoDayOptions
): Promise<NeoDayResult> {
  const apiKey = options.apiKey.trim();
  if (apiKey === "") {
    return {
      ok: false,
      error: {
        code: "missing-api-key",
        message: "NASA API key is not configured.",
      },
    };
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const now = options.now ?? (() => new Date());
  const timeoutMs = options.timeoutMs ?? DEFAULT_FETCH_TIMEOUT_MS;
  const date = formatUtcDate(now());

  const url = `${NEOWS_FEED_BASE_URL}?start_date=${date}&end_date=${date}&api_key=${encodeURIComponent(apiKey)}`;

  const controller = new AbortController();
  let timedOut = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
      reject(new Error("timeout"));
    }, timeoutMs);
  });
  timeoutPromise.catch(() => {});

  try {
    let response: Response;
    try {
      response = await Promise.race([
        fetchImpl(url, { signal: controller.signal }),
        timeoutPromise,
      ]);
    } catch {
      if (timedOut) {
        return {
          ok: false,
          error: {
            code: "timeout",
            message: "NASA NeoWs feed request timed out.",
          },
        };
      }
      return {
        ok: false,
        error: {
          code: "network-error",
          message: "Unable to reach NASA NeoWs feed.",
        },
      };
    }

    if (!response.ok) {
      return {
        ok: false,
        error: {
          code: "http-error",
          status: response.status,
          message: `NASA NeoWs feed returned HTTP ${response.status}.`,
        },
      };
    }

    let body: unknown;
    try {
      body = await Promise.race([response.json(), timeoutPromise]);
    } catch {
      if (timedOut) {
        return {
          ok: false,
          error: {
            code: "timeout",
            message: "NASA NeoWs feed request timed out.",
          },
        };
      }
      return {
        ok: false,
        error: {
          code: "malformed-response",
          message: "NASA NeoWs feed returned invalid JSON.",
        },
      };
    }

    return parseNeoDayBody(body, date);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}
