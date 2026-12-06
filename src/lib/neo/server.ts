import "server-only";
import { fetchNeoDay, formatUtcDate } from "./day";
import type { NeoDay, NeoDayResult } from "./types";

/** Cache a successful NASA NeoWs day on the server for 15 minutes to avoid rate-limit pressure. */
export const DEFAULT_CACHE_TTL_MS = 15 * 60 * 1000;

export interface NeoDayLoaderOptions {
  ttlMs?: number;
  apiKey?: () => string;
  fetchImpl?: typeof fetch;
  now?: () => Date;
}

interface CacheEntry {
  date: string;
  expiresAtMs: number;
  result: { ok: true; day: NeoDay };
}

interface InFlightEntry {
  date: string;
  promise: Promise<NeoDayResult>;
}

export function createNeoDayLoader(
  options: NeoDayLoaderOptions = {}
): () => Promise<NeoDayResult> {
  const ttlMs = options.ttlMs ?? DEFAULT_CACHE_TTL_MS;
  const readApiKey = options.apiKey ?? (() => process.env.NASA_API_KEY ?? "");
  const fetchImpl = options.fetchImpl;
  const now = options.now ?? (() => new Date());

  let cached: CacheEntry | null = null;
  let inFlight: InFlightEntry | null = null;

  return async function loadNeoDay(): Promise<NeoDayResult> {
    const nowDate = now();
    const nowMs = nowDate.getTime();
    const date = formatUtcDate(nowDate);

    if (cached !== null && cached.date === date && nowMs < cached.expiresAtMs) {
      return cached.result;
    }

    if (inFlight !== null && inFlight.date === date) {
      return inFlight.promise;
    }

    const requestPromise = fetchNeoDay({
      apiKey: readApiKey(),
      fetchImpl,
      now: () => nowDate,
    }).then((result) => {
      if (result.ok) {
        cached = {
          date,
          expiresAtMs: nowMs + ttlMs,
          result,
        };
      }
      return result;
    });

    const entry: InFlightEntry = { date, promise: requestPromise };
    inFlight = entry;

    try {
      return await requestPromise;
    } finally {
      if (inFlight === entry) {
        inFlight = null;
      }
    }
  };
}

export const getTodayNeoDay = createNeoDayLoader();
