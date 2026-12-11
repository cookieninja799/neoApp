import * as THREE from "three";
import { describe, expect, it } from "vitest";
import type { Neo } from "@/lib/neo/types";
import { effectiveLayout } from "@/lib/scene/compressedFit";
import { distanceAtTrackPosition } from "@/lib/scene/readout";
import { READOUT_HEADING } from "@/lib/scene/copy.opening";
import type { ClosestNeo } from "@/lib/scene/sceneState";
import { compareNeosByMissDistanceThenId, mapNeosToSpace } from "@/lib/scene/space";
import { CLOSE_PASS_DAY, FAR_DAY } from "@/lib/scene/space.fixtures";
import { createCameraTrack, elevationAtTrackPosition, getTodayStop, type CameraTrack } from "@/lib/scene/track";
import { toTrackInput } from "@/lib/scene/trackAdapter";
import { easeTourPullback } from "@/lib/scene/trackController";
import {
  CAPTION_SAFE_BOTTOM_PX,
  ARRIVAL_ROW_PX,
  NAME_ROW_HALF_HEIGHT_PX,
  NAME_ROW_REACH_PX,
  TRACK_VIEW,
  earthDiscRadiusPx,
  lightBeatCaption,
  lightClockLine,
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

/**
 * A camera as the Scene's (three.js's own `lookAt` and `project`, not the module's projection):
 * at the track's distance and elevation at `u`, turned by `view`, looking at Earth's center.
 */
function threeCamera(
  track: CameraTrack,
  u: number,
  view: { azimuth: number; elevationOffset: number },
  viewport: { width: number; height: number },
): THREE.PerspectiveCamera {
  const d = distanceAtTrackPosition(track, u);
  const e = elevationAtTrackPosition(track, u) + view.elevationOffset;
  const cam = new THREE.PerspectiveCamera(track.fovDeg, viewport.width / viewport.height, 1e-6, 1e12);
  cam.position.set(d * Math.cos(e) * Math.sin(view.azimuth), d * Math.sin(e), d * Math.cos(e) * Math.cos(view.azimuth));
  cam.up.set(0, 1, 0);
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld();
  return cam;
}

function toScreen(p: THREE.Vector3, cam: THREE.PerspectiveCamera, viewport: { width: number; height: number }) {
  const v = p.clone().project(cam);
  return { x: ((v.x + 1) / 2) * viewport.width, y: ((1 - v.y) / 2) * viewport.height };
}

/** The closest NEO's marker on screen, by three.js. */
function markerByThree(
  track: CameraTrack,
  u: number,
  view: { azimuth: number; elevationOffset: number },
  viewport: { width: number; height: number },
): { x: number; y: number } {
  const stop = [...track.neoStops].sort((a, b) => a.neoDistance - b.neoDistance)[0];
  const c = stop.neoCenter;
  return toScreen(new THREE.Vector3(c.x, c.y, c.z), threeCamera(track, u, view, viewport), viewport);
}

/** From a box to the nearest point of the Moon's ring on screen, by three.js (unturned). */
function boxToRing(box: CaptionBox, track: CameraTrack, u: number, viewport: { width: number; height: number }): number {
  const cam = threeCamera(track, u, TRACK_VIEW, viewport);
  let best = Infinity;
  for (let i = 0; i < 360; i += 1) {
    const t = (i / 360) * Math.PI * 2;
    const r = track.moonOrbitRadius;
    best = Math.min(best, boxToPoint(box, toScreen(new THREE.Vector3(r * Math.cos(t), 0, r * Math.sin(t)), cam, viewport)));
  }
  return best;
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
              view: TRACK_VIEW,
              distanceMode: 0,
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
          const earth = placePullbackCaption({ id: "earth", track, u: u1, viewport: size.viewport, size: CAPTION_SIZE, view: TRACK_VIEW, distanceMode: 0 });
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
          const moon = placePullbackCaption({ id: "moon", track, u: um, viewport: size.viewport, size: CAPTION_SIZE, view: TRACK_VIEW, distanceMode: 0 });
          expect(moon.kind).toBe("beside");
          if (moon.kind === "beside") {
            // Somewhere round the ring, within 40 px (which place: "keeps one place" below).
            expect(boxToRing(moon.box, track, um, size.viewport)).toBeLessThanOrEqual(40);
          }

          const ue = getTodayStop(track).trackPosition;
          const today = placePullbackCaption({ id: "today", track, u: ue, viewport: size.viewport, size: CAPTION_SIZE, view: TRACK_VIEW, distanceMode: 0 });
          const marker = neoScreenPoints(track, ue, size.viewport).find((p) => p.closest) ?? null;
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
    const placement = placePullbackCaption({ id: "today", track, u: ue, viewport, size, view: TRACK_VIEW, distanceMode: 0 });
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

describe("the closest NEO's caption with the Scene turned (a drag, before the beat or during it)", () => {
  const viewport = { width: 1280, height: 800 };
  // Skip and Next sit on the bottom edge: 16 px up, 44 px tall.
  const BUTTONS_TOP = viewport.height - 16 - 44;
  // Turned as the runtime check's drag leaves it (azimuth about -2.3 rad), and a little higher.
  const TURNED = { azimuth: -2.3, elevationOffset: 0.1 };
  type View = typeof TURNED | typeof TRACK_VIEW;

  /** Over the caption's stretch (12 s of the pull-back and 2 s after), with `viewAt(ms)`. */
  function run(day: (typeof DAYS)[number], viewAt: (ms: number) => View) {
    const track = trackFor(day.neos, viewport);
    const closest = closestOf(day.neos);
    const frames: { ms: number; kind: string; box: CaptionBox | null; near: number | null; trackNear: number | null }[] = [];
    for (let ms = 0; ms <= PULLBACK_SEC * 1000 + 2000; ms += 100) {
      const u = uAt(track, ms / 1000);
      if (pullbackCaptionAt(track, u, closest)?.id !== "today") continue;
      const view = viewAt(ms);
      const placement = placePullbackCaption({ id: "today", track, u, viewport, size: CAPTION_SIZE, view, distanceMode: 0 });
      const marker = markerByThree(track, u, view, viewport);
      const unturned = markerByThree(track, u, TRACK_VIEW, viewport);
      frames.push({
        ms,
        kind: placement.kind,
        box: placement.kind === "hidden" ? null : placement.box,
        near: placement.kind === "beside" ? boxToPoint(placement.box, marker) : null,
        trackNear: placement.kind === "beside" ? boxToPoint(placement.box, unturned) : null,
      });
    }
    return frames;
  }

  it("projects each marker where three.js draws it, turned or not (checked independently)", () => {
    let compared = 0;
    for (const day of DAYS) {
      const track = trackFor(day.neos, viewport);
      for (const view of [TRACK_VIEW, TURNED, { azimuth: Math.PI / 2, elevationOffset: -0.1 }]) {
        for (const sec of [6, 10, 12]) {
          const u = uAt(track, sec);
          const ours = neoScreenPoints(track, u, viewport, view).find((p) => p.closest);
          if (!ours) continue;
          compared += 1;
          const theirs = markerByThree(track, u, view, viewport);
          expect(Math.hypot(ours.x - theirs.x, ours.y - theirs.y), `${day.name} ${sec} s`).toBeLessThan(0.5);
        }
      }
    }
    expect(compared).toBeGreaterThanOrEqual(12);
  });

  it("on the far day, turned before the beat: beside the marker where it is drawn in every frame, not where the unturned pose puts it", () => {
    const frames = run(DAYS[0], () => TURNED);
    expect(frames.length).toBeGreaterThan(0);
    for (const f of frames) {
      expect(f.kind, `${f.ms} ms`).toBe("beside");
      expect(f.near!, `${f.ms} ms`).toBeLessThanOrEqual(40);
    }
    expect(Math.max(...frames.map((f) => f.trackNear!))).toBeGreaterThan(40);
  });

  it("on the close-pass day, turned before the beat: one kind of place, and beside only within 40 px of the marker where it is drawn", () => {
    const frames = run(DAYS[1], () => TURNED);
    expect(new Set(frames.map((f) => f.kind)).size).toBe(1);
    for (const f of frames) {
      expect(["beside", "bottom-edge"]).toContain(f.kind);
      if (f.kind === "beside") expect(f.near!, `${f.ms} ms`).toBeLessThanOrEqual(40);
    }
  });

  it("on the far day, turned during the beat: beside the marker where it is drawn, before and after the turn", () => {
    const frames = run(DAYS[0], (ms) => (ms < 11_000 ? TRACK_VIEW : TURNED));
    expect(frames.some((f) => f.ms < 11_000)).toBe(true);
    expect(frames.some((f) => f.ms >= 11_000)).toBe(true);
    for (const f of frames) {
      expect(f.kind, `${f.ms} ms`).toBe("beside");
      expect(f.near!, `${f.ms} ms`).toBeLessThanOrEqual(40);
    }
  });

  it("on the close-pass day, turned during the beat: before the turn as unturned, after it beside only within 40 px of the marker where it is drawn", () => {
    const frames = run(DAYS[1], (ms) => (ms < 11_000 ? TRACK_VIEW : TURNED));
    const unturned = run(DAYS[1], () => TRACK_VIEW);
    const before = frames.filter((f) => f.ms < 11_000);
    const after = frames.filter((f) => f.ms >= 11_000);
    expect(before.length).toBeGreaterThan(0);
    expect(after.length).toBeGreaterThan(0);
    // Before the turn, exactly where the unturned play puts it.
    expect(before).toEqual(unturned.filter((f) => f.ms < 11_000));
    // After it: one kind of place, and beside only where the turned marker is drawn.
    expect(new Set(after.map((f) => f.kind)).size).toBe(1);
    for (const f of after) {
      expect(["beside", "bottom-edge"], `${f.ms} ms`).toContain(f.kind);
      if (f.kind === "beside") expect(f.near!, `${f.ms} ms`).toBeLessThanOrEqual(40);
    }
  });

  it("on the close-pass day, a replay after a turn: placed from the turned view, not as the first play", () => {
    const first = run(DAYS[1], () => TRACK_VIEW);
    const replay = run(DAYS[1], () => TURNED);
    expect(replay.map((f) => f.ms)).toEqual(first.map((f) => f.ms));
    // The first play is beside the unturned marker throughout.
    for (const f of first) expect(f.kind, `first play ${f.ms} ms`).toBe("beside");
    // The replay: one kind; beside only within 40 px of the turned marker; and not the first
    // play's places (the turn moved the marker, or no place beside it is clear).
    expect(new Set(replay.map((f) => f.kind)).size).toBe(1);
    for (const [i, f] of replay.entries()) {
      if (f.kind === "beside") {
        expect(f.near!, `${f.ms} ms`).toBeLessThanOrEqual(40);
        expect(Math.hypot(f.box!.x0 - first[i].box!.x0, f.box!.y0 - first[i].box!.y0), `${f.ms} ms`).toBeGreaterThan(40);
      } else {
        expect(f.kind, `${f.ms} ms`).toBe("bottom-edge");
      }
    }
  });

  it("on the far day, a replay after a turn: unlike the first play, beside the turned marker", () => {
    // The first play, unturned; the replay starts with the camera as the visitor left it.
    const first = run(DAYS[0], () => TRACK_VIEW);
    const replay = run(DAYS[0], () => TURNED);
    expect(replay.map((f) => f.ms)).toEqual(first.map((f) => f.ms));
    for (const [i, f] of replay.entries()) {
      expect(first[i].kind).toBe("beside");
      expect(f.kind, `${f.ms} ms`).toBe("beside");
      expect(f.near!, `${f.ms} ms`).toBeLessThanOrEqual(40);
      // Moved with the marker: far from where the first play put it.
      expect(Math.hypot(f.box!.x0 - first[i].box!.x0, f.box!.y0 - first[i].box!.y0), `${f.ms} ms`).toBeGreaterThan(40);
    }
  });

  it("goes on the bottom edge, centered just above Skip and Next, when the camera cannot be read", () => {
    const track = trackFor(FAR_DAY, viewport);
    const placement = placePullbackCaption({ id: "today", track, u: getTodayStop(track).trackPosition, viewport, size: CAPTION_SIZE, view: null, distanceMode: 0 });
    expect(placement.kind).toBe("bottom-edge");
    if (placement.kind !== "bottom-edge") return;
    expect((placement.box.x0 + placement.box.x1) / 2).toBeCloseTo(viewport.width / 2, 6);
    expect(placement.box.y1).toBeLessThanOrEqual(BUTTONS_TOP);
    expect(placement.box.y1).toBeGreaterThan(BUTTONS_TOP - 30);
  });

  it("leaves Earth's and the Moon's captions beside their things when turned or when the view is unknown", () => {
    const track = trackFor(FAR_DAY, viewport);
    for (const id of ["earth", "moon"] as const) {
      const u = id === "earth" ? uAt(track, 1) : stopU(track, "moon");
      for (const view of [TURNED, null]) {
        expect(placePullbackCaption({ id, track, u, viewport, size: CAPTION_SIZE, view, distanceMode: 0 }).kind).toBe("beside");
      }
    }
  });
});

describe("where the picture is drawn compressed (below 768 px wide, or touch)", () => {
  // The Scene's own default: compressed below 768 px wide and on touch (`tier.ts`).
  const CASES = [
    { name: "700x500", viewport: { width: 700, height: 500 } },
    { name: "820x1180 touch", viewport: { width: 820, height: 1180 } },
    { name: "1180x820 touch", viewport: { width: 1180, height: 820 } },
    { name: "1024x768 touch", viewport: { width: 1024, height: 768 } },
  ] as const;
  const SIZE_OF = { earth: { width: 215, height: 32 }, moon: { width: 256, height: 68 }, today: { width: 256, height: 50 }, light: { width: 256, height: 58 } } as const;

  for (const day of DAYS) {
    for (const c of CASES) {
      it(`on the ${day.name} at ${c.name}: no caption beside its thing where the picture is drawn compressed`, () => {
        const track = trackFor(day.neos, c.viewport);
        const closest = closestOf(day.neos);
        let compressedFrames = 0;
        const kinds = new Map<string, Set<string>>();
        for (let ms = 0; ms <= PULLBACK_SEC * 1000; ms += 50) {
          const u = uAt(track, ms / 1000);
          const caption = pullbackCaptionAt(track, u, closest);
          if (!caption) continue;
          const placement = placePullbackCaption({ id: caption.id, track, u, viewport: c.viewport, size: SIZE_OF[caption.id], view: TRACK_VIEW, distanceMode: 1 });
          const compressed = effectiveLayout(track, u, 1, null) > 0.01;
          if (compressed) {
            compressedFrames += 1;
            expect(placement.kind, `${caption.id} at ${ms} ms`).not.toBe("beside");
          }
          if (caption.id !== "earth") kinds.set(caption.id, (kinds.get(caption.id) ?? new Set()).add(placement.kind));
        }
        expect(compressedFrames).toBeGreaterThan(0);
        // The closest NEO's caption shows only where the picture is compressed: on the bottom edge.
        expect([...(kinds.get("today") ?? [])]).toEqual(["bottom-edge"]);
        expect(kinds.get("moon")?.size).toBe(1);
      });
    }
  }
});

describe("a caption never covers Earth's disc, at any size", () => {
  // Window sizes the review found the Earth caption over the disc at, and larger ones; below
  // 768 px wide the picture is drawn compressed (the Scene's default there).
  const VIEWPORTS = [
    [1024, 768], [1180, 820], [800, 600], [700, 500], [740, 420], [667, 375], [640, 360],
    [1280, 800], [1280, 720], [1366, 768], [1920, 1080],
  ] as const;
  // Each caption at its measured size: Earth's one line, the Moon's three (with its note), the
  // closest NEO's two.
  const SIZE_OF = { earth: { width: 215, height: 32 }, moon: { width: 256, height: 68 }, today: { width: 256, height: 50 }, light: { width: 256, height: 58 } } as const;

  for (const day of DAYS) {
    for (const [width, height] of VIEWPORTS) {
      it(`on the ${day.name} at ${width}x${height}`, () => {
        const viewport = { width, height };
        const distanceMode = width < 768 ? 1 : 0;
        const track = trackFor(day.neos, viewport);
        const closest = closestOf(day.neos);
        const kinds = new Map<string, string[]>();
        for (let ms = 0; ms <= PULLBACK_SEC * 1000; ms += 50) {
          const u = uAt(track, ms / 1000);
          const caption = pullbackCaptionAt(track, u, closest);
          if (!caption) continue;
          const placement = placePullbackCaption({ id: caption.id, track, u, viewport, size: SIZE_OF[caption.id], view: TRACK_VIEW, distanceMode });
          const seen = kinds.get(caption.id) ?? [];
          if (seen[seen.length - 1] !== placement.kind) seen.push(placement.kind);
          kinds.set(caption.id, seen);
          if (placement.kind === "hidden") continue;
          expect(coversDisc(placement.box, track, u, viewport), `${caption.id} at ${ms} ms`).toBe(false);
          expect(placement.box.x0).toBeGreaterThanOrEqual(0);
          expect(placement.box.x1).toBeLessThanOrEqual(width);
          // Above Skip and Next (16 px up, 44 px tall), wherever it went.
          expect(placement.box.y1, `${caption.id} at ${ms} ms`).toBeLessThanOrEqual(height - 60);
          if (caption.id === "moon" && placement.kind === "beside") {
            // Beside the ring, and clear of every NEO's name pill.
            expect(boxToRing(placement.box, track, u, viewport), `moon at ${ms} ms`).toBeLessThanOrEqual(40);
            for (const p of neoScreenPoints(track, u, viewport)) {
              const row = { x0: p.x - NAME_ROW_REACH_PX, x1: p.x + NAME_ROW_REACH_PX, y0: p.y - NAME_ROW_HALF_HEIGHT_PX, y1: p.y + NAME_ROW_HALF_HEIGHT_PX };
              expect(intersects(placement.box, row), `moon at ${ms} ms in ${p.id}'s name row`).toBe(false);
            }
          }
        }
        // While a caption shows it keeps its kind of place: no jumping between beside its thing
        // and the bottom edge.
        expect(kinds.get("moon"), "the Moon's caption").toHaveLength(1);
        expect(kinds.get("today"), "the closest NEO's caption").toHaveLength(1);
        // At these two sizes there is room beside the ring for the whole showing.
        // At these sizes one place round the ring is clear for the whole showing. At 800 by 600 on
        // the close-pass day none is (a NEO's name row crosses each in turn), so it is on the
        // bottom edge for the whole showing.
        if ((width === 1024 && height === 768) || (width === 800 && height === 600 && day.neos === FAR_DAY)) {
          expect(kinds.get("moon"), "the Moon's caption").toEqual(["beside"]);
        }
        if (width === 800 && height === 600 && day.neos === CLOSE_PASS_DAY) {
          expect(kinds.get("moon"), "the Moon's caption").toEqual(["bottom-edge"]);
        }
        // Earth's may wait (hidden) at the Earth stop; once shown it moves at most once and is
        // never hidden again.
        const earth = kinds.get("earth")!;
        const shown = earth[0] === "hidden" ? earth.slice(1) : earth;
        expect(shown.length, `Earth: ${earth.join(" → ")}`).toBeGreaterThanOrEqual(1);
        expect(shown.length, `Earth: ${earth.join(" → ")}`).toBeLessThanOrEqual(2);
        expect(shown.includes("hidden"), `Earth: ${earth.join(" → ")}`).toBe(false);
        // It may leave its place beside the disc for the bottom edge only where the picture
        // becomes compressed (distanceMode 1); otherwise it only ever moves toward its thing.
        if (distanceMode === 0) {
          expect(shown.join(" → "), `Earth: ${earth.join(" → ")}`).not.toBe("beside → bottom-edge");
        }
        // The Earth caption shows at the Earth stop on a window 800 by 600 or larger; on a smaller
        // one, where the disc at the Earth stop leaves no clear place, within 4 s: it waits until it
        // can stay shown, rather than show and hide again (measured 2.15 to 3.6 s; it was 2 s while it
        // could blink).
        let firstShownMs: number | null = null;
        for (let ms = 0; ms <= PULLBACK_SEC * 1000 && firstShownMs === null; ms += 50) {
          const u = uAt(track, ms / 1000);
          if (pullbackCaptionAt(track, u, closest)?.id !== "earth") break;
          if (placePullbackCaption({ id: "earth", track, u, viewport, size: SIZE_OF.earth, view: TRACK_VIEW, distanceMode }).kind !== "hidden") firstShownMs = ms;
        }
        expect(firstShownMs, "the Earth caption never shows").not.toBeNull();
        expect(firstShownMs!).toBeLessThanOrEqual(width >= 800 && height >= 600 ? 0 : 4000);
        // And no later than it must: just before it shows, no place on the bottom edge is clear
        // of the disc and of Earth's label under it (240 by 30 px), worked out here on its own.
        if (firstShownMs! > 0) {
          const u = uAt(track, (firstShownMs! - 50) / 1000);
          const r = earthDiscRadiusPx(track, u, height);
          const cx = width / 2;
          const cy = height / 2;
          const y1 = height - CAPTION_SAFE_BOTTOM_PX + 8;
          const y0 = y1 - SIZE_OF.earth.height;
          const label = { x0: cx - 120, x1: cx + 120, y0: cy + r + 2, y1: cy + r + 32 };
          for (let x0 = 16; x0 + SIZE_OF.earth.width <= width - 16; x0 += 4) {
            const box = { x0, y0, x1: x0 + SIZE_OF.earth.width, y1 };
            const clear = !coversDisc(box, track, u, viewport) && !intersects(box, label);
            expect(clear, `a clear place at x ${x0}, ${firstShownMs! - 50} ms, while the Earth caption waits`).toBe(false);
          }
        }
      });
    }
  }
});

describe("the Moon's caption keeps one place for its whole showing", () => {
  const SIZE = { width: 256, height: 68 };
  // 37 widths × 30 heights: 1,110 window sizes from 768 by 500 to 1920 by 1080.
  const WIDTHS = Array.from({ length: 37 }, (_, i) => 768 + i * 32);
  const HEIGHTS = Array.from({ length: 30 }, (_, i) => 500 + i * 20);
  /**
   * The most its box may move between two 50 ms samples: held at one place it rides the ring as
   * the ring shrinks on screen, so no more than twice the ring's own change of radius, and 4 px.
   * (A change of place moved it 137 to 429 px.)
   */
  const allowedStep = (ringStep: number) => 2 * ringStep + 4;

  /** Every 50 ms of the Moon's showing: its kind and its box's top left corner. */
  function showing(track: CameraTrack, closest: ClosestNeo | null, viewport: { width: number; height: number }, view: typeof TRACK_VIEW | { azimuth: number; elevationOffset: number }) {
    const out: { ms: number; kind: string; x: number; y: number; ring: number; place?: number }[] = [];
    let held: number | null | undefined;
    for (let ms = 0; ms <= PULLBACK_SEC * 1000; ms += 50) {
      const u = uAt(track, ms / 1000);
      if (pullbackCaptionAt(track, u, closest)?.id !== "moon") continue;
      const p = placePullbackCaption({ id: "moon", track, u, viewport, size: SIZE, view, distanceMode: 0, moonHold: held === undefined ? undefined : { place: held, hold: false } });
      held = p.kind === "beside" ? (p.place ?? null) : null;
      out.push({ ms, kind: p.kind, x: p.kind === "hidden" ? NaN : p.box.x0, y: p.kind === "hidden" ? NaN : p.box.y0, ring: moonRingRadiusPx(track, u, viewport.height), place: p.kind === "beside" ? p.place : undefined });
    }
    return out;
  }

  for (const day of DAYS) {
    it(`on the ${day.name}, at 1,110 window sizes: one kind of place, and no jump while it shows`, () => {
      const closest = closestOf(day.neos);
      const jumps: string[] = [];
      let besideSizes = 0;
      let largest = { step: 0, at: "" };
      for (const width of WIDTHS) {
        for (const height of HEIGHTS) {
          const viewport = { width, height };
          const track = trackFor(day.neos, viewport);
          const frames = showing(track, closest, viewport, TRACK_VIEW);
          if (new Set(frames.map((f) => f.place)).size !== 1) jumps.push(`${width}x${height}: places ${[...new Set(frames.map((f) => f.place))].join(" → ")}`);
          if (new Set(frames.map((f) => f.kind)).size !== 1) jumps.push(`${width}x${height}: ${[...new Set(frames.map((f) => f.kind))].join(" → ")}`);
          if (frames[0]?.kind === "beside") besideSizes += 1;
          for (let i = 1; i < frames.length; i += 1) {
            const step = Math.hypot(frames[i].x - frames[i - 1].x, frames[i].y - frames[i - 1].y);
            const allowed = allowedStep(Math.abs(frames[i].ring - frames[i - 1].ring));
            if (step > largest.step) largest = { step, at: `${width}x${height} at ${frames[i].ms} ms (allowed ${allowed.toFixed(1)})` };
            if (!(step <= allowed)) {
              jumps.push(`${width}x${height} at ${frames[i].ms} ms: ${step.toFixed(0)} px, allowed ${allowed.toFixed(0)}`);
              break;
            }
          }
        }
      }
      expect(jumps.slice(0, 8), `${jumps.length} sizes; largest step ${largest.step.toFixed(1)} px, ${largest.at}`).toEqual([]);
      // Beside the ring at most sizes (not on the bottom edge everywhere).
      expect(besideSizes).toBeGreaterThan(WIDTHS.length * HEIGHTS.length * 0.5);
    }, 60_000);
  }

  it("takes, of the places clear for the whole showing, the one nearest where the ring crosses Earth's height", () => {
    let compared = 0;
    for (const day of DAYS) {
      for (const [width, height] of [[1280, 800], [1024, 768], [1920, 1080], [1366, 768]] as const) {
        const viewport = { width, height };
        const track = trackFor(day.neos, viewport);
        const u = stopU(track, "moon");
        const base = { id: "moon" as const, track, u, viewport, size: SIZE, view: TRACK_VIEW, distanceMode: 0 };
        const chosen = placePullbackCaption(base);
        if (chosen.kind !== "beside") continue;
        // Every place clear all through: one handed back as held and kept.
        const offHeight = (box: CaptionBox) => Math.abs((box.y0 + box.y1) / 2 - height / 2);
        // Outside the ring rather than inside it: farther from Earth's center.
        const fromEarth = (box: CaptionBox) => Math.hypot((box.x0 + box.x1) / 2 - width / 2, (box.y0 + box.y1) / 2 - height / 2);
        const clear: CaptionBox[] = [];
        for (let k = 0; k < 48; k += 1) {
          const q = placePullbackCaption({ ...base, moonHold: { place: k, hold: false } });
          if (q.kind === "beside" && q.place === k) clear.push(q.box);
        }
        const best = Math.min(...clear.map(offHeight));
        const farthest = Math.max(...clear.filter((b) => offHeight(b) <= best + 1).map(fromEarth));
        compared += 1;
        expect(offHeight(chosen.box), `${day.name} ${width}x${height}`).toBeLessThanOrEqual(best + 1);
        expect(fromEarth(chosen.box), `${day.name} ${width}x${height}: outside the ring`).toBeGreaterThanOrEqual(farthest - 1);
      }
    }
    expect(compared).toBeGreaterThanOrEqual(6);
  });

  it("with the Scene turned, keeps clear of every NEO's name row where it is drawn turned", () => {
    const TURNED = { azimuth: -2.3, elevationOffset: 0.1 };
    let besideFrames = 0;
    for (const day of DAYS) {
      for (const [width, height] of [[1280, 800], [1024, 768], [1920, 1080]] as const) {
        const viewport = { width, height };
        const track = trackFor(day.neos, viewport);
        const frames = showing(track, closestOf(day.neos), viewport, TURNED);
        expect(new Set(frames.map((f) => f.kind)).size, `${day.name} ${width}x${height}`).toBe(1);
        for (const f of frames) {
          if (f.kind !== "beside") continue;
          besideFrames += 1;
          const box = { x0: f.x, y0: f.y, x1: f.x + SIZE.width, y1: f.y + SIZE.height };
          for (const p of neoScreenPoints(track, uAt(track, f.ms / 1000), viewport, TURNED)) {
            const row = { x0: p.x - NAME_ROW_REACH_PX, x1: p.x + NAME_ROW_REACH_PX, y0: p.y - NAME_ROW_HALF_HEIGHT_PX, y1: p.y + NAME_ROW_HALF_HEIGHT_PX };
            expect(intersects(box, row), `${day.name} ${width}x${height} at ${f.ms} ms in ${p.id}'s turned name row`).toBe(false);
          }
        }
      }
    }
    expect(besideFrames).toBeGreaterThan(0);
  });

  it("holds its place while told to (a drag), and keeps a held place that is still clear all through", () => {
    const viewport = { width: 1280, height: 800 };
    const track = trackFor(FAR_DAY, viewport);
    const u = stopU(track, "moon");
    const base = { id: "moon" as const, track, u, viewport, size: SIZE, view: TRACK_VIEW, distanceMode: 0 };
    const first = placePullbackCaption(base);
    expect(first.kind).toBe("beside");
    if (first.kind !== "beside") return;
    // Held during a drag even where another place would be chosen.
    const other = placePullbackCaption({ ...base, moonHold: { place: 12, hold: true } });
    expect(other.kind === "beside" && other.place).toBe(12);
    // Not held: a place that is not clear all through is dropped for the first that is.
    const unheld = placePullbackCaption({ ...base, moonHold: { place: 9999, hold: false } });
    expect(unheld.kind === "beside" && unheld.place).toBe(first.place);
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

describe("beat 3's caption and clock (guided-tour 04)", () => {
  it("the jet line for the closest NEO of each fixture day, at 900 km/h, tagged and worked from NASA", () => {
    const far = lightBeatCaption(closestOf(FAR_DAY));
    expect(far).toEqual({
      id: "light",
      text: "Light takes 2 min 14 s to reach (fixture far 1). A passenger jet would take about 5.1 years.",
      phoneText: "By jet to the closest: about 5.1 years",
      tag: "NASA",
      note: "worked from NASA's Miss distance",
    });
    // The phone's one line (ticket 04: "one line each"): short enough for 390 px with its tag.
    expect(lightBeatCaption(closestOf(CLOSE_PASS_DAY))?.phoneText).toBe(
      "By jet to the closest: about 5 days",
    );
    expect(far!.phoneText!.length).toBeLessThanOrEqual(40);
    const close = lightBeatCaption(closestOf(CLOSE_PASS_DAY));
    expect(close?.text).toBe(
      "Light takes 0.38 s to reach (fixture close 1). A passenger jet would take about 5 days.",
    );
    // Prototype B's check: 5,478,003 km (14.25 lunar distances) is about 254 days.
    expect(
      lightBeatCaption({ name: "(2016 NV)", lunarDistances: 5_478_003 / 384_400 })?.text,
    ).toBe("Light takes 18 s to reach (2016 NV). A passenger jet would take about 254 days.");
    expect(lightBeatCaption(null)).toBeNull();
  });

  it("is read once with its tag and note", () => {
    const caption = lightBeatCaption(closestOf(CLOSE_PASS_DAY));
    expect(caption && liveCaptionText([caption])).toBe(
      "Light takes 0.38 s to reach (fixture close 1). A passenger jet would take about 5 days. (NASA, worked from NASA's Miss distance)",
    );
  });

  it("the clock line names the light time and the multiple, replacing the distance line", () => {
    expect(lightClockLine({ traveledLightSeconds: 1.28, multiple: 1 })).toEqual({
      heading: "Light time",
      amount: "1.3 s · 1x light speed",
      text: "Light time: 1.3 s · 1x light speed",
    });
    expect(lightClockLine({ traveledLightSeconds: 40, multiple: 30 }).amount).toBe(
      "40 s · 30x light speed",
    );
  });

  it("on the desktop it is placed beside the closest NEO where the picture is true, else on the bottom edge", () => {
    const viewport = { width: 1280, height: 800 };
    const track = trackFor(CLOSE_PASS_DAY, viewport);
    const u = getTodayStop(track).trackPosition;
    const placed = placePullbackCaption({
      id: "light",
      track,
      u,
      viewport,
      size: { width: 256, height: 58 },
      view: TRACK_VIEW,
      distanceMode: 0,
    });
    expect(placed.kind).not.toBe("hidden");
    if (placed.kind === "beside") {
      const marker = neoScreenPoints(track, u, viewport).find((p) => p.closest)!;
      const box = placed.box;
      const gap = Math.hypot(
        Math.max(box.x0 - marker.x, 0, marker.x - box.x1),
        Math.max(box.y0 - marker.y, 0, marker.y - box.y1),
      );
      expect(gap).toBeLessThan(40);
    }
    const compressed = placePullbackCaption({
      id: "light",
      track,
      u,
      viewport,
      size: { width: 256, height: 58 },
      view: TRACK_VIEW,
      distanceMode: 1,
    });
    expect(compressed.kind).toBe("bottom-edge");
  });

  it("beside the closest NEO, clears every NEO's name and the arrival line under it (run1: over a pill)", () => {
    const viewport = { width: 1280, height: 800 };
    const track = trackFor(CLOSE_PASS_DAY, viewport);
    const u = getTodayStop(track).trackPosition;
    const size = { width: 256, height: 58 };
    const placed = placePullbackCaption({ id: "light", track, u, viewport, size, view: TRACK_VIEW, distanceMode: 0 });
    expect(placed.kind).toBe("beside");
    if (placed.kind !== "beside") return;
    for (const p of neoScreenPoints(track, u, viewport)) {
      const stack = {
        x0: p.x - NAME_ROW_REACH_PX,
        x1: p.x + NAME_ROW_REACH_PX,
        y0: p.y - NAME_ROW_HALF_HEIGHT_PX,
        y1: p.y + NAME_ROW_HALF_HEIGHT_PX + ARRIVAL_ROW_PX,
      };
      const overlaps =
        placed.box.x0 < stack.x1 && placed.box.x1 > stack.x0 && placed.box.y0 < stack.y1 && placed.box.y1 > stack.y0;
      expect(overlaps, p.id).toBe(false);
    }
  });
});

describe("beat 3's jet line clears the closest NEO's arrival line (fix 1)", () => {
  it("with no room above the marker, never sits on the arrival line under its name (just below the name would)", () => {
    const viewport = { width: 1280, height: 800 };
    const track = trackFor(FAR_DAY, viewport);
    const u = getTodayStop(track).trackPosition;
    const marker = neoScreenPoints(track, u, viewport).find((p) => p.closest)!;
    const placed = placePullbackCaption({
      id: "light", track, u, viewport, size: { width: 256, height: 58 }, view: TRACK_VIEW, distanceMode: 0,
      safeTopPx: marker.y - 5,
    });
    // Below the name row (14 px) but within the arrival line (36 px) is the spot a name-only
    // clearance takes here; with the arrival row cleared it goes farther or to the bottom edge.
    if (placed.kind !== "beside") return;
    const stackBottom = marker.y + NAME_ROW_HALF_HEIGHT_PX + ARRIVAL_ROW_PX;
    const nameBottom = marker.y + NAME_ROW_HALF_HEIGHT_PX;
    const onArrivalLine = placed.box.y0 >= nameBottom && placed.box.y0 < stackBottom;
    expect(onArrivalLine).toBe(false);
  });
});
