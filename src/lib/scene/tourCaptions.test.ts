import { describe, expect, it } from "vitest";
import type { Neo } from "@/lib/neo/types";
import { READOUT_HEADING } from "@/lib/scene/copy.opening";
import type { ClosestNeo } from "@/lib/scene/sceneState";
import { compareNeosByMissDistanceThenId, mapNeosToSpace } from "@/lib/scene/space";
import { CLOSE_PASS_DAY, FAR_DAY } from "@/lib/scene/space.fixtures";
import { createCameraTrack, getTodayStop, type CameraTrack } from "@/lib/scene/track";
import { toTrackInput } from "@/lib/scene/trackAdapter";
import { easeTourPullback } from "@/lib/scene/trackController";
import {
  CAPTION_SAFE_BOTTOM_PX,
  NAME_ROW_HALF_HEIGHT_PX,
  NAME_ROW_REACH_PX,
  closestNeoScreenPoint,
  earthDiscRadiusPx,
  liveCaptionText,
  moonRingRadiusPx,
  neoScreenPoints,
  placePullbackCaption,
  pullbackCaptionAt,
  pullbackDistanceLine,
  pullbackHasStarted,
  pullbackStillLines,
  type CaptionBox,
  type PullbackCaptionId,
} from "@/lib/scene/tourCaptions";

const SIZES = [
  { name: "desktop 1280x800", phone: false, viewport: { width: 1280, height: 800 } },
  { name: "phone 390x844", phone: true, viewport: { width: 390, height: 844 } },
] as const;

const DAYS = [
  {
    name: "far day",
    neos: FAR_DAY,
    closestLine: "Closest today: (fixture far 1), 105 lunar distances",
  },
  {
    name: "close-pass day",
    neos: CLOSE_PASS_DAY,
    closestLine: "Closest today: (fixture close 1), 0.3 lunar distances",
  },
] as const;

/** A caption's box as the component measures it (max width 16rem, up to two lines). */
const CAPTION_SIZE = { width: 240, height: 40 };

const PULLBACK_SEC = 12;

function trackFor(neos: readonly Neo[], viewport: { width: number; height: number }): CameraTrack {
  return createCameraTrack(toTrackInput(mapNeosToSpace(neos), viewport.width / viewport.height));
}

function closestOf(neos: readonly Neo[]): ClosestNeo | null {
  const first = [...neos].sort(compareNeosByMissDistanceThenId)[0];
  return first ? { name: first.name, lunarDistances: first.missDistanceLunar } : null;
}

function stopU(track: CameraTrack, kind: "earth" | "moon"): number {
  return track.trackStops.find((s) => s.kind === kind)!.trackPosition;
}

/** The camera's track position `sec` seconds into beat 2's pull-back (the tour's ease). */
function uAt(track: CameraTrack, sec: number): number {
  const a = stopU(track, "earth");
  const b = getTodayStop(track).trackPosition;
  return a + (b - a) * easeTourPullback(Math.min(Math.max(sec / PULLBACK_SEC, 0), 1));
}

function intersects(a: CaptionBox, b: CaptionBox): boolean {
  return a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
}

/** Whether a box covers any of Earth's drawn disc (the circle, not its bounding square). */
function coversDisc(
  box: CaptionBox,
  track: CameraTrack,
  u: number,
  viewport: { width: number; height: number },
): boolean {
  const r = earthDiscRadiusPx(track, u, viewport.height);
  const cx = viewport.width / 2;
  const cy = viewport.height / 2;
  const nx = Math.max(box.x0, Math.min(cx, box.x1));
  const ny = Math.max(box.y0, Math.min(cy, box.y1));
  return Math.hypot(nx - cx, ny - cy) < r;
}

/** From a box to a point, in px (0 inside). */
function boxToPoint(box: CaptionBox, p: { x: number; y: number }): number {
  const dx = Math.max(box.x0 - p.x, 0, p.x - box.x1);
  const dy = Math.max(box.y0 - p.y, 0, p.y - box.y1);
  return Math.hypot(dx, dy);
}

for (const day of DAYS) {
  for (const size of SIZES) {
    describe(`beat 2's captions on the ${day.name} at ${size.name}`, () => {
      const track = trackFor(day.neos, size.viewport);
      const closest = closestOf(day.neos);
      const at = (sec: number) => pullbackCaptionAt(track, uAt(track, sec), closest);

      it("shows the Earth caption near the start of the pull-back and not at its end", () => {
        expect(at(0)?.id).toBe("earth");
        expect(at(1)?.id).toBe("earth");
        expect(at(1)?.text).toBe("Earth, 12,742 km across");
        expect(at(1)?.tag).toBe("NASA");
        expect(at(PULLBACK_SEC)?.id).not.toBe("earth");
      });

      it("shows the Moon's orbit caption around the ring's distance, tagged as the opening tags it", () => {
        const caption = pullbackCaptionAt(track, stopU(track, "moon"), closest);
        expect(caption?.id).toBe("moon");
        expect(caption?.text).toBe("The Moon's orbit: 384,400 km, 1 lunar distance");
        expect(caption?.tag).toBe("NASA");
        expect(caption?.note).toBe("worked from NASA's Miss distance");
      });

      it("shows the closest NEO's caption at the end, and holds it while the beat waits", () => {
        const end = at(PULLBACK_SEC);
        expect(end?.id).toBe("today");
        expect(end?.text).toBe(day.closestLine);
        expect(end?.tag).toBe("NASA");
        expect(at(PULLBACK_SEC + 30)?.id).toBe("today");
      });

      it("never shows two captions at once, and each shows in one stretch, in order", () => {
        const runs: (PullbackCaptionId | null)[] = [];
        for (let ms = 0; ms <= PULLBACK_SEC * 1000; ms += 25) {
          const id = at(ms / 1000)?.id ?? null;
          if (runs[runs.length - 1] !== id) runs.push(id);
        }
        const shown = runs.filter((id): id is PullbackCaptionId => id !== null);
        expect(shown).toEqual(["earth", "moon", "today"]);
        // Between two captions the old one has gone before the next appears.
        expect(runs).toEqual(["earth", null, "moon", null, "today"]);
      });

      it("under reduced motion shows all three as still lines at the final frame", () => {
        const lines = pullbackStillLines(track, closest);
        expect(lines.map((line) => line.id)).toEqual(["earth", "moon", "today"]);
        expect(lines[0].text).toBe("Earth, 12,742 km across");
        expect(lines[1].text).toBe("The Moon's orbit: 384,400 km, 1 lunar distance");
        expect(lines[2].text).toMatch(/^Closest today: /);
      });

      if (!size.phone) {
        it("places each caption beside its thing, inside the frame, above Skip and Next, never over Earth's disc", () => {
          for (let ms = 0; ms <= PULLBACK_SEC * 1000; ms += 100) {
            const u = uAt(track, ms / 1000);
            const caption = pullbackCaptionAt(track, u, closest);
            if (!caption) continue;
            const placement = placePullbackCaption({
              id: caption.id,
              track,
              u,
              viewport: size.viewport,
              size: CAPTION_SIZE,
            });
            expect(placement.kind, `${caption.id} at ${ms} ms`).toBe("beside");
            if (placement.kind !== "beside") continue;
            const { box } = placement;
            expect(box.x0).toBeGreaterThanOrEqual(0);
            expect(box.x1).toBeLessThanOrEqual(size.viewport.width);
            expect(box.y0).toBeGreaterThanOrEqual(0);
            expect(box.y1).toBeLessThanOrEqual(size.viewport.height - CAPTION_SAFE_BOTTOM_PX);
            expect(coversDisc(box, track, u, size.viewport), `${caption.id} at ${ms} ms`).toBe(false);
          }
        });

        it("puts each caption's box next to what it names", () => {
          const { width, height } = size.viewport;
          const cx = width / 2;
          const cy = height / 2;

          const u1 = uAt(track, 1);
          const earth = placePullbackCaption({ id: "earth", track, u: u1, viewport: size.viewport, size: CAPTION_SIZE });
          expect(earth.kind).toBe("beside");
          if (earth.kind === "beside") {
            const r = earthDiscRadiusPx(track, u1, height);
            const gapRight = earth.box.x0 - (cx + r);
            const gapLeft = cx - r - earth.box.x1;
            expect(Math.min(Math.abs(gapRight), Math.abs(gapLeft))).toBeLessThanOrEqual(40);
            expect(earth.box.y0).toBeLessThan(cy);
            expect(earth.box.y1).toBeGreaterThan(cy - 40);
          }

          const um = stopU(track, "moon");
          const moon = placePullbackCaption({ id: "moon", track, u: um, viewport: size.viewport, size: CAPTION_SIZE });
          expect(moon.kind).toBe("beside");
          if (moon.kind === "beside") {
            const ringX = cx + moonRingRadiusPx(track, um, height);
            const nearestEdge = Math.min(Math.abs(moon.box.x0 - ringX), Math.abs(moon.box.x1 - ringX));
            expect(nearestEdge).toBeLessThanOrEqual(40);
            expect(moon.box.y1).toBeGreaterThan(cy - 60);
            expect(moon.box.y0).toBeLessThan(cy + 20);
          }

          const ue = getTodayStop(track).trackPosition;
          const today = placePullbackCaption({ id: "today", track, u: ue, viewport: size.viewport, size: CAPTION_SIZE });
          const marker = closestNeoScreenPoint(track, ue, size.viewport);
          expect(marker).not.toBeNull();
          expect(today.kind).toBe("beside");
          if (today.kind === "beside" && marker) {
            const dx = Math.max(today.box.x0 - marker.x, 0, marker.x - today.box.x1);
            const dy = Math.max(today.box.y0 - marker.y, 0, marker.y - today.box.y1);
            expect(Math.hypot(dx, dy)).toBeLessThanOrEqual(40);
          }
        });
      }

      it("counts the distance line from Earth to the view in km and lunar distances", () => {
        const start = pullbackDistanceLine(track, stopU(track, "earth"), false);
        expect(start?.heading).toBe(READOUT_HEADING);
        expect(start?.amount).toMatch(/^[\d,.]+( million)? km · [\d,.]+ lunar distances?$/);
        const moon = pullbackDistanceLine(track, stopU(track, "moon"), false);
        expect(moon?.amount).not.toBe(start?.amount);
      });

      it("draws no distance line while the picture is drawn compressed (its own label says so)", () => {
        expect(pullbackDistanceLine(track, stopU(track, "moon"), true)).toBeNull();
      });
    });
  }
}

describe("a day with no NEOs", () => {
  const track = createCameraTrack(toTrackInput(mapNeosToSpace([]), 1.6));

  it("has the Earth and Moon captions only, the Moon's to the end", () => {
    const end = getTodayStop(track).trackPosition;
    expect(pullbackCaptionAt(track, stopU(track, "earth"), null)?.id).toBe("earth");
    expect(pullbackCaptionAt(track, end, null)?.id).toBe("moon");
    expect(pullbackStillLines(track, null).map((line) => line.id)).toEqual(["earth", "moon"]);
  });
});

describe("pullbackHasStarted", () => {
  const track = trackFor(FAR_DAY, { width: 1280, height: 800 });

  it("waits for the camera to be back at Earth when beat 2 replays from farther out", () => {
    expect(pullbackHasStarted(track, getTodayStop(track).trackPosition)).toBe(false);
    expect(pullbackHasStarted(track, stopU(track, "moon"))).toBe(false);
    expect(pullbackHasStarted(track, stopU(track, "earth"))).toBe(true);
  });
});

describe("the closest NEO's caption on the close-pass day (1280x800), where two markers sit together", () => {
  const viewport = { width: 1280, height: 800 };
  const track = trackFor(CLOSE_PASS_DAY, viewport);
  const ue = getTodayStop(track).trackPosition;
  // As measured in the browser: "Closest today: (fixture close 1), 0.3 lunar distances" on two lines.
  const size = { width: 256, height: 50 };
  const points = neoScreenPoints(track, ue, viewport);
  const marker = points.find((p) => p.closest)!;
  const others = points.filter((p) => !p.closest);

  it("has the geometry this test is about: another NEO's marker within 80 px of the closest", () => {
    expect(marker).toBeDefined();
    expect(others.some((p) => Math.hypot(p.x - marker.x, p.y - marker.y) < 80)).toBe(true);
  });

  it("sits beside the closest NEO's marker, out of every other NEO's name row, nearer its own marker than any other", () => {
    const placement = placePullbackCaption({ id: "today", track, u: ue, viewport, size });
    expect(placement.kind).toBe("beside");
    if (placement.kind !== "beside") return;
    const { box } = placement;
    expect(boxToPoint(box, marker)).toBeLessThanOrEqual(40);
    for (const other of others) {
      const row: CaptionBox = {
        x0: other.x - NAME_ROW_REACH_PX,
        x1: other.x + NAME_ROW_REACH_PX,
        y0: other.y - NAME_ROW_HALF_HEIGHT_PX,
        y1: other.y + NAME_ROW_HALF_HEIGHT_PX,
      };
      expect(intersects(box, row), `in ${other.id}'s name row`).toBe(false);
      expect(boxToPoint(box, other)).toBeGreaterThan(boxToPoint(box, marker));
    }
  });
});

describe("the closest NEO's caption after a drag", () => {
  const viewport = { width: 1280, height: 800 };
  const track = trackFor(FAR_DAY, viewport);
  const ue = getTodayStop(track).trackPosition;

  it("goes to the bottom edge (the turned Scene moves its marker away)", () => {
    const before = placePullbackCaption({ id: "today", track, u: ue, viewport, size: CAPTION_SIZE });
    expect(before.kind).toBe("beside");
    const after = placePullbackCaption({ id: "today", track, u: ue, viewport, size: CAPTION_SIZE, dragged: true });
    expect(after.kind).toBe("bottom-edge");
  });

  it("leaves Earth's and the Moon's captions beside their things (a drag does not move them)", () => {
    for (const id of ["earth", "moon"] as const) {
      const u = id === "earth" ? uAt(track, 1) : stopU(track, "moon");
      const placement = placePullbackCaption({ id, track, u, viewport, size: CAPTION_SIZE, dragged: true });
      expect(placement.kind).toBe("beside");
    }
  });
});

describe("a caption never covers Earth's disc, at any size", () => {
  // Window sizes the review found the Earth caption over the disc at, and larger ones. A caption
  // 215 by 32 px, as measured for "Earth, 12,742 km across".
  const VIEWPORTS = [
    [1024, 768], [1180, 820], [800, 600], [700, 500], [740, 420], [667, 375], [640, 360],
    [1280, 800], [1280, 720], [1366, 768], [1920, 1080],
  ] as const;
  const size = { width: 215, height: 32 };

  for (const day of DAYS) {
    for (const [width, height] of VIEWPORTS) {
      it(`on the ${day.name} at ${width}x${height}`, () => {
        const viewport = { width, height };
        const track = trackFor(day.neos, viewport);
        const closest = closestOf(day.neos);
        for (let ms = 0; ms <= PULLBACK_SEC * 1000; ms += 100) {
          const u = uAt(track, ms / 1000);
          const caption = pullbackCaptionAt(track, u, closest);
          if (!caption) continue;
          const placement = placePullbackCaption({ id: caption.id, track, u, viewport, size });
          if (placement.kind === "hidden") continue;
          expect(coversDisc(placement.box, track, u, viewport), `${caption.id} at ${ms} ms`).toBe(false);
          expect(placement.box.x0).toBeGreaterThanOrEqual(0);
          expect(placement.box.x1).toBeLessThanOrEqual(width);
        }
        // The Earth caption shows at the Earth stop on a window 800 by 600 or larger; on a smaller
        // one, where the disc at the Earth stop leaves no clear place, within 2 s, once the
        // pull-back has shrunk the disc enough (measured: 1.1 to 1.7 s).
        let firstShownMs: number | null = null;
        for (let ms = 0; ms <= PULLBACK_SEC * 1000 && firstShownMs === null; ms += 50) {
          const u = uAt(track, ms / 1000);
          if (pullbackCaptionAt(track, u, closest)?.id !== "earth") break;
          if (placePullbackCaption({ id: "earth", track, u, viewport, size }).kind !== "hidden") firstShownMs = ms;
        }
        expect(firstShownMs, "the Earth caption never shows").not.toBeNull();
        expect(firstShownMs!).toBeLessThanOrEqual(width >= 800 && height >= 600 ? 0 : 2000);
      });
    }
  }
});

describe("liveCaptionText: what the polite live region holds", () => {
  const track = trackFor(FAR_DAY, { width: 1280, height: 800 });
  const closest = closestOf(FAR_DAY);

  it("holds the caption on screen with its tag and note, and the same text for as long as it shows", () => {
    const at1 = pullbackCaptionAt(track, uAt(track, 1), closest)!;
    const at2 = pullbackCaptionAt(track, uAt(track, 2), closest)!;
    expect(liveCaptionText([at1])).toBe("Earth, 12,742 km across (NASA)");
    expect(liveCaptionText([at2])).toBe(liveCaptionText([at1]));
    const moon = pullbackCaptionAt(track, stopU(track, "moon"), closest)!;
    expect(liveCaptionText([moon])).toBe(
      "The Moon's orbit: 384,400 km, 1 lunar distance (NASA, worked from NASA's Miss distance)",
    );
    expect(liveCaptionText([])).toBe("");
  });

  it("reads reduced motion's still lines together, once", () => {
    const text = liveCaptionText(pullbackStillLines(track, closest));
    expect(text).toBe(
      "Earth, 12,742 km across (NASA) The Moon's orbit: 384,400 km, 1 lunar distance (NASA, worked from NASA's Miss distance) Closest today: (fixture far 1), 105 lunar distances (NASA)",
    );
  });
});
