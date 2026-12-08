import type { CSSProperties } from "react";

/**
 * The dim line's text colors (guided-tour 03), shared by the line and the controls set in it
 * (`DistanceModeControl`, `NeoViewHud`'s picker).
 *
 * Quiet by color, not by opacity: at rest the text is `REST_HEX`, 5.56:1 against the Scene's
 * background (measured in the browser; WCAG AA asks 4.5:1 for text this size), and it brightens
 * to slate-200 while the line is hovered, holds focus, or has a fold open (`data-lit="true"` on
 * the row, the `group/line`).
 *
 * One source: the line sets `REST_HEX` as the `--dim-line-rest` variable (`REST_STYLE`) and every
 * word reads it, so the contrast test reads the color that ships.
 */
export const REST_HEX = "#7a889e";

/** Set on the line's outermost element: the rest color for every word inside it. */
export const REST_STYLE = { "--dim-line-rest": REST_HEX } as CSSProperties;

/** Brightened: hover on the line, focus in it, or a fold open. */
export const LINE_TEXT_LIT =
  "group-hover/line:text-slate-200 group-focus-within/line:text-slate-200 group-data-[lit=true]/line:text-slate-200";

/** A word on the line: the rest color, bright when the line is wanted. */
export const LINE_TEXT = `text-[color:var(--dim-line-rest)] ${LINE_TEXT_LIT}`;
