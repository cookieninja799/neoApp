import { formatDaySourceNotice } from "@/lib/neo/format";
import type { NeoDay } from "@/lib/neo/types";

export const SCENE_LEGEND_DRAWN =
  "Sizes and speeds are relative; distances compressed; shapes and directions invented";

export const MOON_ORBIT_LABEL = "Moon's orbit, to scale of nothing else";

export interface SceneOverlayText {
  readonly title: string;
  readonly dateLabel: string;
  readonly countLabel: string;
  readonly isStoredDay: boolean;
  readonly sourceNotice: string | null;
  readonly emptyDaySentence: string | null;
}

export function formatSceneOverlay(day: NeoDay): SceneOverlayText {
  const count = day.neos.length;
  const countLabel = `${count} ${count === 1 ? "NEO" : "NEOs"}`;

  return {
    title: "Today's NEOs",
    dateLabel: `${day.date} UTC`,
    countLabel,
    isStoredDay: day.source !== "live",
    sourceNotice: formatDaySourceNotice(day),
    emptyDaySentence:
      count === 0 ? `No NEOs have a Close approach on ${day.date}.` : null,
  };
}
