/** A NEO under a tap, with where its centre is drawn on screen (CSS pixels). */
export interface ScreenCandidate<T> {
  readonly item: T;
  readonly x: number;
  readonly y: number;
}

/**
 * The candidate drawn nearest the tap point. Every NEO's tap area is at least 24 px across, so on
 * a phone two NEOs drawn a few pixels apart share one area; the ray hits the one nearer the camera
 * first, which alone would make the other unreachable by tap. Choosing by drawn distance makes the
 * tap reach the NEO on the finger's side. Ties keep the first candidate (the ray's order).
 */
export function nearestOnScreen<T>(
  candidates: readonly ScreenCandidate<T>[],
  at: { readonly x: number; readonly y: number },
): T | null {
  let best: T | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const c of candidates) {
    const d = Math.hypot(c.x - at.x, c.y - at.y);
    if (!Number.isFinite(d)) continue;
    if (d < bestDistance) {
      best = c.item;
      bestDistance = d;
    }
  }
  return best;
}
