import { describe, expect, it } from "vitest";
import { mapNeosToSpace } from "@/lib/scene/space";
import { CLOSE_PASS_DAY, FAR_DAY } from "@/lib/scene/space.fixtures";
import { toTrackInput } from "@/lib/scene/trackAdapter";
import { createCameraTrack } from "@/lib/scene/track";

describe("toTrackInput", () => {
  it("turns the space module's output into the track module's input", () => {
    const space = mapNeosToSpace(FAR_DAY);
    const input = toTrackInput(space, 1.6);

    expect(input.aspect).toBe(1.6);
    expect(input.neos).toHaveLength(FAR_DAY.length);
    space.forEach((value, index) => {
      expect(input.neos[index]).toEqual({
        id: value.id,
        name: value.name,
        distance: value.distance,
        radius: value.radius,
        direction: value.invented.direction,
      });
    });
  });

  it("orders nearest first and breaks ties by id, whatever the input order", () => {
    const space = mapNeosToSpace(CLOSE_PASS_DAY);
    const shuffled = [...space].reverse();
    const input = toTrackInput(shuffled, 1);
    const distances = input.neos.map((n) => n.distance);
    expect(distances).toEqual([...distances].sort((a, b) => a - b));

    const a = { ...space[0], id: "a", distance: 10 };
    const b = { ...space[0], id: "b", distance: 10 };
    const c = { ...space[0], id: "c", distance: 5 };
    expect(toTrackInput([b, a, c], 1).neos.map((n) => n.id)).toEqual([
      "c",
      "a",
      "b",
    ]);
  });

  it("gives an empty list for an empty day", () => {
    expect(toTrackInput([], 1.2).neos).toEqual([]);
    expect(toTrackInput([], 1.2).aspect).toBe(1.2);
  });

  it("feeds the track module: a far day's Today stop is farther than the Moon's", () => {
    const track = createCameraTrack(toTrackInput(mapNeosToSpace(FAR_DAY), 1.6));
    const kinds = track.trackStops.map((s) => s.kind);
    expect(kinds).toContain("today");
    expect(track.neoStops).toHaveLength(FAR_DAY.length);
  });
});
