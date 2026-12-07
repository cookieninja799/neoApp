import { describe, expect, it } from "vitest";
import {
  EARTH_LABEL_MIN_CAMERA_DISTANCE,
  MOON_LABEL_MAX_CAMERA_DISTANCE,
  MOON_LABEL_MIN_CAMERA_DISTANCE,
  NEO_LABEL_MAX_EARTH_SHARE,
  NEO_LABEL_REVEAL_FRACTION,
  compareLabelPriority,
  earthShareOfView,
  ringCaptionGivesWay,
  layoutLabels,
  showEarthLabel,
  showMoonLabel,
  showNeoLabel,
  type LabelInput,
  type LabelLayout,
  type LabelRect,
  type ShownLabel,
} from "@/lib/scene/labelLayout";
import { mapNeosToSpace } from "@/lib/scene/space";
import { CLOSE_PASS_DAY, FAR_DAY } from "@/lib/scene/space.fixtures";
import { createCameraTrack, getTodayStop } from "@/lib/scene/track";
import { toTrackInput } from "@/lib/scene/trackAdapter";

const VIEWPORT = { width: 1280, height: 800 };
const PHONE = { width: 390, height: 844 };

function label(
  id: string,
  x: number,
  y: number,
  extra: Partial<LabelInput> = {},
): LabelInput {
  return {
    id,
    anchor: { x, y },
    width: 150,
    height: 22,
    selected: false,
    closest: false,
    hazardous: false,
    missDistanceLunar: 10,
    ...extra,
  };
}

/** A dozen anchors within 40 px of one another, near the middle of the view. */
function crowded(center = { x: 640, y: 400 }): LabelInput[] {
  const labels: LabelInput[] = [];
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const r = 6 + (i % 3) * 6;
    labels.push(
      label(`neo-${i}`, center.x + Math.cos(angle) * r, center.y + Math.sin(angle) * r, {
        missDistanceLunar: 2 + i * 0.7,
        closest: i === 0,
        selected: i === 7,
        hazardous: i === 4 || i === 9,
        width: 120 + (i % 4) * 20,
      }),
    );
  }
  return labels;
}

function shown(layout: LabelLayout): ShownLabel[] {
  return [...layout.values()].filter((p): p is ShownLabel => p.shown);
}

function overlaps(a: LabelRect, b: LabelRect): boolean {
  return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
}

function inside(rect: LabelRect, viewport: { width: number; height: number }): boolean {
  return rect.x0 >= 0 && rect.y0 >= 0 && rect.x1 <= viewport.width && rect.y1 <= viewport.height;
}

describe("layoutLabels", () => {
  it("on a crowded input, no two shown labels overlap and every one stays in the viewport", () => {
    for (const viewport of [VIEWPORT, PHONE]) {
      const center = { x: viewport.width / 2, y: viewport.height / 2 };
      const layout = layoutLabels({ labels: crowded(center), viewport });
      const placed = shown(layout);
      expect(placed.length).toBeGreaterThan(1);
      for (const a of placed) {
        expect(inside(a.rect, viewport)).toBe(true);
        for (const b of placed) {
          if (a !== b) expect(overlaps(a.rect, b.rect)).toBe(false);
        }
      }
    }
  });

  it("keeps shown labels clear of the Earth and Moon labels", () => {
    const obstacles: LabelRect[] = [
      { x0: 600, y0: 380, x1: 700, y1: 402 },
      { x0: 560, y0: 420, x1: 640, y1: 442 },
    ];
    const layout = layoutLabels({ labels: crowded(), viewport: VIEWPORT, obstacles });
    for (const placed of shown(layout)) {
      for (const obstacle of obstacles) {
        expect(overlaps(placed.rect, obstacle)).toBe(false);
      }
    }
  });

  it("keeps off the page's panels; the closest gives up a panel before the Moon's label, and hidden ones are still counted", () => {
    // Panels above and below a band the anchors sit in; the Moon's label fills the band around them.
    const panels: LabelRect[] = [
      { x0: 0, y0: 0, x1: 1280, y1: 230 },
      { x0: 0, y0: 272, x1: 1280, y1: 800 },
    ];
    const moon: LabelRect = { x0: 440, y0: 232, x1: 840, y1: 270 };
    const labels = crowded({ x: 640, y: 250 });
    const layout = layoutLabels({ labels, viewport: VIEWPORT, obstacles: [moon], panels, nearbyWidth: 60 });
    const placed = shown(layout);
    expect(layout.get("neo-0")?.shown).toBe(true);
    for (const p of placed) {
      expect(overlaps(p.rect, moon)).toBe(false);
      if (!p.id.match(/^neo-(0|7)$/)) for (const panel of panels) expect(overlaps(p.rect, panel)).toBe(false);
    }
    const hidden = [...layout.values()].filter((p) => !p.shown);
    expect(placed.reduce((sum, p) => sum + p.nearby, 0)).toBe(hidden.length);
  });

  it("gives no label to a NEO under a panel, even the closest, so a NEO in view keeps its own", () => {
    const panels: LabelRect[] = [{ x0: 0, y0: 500, x1: 1280, y1: 800 }];
    const layout = layoutLabels({
      labels: [
        label("under", 640, 600, { closest: true, missDistanceLunar: 1 }),
        label("seen", 900, 200, { missDistanceLunar: 5 }),
      ],
      viewport: VIEWPORT,
      panels,
      nearbyWidth: 60,
    });
    expect(layout.get("under")).toEqual({ id: "under", shown: false, countedBy: null });
    const seen = layout.get("seen");
    expect(seen?.shown).toBe(true);
  });

  it("always shows the closest and the selected label", () => {
    const layout = layoutLabels({ labels: crowded(), viewport: VIEWPORT });
    expect(layout.get("neo-0")?.shown).toBe(true);
    expect(layout.get("neo-7")?.shown).toBe(true);
    // Also near an edge, where only some sides fit.
    const edge = crowded({ x: 1270, y: 10 });
    const atEdge = layoutLabels({ labels: edge, viewport: VIEWPORT });
    expect(atEdge.get("neo-0")?.shown).toBe(true);
    expect(atEdge.get("neo-7")?.shown).toBe(true);
    for (const placed of shown(atEdge)) {
      expect(inside(placed.rect, VIEWPORT)).toBe(true);
    }
  });

  it("gives the same output for the same input, whatever the input order", () => {
    const input = crowded();
    const a = layoutLabels({ labels: input, viewport: VIEWPORT });
    const b = layoutLabels({ labels: input, viewport: VIEWPORT });
    const c = layoutLabels({ labels: [...input].reverse(), viewport: VIEWPORT });
    expect([...b.entries()]).toEqual([...a.entries()]);
    expect(new Map(c)).toEqual(new Map(a));
  });

  it("keeps each label's side after a small move of every anchor", () => {
    const input = crowded();
    const first = layoutLabels({ labels: input, viewport: VIEWPORT });
    const moved = input.map((l) => ({
      ...l,
      anchor: { x: l.anchor.x + 3, y: l.anchor.y - 2 },
    }));
    const second = layoutLabels({ labels: moved, viewport: VIEWPORT, previous: first });
    for (const [id, before] of first) {
      const after = second.get(id);
      expect(after?.shown).toBe(before.shown);
      if (before.shown && after?.shown) {
        expect(after.side).toBe(before.side);
        expect(after.leader).toBe(before.leader);
      }
    }
  });

  it("moves a label to another side when its own no longer fits", () => {
    const first = layoutLabels({ labels: [label("a", 640, 400)], viewport: VIEWPORT });
    const a = first.get("a");
    expect(a?.shown && a.side).toBe("right");
    const second = layoutLabels({
      labels: [label("a", 1250, 400)],
      viewport: VIEWPORT,
      previous: first,
    });
    const b = second.get("a");
    expect(b?.shown && b.side).not.toBe("right");
  });

  it("the +N nearby count equals the number hidden near it", () => {
    const layout = layoutLabels({ labels: crowded(), viewport: VIEWPORT });
    const hidden = [...layout.values()].filter((p) => !p.shown);
    expect(hidden.length).toBeGreaterThan(0);
    for (const placed of shown(layout)) {
      const near = hidden.filter((p) => !p.shown && p.countedBy === placed.id);
      expect(placed.nearby).toBe(near.length);
    }
    const counted = shown(layout).reduce((sum, p) => sum + p.nearby, 0);
    expect(counted).toBe(hidden.length);
  });

  it("a label with a +N count has room for it and still overlaps nothing", () => {
    const nearbyWidth = 70;
    const layout = layoutLabels({ labels: crowded(), viewport: VIEWPORT, nearbyWidth });
    const input = new Map(crowded().map((l) => [l.id, l]));
    const placed = shown(layout);
    for (const p of placed) {
      const base = input.get(p.id)!.width;
      const width = p.rect.x1 - p.rect.x0;
      expect(width).toBe(p.nearby > 0 ? base + nearbyWidth : base);
      for (const q of placed) {
        if (p !== q) expect(overlaps(p.rect, q.rect)).toBe(false);
      }
    }
  });

  it("shows no label for an anchor outside the viewport, and counts it nowhere", () => {
    const layout = layoutLabels({
      labels: [label("in", 640, 400), label("out", -50, 400)],
      viewport: VIEWPORT,
    });
    expect(layout.get("out")).toEqual({ id: "out", shown: false, countedBy: null });
    const inLabel = layout.get("in");
    expect(inLabel?.shown && inLabel.nearby).toBe(0);
  });

  it("a label moved away from its anchor carries a leader line", () => {
    const layout = layoutLabels({ labels: crowded(), viewport: VIEWPORT });
    const placed = shown(layout);
    for (const p of placed) {
      const anchor = crowded().find((l) => l.id === p.id)!.anchor;
      const gapX = Math.max(p.rect.x0 - anchor.x, anchor.x - p.rect.x1, 0);
      const gapY = Math.max(p.rect.y0 - anchor.y, anchor.y - p.rect.y1, 0);
      if (Math.max(gapX, gapY) > 16) expect(p.leader).toBe(true);
    }
  });
});

describe("ringCaptionGivesWay", () => {
  // The Moon stop at 1280 by 800 (desktop-close-5-moon-stop.png): the 1 lunar
  // distance ring's caption sits on the ring's far side, where the Moon's label is.
  const ringCaption: LabelRect = { x0: 538, y0: 294, x1: 742, y1: 316 };
  const moonLabel: LabelRect = { x0: 560, y0: 298, x1: 700, y1: 316 };
  const earthLabel: LabelRect = { x0: 600, y0: 410, x1: 680, y1: 428 };

  it("fades a ring caption that covers the Moon's or Earth's label", () => {
    expect(ringCaptionGivesWay(ringCaption, [moonLabel])).toBe(true);
    expect(ringCaptionGivesWay(ringCaption, [earthLabel, moonLabel])).toBe(true);
    expect(ringCaptionGivesWay({ x0: 560, y0: 400, x1: 700, y1: 422 }, [earthLabel])).toBe(true);
  });

  it("keeps a ring caption that is clear of every label", () => {
    expect(ringCaptionGivesWay(ringCaption, [earthLabel])).toBe(false);
    expect(ringCaptionGivesWay(ringCaption, [])).toBe(false);
  });
});

describe("compareLabelPriority", () => {
  it("orders the selected, the closest, Potentially hazardous, then Miss distance, then id", () => {
    const labels = [
      label("z-far", 0, 0, { missDistanceLunar: 50 }),
      label("b-tie", 0, 0, { missDistanceLunar: 20 }),
      label("a-tie", 0, 0, { missDistanceLunar: 20 }),
      label("pha", 0, 0, { missDistanceLunar: 40, hazardous: true }),
      label("closest", 0, 0, { missDistanceLunar: 1, closest: true }),
      label("selected", 0, 0, { missDistanceLunar: 60, selected: true }),
    ];
    const ids = [...labels].sort(compareLabelPriority).map((l) => l.id);
    expect(ids).toEqual(["selected", "closest", "pha", "a-tie", "b-tie", "z-far"]);
  });
});

describe("the reveal rule", () => {
  it("names its numbers", () => {
    expect(NEO_LABEL_MAX_EARTH_SHARE).toBe(0.2);
    expect(NEO_LABEL_REVEAL_FRACTION).toBe(0.45);
    expect(EARTH_LABEL_MIN_CAMERA_DISTANCE).toBe(45);
    expect(MOON_LABEL_MIN_CAMERA_DISTANCE).toBe(18);
    expect(MOON_LABEL_MAX_CAMERA_DISTANCE).toBe(1800);
  });

  it("the Earth-share floor is the prototype's 12 Earth radii at 1280 by 800", () => {
    expect(earthShareOfView(12, 45, VIEWPORT)).toBeCloseTo(0.2, 1);
    expect(earthShareOfView(11, 45, VIEWPORT)).toBeGreaterThan(NEO_LABEL_MAX_EARTH_SHARE);
    expect(earthShareOfView(13, 45, VIEWPORT)).toBeLessThan(NEO_LABEL_MAX_EARTH_SHARE);
  });

  it("shows a NEO's label from 0.45 times its distance, never while Earth fills the view", () => {
    const far = 0.05;
    expect(showNeoLabel({ cameraDistance: 100, neoDistance: 1000, earthShare: far })).toBe(false);
    expect(showNeoLabel({ cameraDistance: 449, neoDistance: 1000, earthShare: far })).toBe(false);
    expect(showNeoLabel({ cameraDistance: 450, neoDistance: 1000, earthShare: far })).toBe(true);
    expect(showNeoLabel({ cameraDistance: 5000, neoDistance: 1000, earthShare: far })).toBe(true);
    expect(showNeoLabel({ cameraDistance: 12, neoDistance: 10, earthShare: 0.4 })).toBe(false);
  });

  for (const [dayName, day] of [
    ["far", FAR_DAY],
    ["close-pass", CLOSE_PASS_DAY],
  ] as const) {
    for (const [viewName, viewport] of [
      ["desktop", VIEWPORT],
      ["phone", PHONE],
    ] as const) {
      const space = mapNeosToSpace(day);
      const track = createCameraTrack(
        toTrackInput(space, viewport.width / viewport.height),
      );
      const earth = track.trackStops.find((stop) => stop.kind === "earth")!;
      const today = getTodayStop(track);

      const at = (cameraDistance: number, neoDistance: number) =>
        showNeoLabel({
          cameraDistance,
          neoDistance,
          earthShare: earthShareOfView(cameraDistance, track.fovDeg, viewport),
        });

      it(`no NEO label at the Earth stop (${dayName} day, ${viewName})`, () => {
        for (const neo of space) {
          expect(at(earth.distance, neo.distance)).toBe(false);
        }
        expect(showEarthLabel(earth.distance)).toBe(false);
      });

      it(`every NEO label at the Today stop (${dayName} day, ${viewName})`, () => {
        for (const neo of space) {
          expect(at(today.distance, neo.distance)).toBe(true);
        }
      });
    }
  }

  it("shows Earth's label once Earth no longer fills the view, and the Moon's between 18 and 1,800 Earth radii", () => {
    expect(showEarthLabel(40)).toBe(false);
    expect(showEarthLabel(46)).toBe(true);
    expect(showMoonLabel(10)).toBe(false);
    expect(showMoonLabel(60)).toBe(true);
    expect(showMoonLabel(1799)).toBe(true);
    expect(showMoonLabel(2000)).toBe(false);
  });
});
