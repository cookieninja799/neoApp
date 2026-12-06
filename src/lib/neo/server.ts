import "server-only";
import { fetchNeoDay, formatUtcDate } from "./day";
import { getSnapshotNeoDay } from "./snapshot";
import type { NeoDay, NeoDayResult } from "./types";

/** Cache a successful NASA NeoWs day on the server for 15 minutes to avoid rate-limit pressure. */
export const DEFAULT_CACHE_TTL_MS = 15 * 60 * 1000;

export interface NeoDayStore {
  get(): NeoDay | null | Promise<NeoDay | null>;
  set(day: NeoDay): void | Promise<void>;
}

export function createInMemoryNeoDayStore(
  initialDay: NeoDay | null = null
): NeoDayStore {
  let storedDay: NeoDay | null = initialDay;
  return {
    get() {
      return storedDay;
    },
    set(day: NeoDay) {
      storedDay = day;
    },
  };
}

export interface NeoDayLoaderOptions {
  ttlMs?: number;
  timeoutMs?: number;
  apiKey?: () => string;
  fetchImpl?: typeof fetch;
  now?: () => Date;
  store?: NeoDayStore;
  snapshot?: NeoDay | null;
  logError?: (message: string) => void;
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
  const timeoutMs = options.timeoutMs;
  const readApiKey = options.apiKey ?? (() => process.env.NASA_API_KEY ?? "");
  const fetchImpl = options.fetchImpl;
  const now = options.now ?? (() => new Date());
  const store = options.store ?? createInMemoryNeoDayStore();
  const snapshot =
    options.snapshot === undefined ? getSnapshotNeoDay() : options.snapshot;
  const logError =
    options.logError ?? ((message: string) => console.error(message));

  let cached: CacheEntry | null = null;
  let inFlight: InFlightEntry | null = null;
  let loggedMissingApiKey = false;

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

    const requestPromise = (async (): Promise<NeoDayResult> => {
      const result = await fetchNeoDay({
        apiKey: readApiKey(),
        fetchImpl,
        now: () => nowDate,
        timeoutMs,
      });

      if (result.ok) {
        cached = {
          date,
          expiresAtMs: nowMs + ttlMs,
          result,
        };
        try {
          await store.set(result.day);
        } catch {
          // Best-effort persistence: a live day still returns even if the store write fails.
        }
        return result;
      }

      if (result.error.code === "missing-api-key" && !loggedMissingApiKey) {
        loggedMissingApiKey = true;
        logError(
          "NASA_API_KEY is not set; serving fallback NEO day data instead of live NASA NeoWs responses."
        );
      }

      let storedDay: NeoDay | null = null;
      try {
        storedDay = await store.get();
      } catch {
        storedDay = null;
      }

      if (storedDay !== null) {
        return {
          ok: true,
          day: {
            ...storedDay,
            source: "last-good",
          },
        };
      }

      if (snapshot !== null) {
        return {
          ok: true,
          day: {
            ...snapshot,
            source: "snapshot",
          },
        };
      }

      return result;
    })();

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
