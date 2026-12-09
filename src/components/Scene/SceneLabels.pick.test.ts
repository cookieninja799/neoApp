import { describe, expect, it } from "vitest";
import { FAR_DAY } from "@/lib/scene/space.fixtures";
import { scenePicks } from "@/lib/scene/scenePicks";
import { neoClickHandler } from "@/components/Scene/NeoObject";
import { readReveal } from "@/components/Scene/SceneLabels";

/**
 * The pill a tap shows, through the code the components run: the Scene's click handler records
 * its pick, and the label layer's frame read (`readReveal`) names that NEO.
 */
function layer(pendingTap: unknown = null, tapped: string | null = null) {
  return {
    labels: [],
    pointer: {
      hoverAt: null,
      pillHover: null,
      down: null,
      pendingTap,
      tapped,
      pickSeen: scenePicks.last(),
      linger: null,
    },
  } as unknown as Parameters<typeof readReveal>[0];
}

function click(pointerType: string | undefined) {
  return { stopPropagation() {}, nativeEvent: { pointerType } as unknown as MouseEvent };
}

describe("a tap on a NEO, through the Scene's click and the label layer's frame", () => {
  const [a, b] = FAR_DAY;

  it("the Scene's click records its pick and selects; the next frame names that NEO", () => {
    const l = layer({ onScene: true, at: { x: 10, y: 10 } });
    const selected: string[] = [];
    neoClickHandler(b, (neo) => selected.push(neo.id))(click("touch"));
    expect(selected).toEqual([b.id]);
    expect(readReveal(l, []).tapped).toBe(b.id);
  });

  it("a drifted tap (none for the label layer) still names the NEO whose panel opened", () => {
    const l = layer(null, a.id);
    neoClickHandler(b, () => {})(click("touch"));
    expect(readReveal(l, []).tapped).toBe(b.id);
  });

  it("a click with no pointer type after a finger's press is still a tap", () => {
    const l = layer(null, null);
    scenePicks.noteDown("touch");
    neoClickHandler(a, () => {})(click(""));
    expect(readReveal(l, []).tapped).toBe(a.id);
  });

  it("a mouse click, or a selection with no pick (a key), leaves what is tapped alone", () => {
    const l = layer(null, null);
    scenePicks.noteDown("mouse");
    neoClickHandler(a, () => {})(click("mouse"));
    expect(readReveal(l, []).tapped).toBeNull();
    // No pick at all: nothing changes.
    expect(readReveal(layer(null, a.id), []).tapped).toBe(a.id);
  });
});
