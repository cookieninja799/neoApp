// Words for the distance mode (ticket 10). Pure strings and string functions:
// every number is passed in. The legend lines and the control's labels stay in
// `copy.ts`; this file holds what the mode adds. American spelling. Calm tone.
import { COMPRESSED_LEGEND, TRUE_LEGEND } from "@/lib/scene/copy";

/**
 * The readout's line in the compressed view, in place of a camera distance (a
 * distance read off a compressed picture would be invented): the word and the
 * two rings the picture is drawn around.
 */
export const COMPRESSED_READOUT_LINE =
  "Distances compressed · rings: Earth at the center, the Moon's orbit";

/** The note beside the control while the picture is compressed. */
export const COMPRESSED_CONTROL_NOTE =
  "Rocks are drawn closer in than they are; their order by Miss distance is the same";

/**
 * The note beside the control where the picture cannot be compressed (every NEO view and the Earth
 * stop), where Compressed is off. Shown and read out in place of `COMPRESSED_CONTROL_NOTE`.
 */
export const TRUE_ONLY_CONTROL_NOTE =
  "Earth and NEO views are always in true proportion";

/** Said to a screen reader when the visitor switches modes. */
export const MODE_ANNOUNCE_TRUE = "Distances are now in true proportion";
export const MODE_ANNOUNCE_COMPRESSED = "Distances are now compressed";

/** Anything but fully true is labeled compressed: a half-way picture is not true either. */
export function isCompressedShown(layout: number): boolean {
  return Number.isFinite(layout) && layout > 0;
}

/** The legend's distance line for the layout on screen. */
export function legendLineFor(layout: number): string {
  return isCompressedShown(layout) ? COMPRESSED_LEGEND : TRUE_LEGEND;
}

export function modeAnnouncement(targetLayout: number): string {
  return targetLayout >= 0.5 ? MODE_ANNOUNCE_COMPRESSED : MODE_ANNOUNCE_TRUE;
}
