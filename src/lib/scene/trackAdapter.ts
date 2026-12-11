/**
 * The adapter between the space module and the track module. Pure.
 *
 * `mapNeosToSpace` (ticket 01) says where each NEO is and how big it is, in
 * Earth radii; `createCameraTrack` (ticket 02) wants those as `TrackInput`.
 * The distance passed on is the position distance in the layout the Scene is
 * drawing, so the track frames what is on screen.
 */
import type { NeoSpaceValue } from "@/lib/scene/space";
import type { TrackInput } from "@/lib/scene/track";

/** Nearest first, ties by id, whatever order `space` arrives in. */
export function toTrackInput(
  space: readonly NeoSpaceValue[],
  aspect: number,
): TrackInput {
  const ordered = [...space].sort((a, b) => {
    if (a.distance !== b.distance) return a.distance - b.distance;
    if (a.id < b.id) return -1;
    if (a.id > b.id) return 1;
    return 0;
  });
  return {
    aspect,
    neos: ordered.map((value) => ({
      id: value.id,
      name: value.name,
      distance: value.distance,
      radius: value.radius,
      direction: value.invented.direction,
    })),
  };
}
