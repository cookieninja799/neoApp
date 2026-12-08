// Words for free exploration's one dim line of controls on the bottom edge (guided-tour 03).
// Pure strings: no numbers are worked out here. American spelling, calm tone, checked against
// the tour's banned-words list (`copy.dimLine.test.ts`).
//
// The stop names are ticket 16's (`stopDisplayName` in `copy.opening.ts`), as are "Key" and
// "More" (`KEY_LABEL`, `MORE_LABEL`, once the legend's and the readout's own phone folds); the
// distance control's are ticket 10's (`copy.ts`), the compressed label is ticket 10's
// (`COMPRESSED_LEGEND`), and "Start the tour again" is ticket 01's (`copy.tour.ts`). They are
// used from there, not copied.

/** The line's region name, read by a screen reader. */
export const DIM_LINE_LABEL = "Scene controls";

/** Opens the light run's controls (Run at light speed, the rates, the clock) above the line. */
export const LIGHT_SPEED_LABEL = "Light speed";

/** Opens the readout above the line: the distance from Earth to your view, light time, Closest today. */
export const READOUT_FOLD_LABEL = "Distance from Earth";
