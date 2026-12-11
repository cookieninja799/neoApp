/**
 * Keeping keyboard focus inside a container (the NEO panel's phone sheet, scene-rebuild 12).
 *
 * Pure: the caller lists the container's focusable elements in order and says which one has
 * focus (-1 when focus is outside it or on the container itself).
 */

/**
 * Where Tab (or Shift+Tab) must send focus to stay inside: the index of the focusable to focus,
 * or null when the browser's own move already stays inside (or there is nothing to focus).
 */
export function containedTabTarget(
  count: number,
  activeIndex: number,
  shiftKey: boolean,
): number | null {
  if (count <= 0) return null;
  const first = 0;
  const last = count - 1;
  if (activeIndex < 0) return shiftKey ? last : first;
  if (!shiftKey && activeIndex === last) return first;
  if (shiftKey && activeIndex === first) return last;
  return null;
}
