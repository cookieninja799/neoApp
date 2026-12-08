/**
 * The dim line's text colors (guided-tour 03), shared by the line and the controls set in it
 * (`DistanceModeControl`, `NeoViewHud`'s picker).
 *
 * Quiet by color, not by opacity: at rest the text is `REST_HEX`, about 5.5:1 against the
 * Scene's near-black (WCAG AA asks 4.5:1 for text this size), and it brightens to slate-200 while
 * the line is hovered, holds focus, or has a fold open (`data-lit="true"` on the row, the
 * `group/line`).
 */
export const REST_HEX = "#7a889e";

/** A word on the line: the rest color, bright when the line is wanted. */
export const LINE_TEXT =
  "text-[#7a889e] group-hover/line:text-slate-200 group-focus-within/line:text-slate-200 group-data-[lit=true]/line:text-slate-200";
