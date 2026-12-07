/**
 * The distance mode's motion and memory. Pure: no DOM, no `three`, no React.
 *
 * The parameter itself (0 true, 1 compressed) is the Scene state's
 * `distanceMode`; this file says how it moves between the two and what the
 * visitor's choice is for the rest of the session.
 */
import type { FlagStorage } from "@/lib/scene/opening";

/** How long the switch takes at baseline, in seconds. */
export const MODE_SWITCH_SECONDS = 0.9;

/** `sessionStorage` key holding the visitor's own choice ("0" true, "1" compressed). */
export const MODE_CHOICE_KEY = "neo.distanceMode.choice";

function clampUnit(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(Math.max(value, 0), 1);
}

/**
 * One step of the switch: `current` moves toward `target` by `deltaSec` over
 * `MODE_SWITCH_SECONDS`, in one direction, and lands on the target. Under
 * reduced motion it is there at once.
 */
export function stepDistanceMode(
  current: number,
  target: number,
  deltaSec: number,
  options: { reducedMotion: boolean },
): number {
  const to = clampUnit(target);
  if (options.reducedMotion) return to;
  const from = clampUnit(current);
  if (!Number.isFinite(deltaSec) || deltaSec <= 0) return from;
  const step = deltaSec / MODE_SWITCH_SECONDS;
  if (from < to) return Math.min(from + step, to);
  return Math.max(from - step, to);
}

/** The visitor's choice this session, or null when they have not chosen. */
export function readModeChoice(storage: FlagStorage | null): 0 | 1 | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(MODE_CHOICE_KEY);
    if (raw === "0") return 0;
    if (raw === "1") return 1;
    return null;
  } catch {
    return null;
  }
}

export function writeModeChoice(
  storage: FlagStorage | null,
  choice: 0 | 1,
): void {
  if (!storage) return;
  try {
    storage.setItem(MODE_CHOICE_KEY, String(choice));
  } catch {
    // A refused write only means the choice is not remembered.
  }
}
