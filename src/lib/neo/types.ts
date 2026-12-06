export interface Neo {
  id: string;
  name: string;
  nasaJplUrl: string;
  isPotentiallyHazardous: boolean;
  estimatedDiameterMeters: {
    min: number;
    max: number;
  };
  relativeSpeedKmPerSec: number;
  missDistanceKm: number;
  missDistanceLunar: number;
  closeApproachDate: string;
  closeApproachEpochMs: number | null;
}

export type NeoDaySource = "live" | "last-good" | "snapshot";

export interface NeoDay {
  date: string;
  neos: Neo[];
  droppedCount: number;
  source: NeoDaySource;
}

export type NeoDayErrorCode =
  | "missing-api-key"
  | "network-error"
  | "timeout"
  | "http-error"
  | "malformed-response";

export interface NeoDayError {
  code: NeoDayErrorCode;
  message: string;
  status?: number;
}

export type NeoDayResult =
  | { ok: true; day: NeoDay }
  | { ok: false; error: NeoDayError };
