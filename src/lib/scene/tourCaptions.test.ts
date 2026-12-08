import { describe, expect, it } from "vitest";
import type { Neo } from "@/lib/neo/types";
import { COMPRESSED_READOUT_LINE } from "@/lib/scene/copy.mode";
import { READOUT_HEADING } from "@/lib/scene/copy.opening";
import type { ClosestNeo } from "@/lib/scene/sceneState";
import { compareNeosByMissDistanceThenId, mapNeosToSpace } from "@/lib/scene/space";
import { CLOSE_PASS_DAY, FAR_DAY } from "@/lib/scene/space.fixtures";
import { createCameraTrack, getTodayStop, type CameraTrack } from "@/lib/scene/track";
import { toTrackInput } from "@/lib/scene/trackAdapter";
import { easeTourPullback } from "@/lib/scene/trackController";
import {
  CAPTION_SAFE_BOTTOM_PX,
  closestNeoScreenPoint,
  earthDiscRadiusPx,
  liveCaptionText,
  moonRingRadiusPx,
  placePullbackCaption,
  pullbackCaptionAt,
  pullbackCaptionPlacementKind,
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

function discBox(track: CameraTrack, u: number, viewport: { width: number; height: number }): CaptionBox {
  const r = earthDiscRadiusPx(track, u, viewport.height);
  const cx = viewport.width / 2;
  const cy = viewport.height / 2;
  return { x0: cx - r, y0: cy - r, x1: cx + r, y1: cy + r };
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

      it(
        size.phone
          ? "places every caption on the bottom edge (a phone)"
          : "places each caption beside its thing, inside the frame and above Skip and Next",
        () => {
          expect(pullbackCaptionPlacementKind(size.phone)).toBe(
            size.phone ? "bottom-edge" : "beside",
          );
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
              phone: size.phone,
            });
            if (size.phone) {
              expect(placement.kind).toBe("bottom-edge");
              continue;
            }
            expect(placement.kind, `${caption.id} at ${ms} ms`).toBe("beside");
            if (placement.kind !== "beside") continue;
            const { box } = placement;
            expect(box.x0).toBeGreaterThanOrEqual(0);
            expect(box.x1).toBeLessThanOrEqual(size.viewport.width);
            expect(box.y0).toBeGreaterThanOrEqual(0);
            expect(box.y1).toBeLessThanOrEqual(size.viewport.height - CAPTION_SAFE_BOTTOM_PX);
            // A caption never covers Earth's disc.
            expect(intersects(box, discBox(track, u, size.viewport)), `${caption.id} at ${ms} ms`).toBe(false);
          }
        },
      );

      if (!size.phone) {
        it("puts each caption's box next to what it names", () => {
          const { width, height } = size.viewport;
          const cx = width / 2;
          const cy = height / 2;

          const u1 = uAt(track, 1);
          const earth = placePullbackCaption({ id: "earth", track, u: u1, viewport: size.viewport, size: CAPTION_SIZE, phone: false });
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
          const moon = placePullbackCaption({ id: "moon", track, u: um, viewport: size.viewport, size: CAPTION_SIZE, phone: false });
          expect(moon.kind).toBe("beside");
          if (moon.kind === "beside") {
            const ringX = cx + moonRingRadiusPx(track, um, height);
            const nearestEdge = Math.min(Math.abs(moon.box.x0 - ringX), Math.abs(moon.box.x1 - ringX));
            expect(nearestEdge).toBeLessThanOrEqual(40);
            expect(moon.box.y1).toBeGreaterThan(cy - 60);
            expect(moon.box.y0).toBeLessThan(cy + 20);
          }

          const ue = getTodayStop(track).trackPosition;
          const today = placePullbackCaption({ id: "today", track, u: ue, viewport: size.viewport, size: CAPTION_SIZE, phone: false });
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
        expect(start.heading).toBe(READOUT_HEADING);
        expect(start.amount).toMatch(/^[\d,.]+( million)? km · [\d,.]+ lunar distances?$/);
        const moon = pullbackDistanceLine(track, stopU(track, "moon"), false);
        expect(moon.amount).not.toBe(start.amount);
        expect(pullbackDistanceLine(track, stopU(track, "moon"), true).amount).toBe(
          COMPRESSED_READOUT_LINE,
        );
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
    expect(pullbackHasStarted(false, track, getTodayStop(track).trackPosition)).toBe(false);
    expect(pullbackHasStarted(false, track, stopU(track, "moon"))).toBe(false);
    expect(pullbackHasStarted(false, track, stopU(track, "earth"))).toBe(true);
    expect(pullbackHasStarted(true, track, getTodayStop(track).trackPosition)).toBe(true);
  });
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
