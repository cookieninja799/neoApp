import { describe, expect, it } from "vitest";
import { scenePicks } from "@/lib/scene/scenePicks";

describe("scenePicks: the Scene's picks on NEOs, as the label layer reads them", () => {
  it("a pick is read once, newest first, by its sequence number", () => {
    const before = scenePicks.last();
    expect(scenePicks.since(before)).toBeNull();
    scenePicks.record("neo-a", "touch");
    const pick = scenePicks.since(before);
    expect(pick).toMatchObject({ id: "neo-a", touch: true });
    expect(scenePicks.since(pick!.seq)).toBeNull();
  });

  it("a click with no pointer type (iOS Safari before 18.2) takes the last press's type: a finger is still a tap", () => {
    scenePicks.noteDown("touch");
    const seen = scenePicks.last();
    scenePicks.record("neo-b", "");
    expect(scenePicks.since(seen)).toMatchObject({ id: "neo-b", touch: true });
    scenePicks.record("neo-c", undefined);
    expect(scenePicks.since(seen + 1)).toMatchObject({ id: "neo-c", touch: true });
    // A press by a mouse, then a click with no type: not a tap.
    scenePicks.noteDown("mouse");
    scenePicks.record("neo-d", "");
    expect(scenePicks.since(scenePicks.last() - 1)).toMatchObject({ id: "neo-d", touch: false });
    // A click that says its type is believed.
    scenePicks.noteDown("touch");
    scenePicks.record("neo-e", "mouse");
    expect(scenePicks.since(scenePicks.last() - 1)).toMatchObject({ id: "neo-e", touch: false });
  });
});
