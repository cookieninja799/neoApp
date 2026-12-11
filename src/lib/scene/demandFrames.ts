/**
 * Frames on demand (scene-rebuild 12). Under reduced motion the Scene's canvas
 * runs `frameloop="demand"`: it draws only when asked. The visitor's drag asks
 * through `OrbitControls`, and a prop change through React; this asks for a
 * frame whenever one of the Scene's stores (track position, NEO view, distance
 * mode, the light ruler, the tour) changes, so a slider, key or tap still
 * shows at once.
 *
 * Pure: no `three`, no DOM, no React.
 */

/** Anything with the stores' `subscribe(listener) => unsubscribe` shape. */
export interface FrameSource {
  subscribe(listener: () => void): () => void;
}

/**
 * Calls `invalidate` once now and again on every change of any source.
 * Returns a function that stops listening to all of them.
 */
export function subscribeDemandFrames(
  sources: readonly FrameSource[],
  invalidate: () => void,
): () => void {
  const listener = () => {
    invalidate();
  };
  const unsubscribes = sources.map((source) => source.subscribe(listener));
  invalidate();
  return () => {
    for (const unsubscribe of unsubscribes) unsubscribe();
  };
}
