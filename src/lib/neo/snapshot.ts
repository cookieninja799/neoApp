import { parseNeoDayBody } from "./day";
import rawSnapshot from "./snapshot-2026-12-06.json";
import type { NeoDay } from "./types";

export const SNAPSHOT_DATE = "2026-12-06";

const parsedSnapshot = parseNeoDayBody(rawSnapshot, SNAPSHOT_DATE);

if (!parsedSnapshot.ok) {
  throw new Error(
    `Committed NEO snapshot (${SNAPSHOT_DATE}) is invalid: ${parsedSnapshot.error.message}`
  );
}

const COMMITTED_SNAPSHOT_DAY: NeoDay = {
  ...parsedSnapshot.day,
  source: "snapshot",
};

export function getSnapshotNeoDay(): NeoDay {
  return {
    ...COMMITTED_SNAPSHOT_DAY,
    neos: COMMITTED_SNAPSHOT_DAY.neos.map((neo) => ({
      ...neo,
      estimatedDiameterMeters: { ...neo.estimatedDiameterMeters },
    })),
  };
}
