import { describe, expect, it } from "vitest";
import { CLOSE_PASS_DAY, FAR_DAY } from "@/lib/scene/space.fixtures";
import {
  LIGHT_BEAT_DURATION_SEC,
  LIGHT_MOON_ONLY_DURATION_SEC,
  MOON_ORBIT_MIN_RADIUS_PX,
  PULLBACK_DURATION_SEC,
  planTour,
} from "@/lib/scene/tourPlan";

const DESKTOP = { width: 1280, height: 800 };
const PHONE = { width: 390, height: 844 };

describe("planTour", () => {
  it("plans all five beats in order for FAR_DAY and CLOSE_PASS_DAY on desktop and phone", () => {
    for (const neos of [FAR_DAY, CLOSE_PASS_DAY]) {
      for (const [phone, viewport] of [
        [false, DESKTOP],
        [true, PHONE],
      ] as const) {
        const plan = planTour({ neos, phone, reducedMotion: false, viewport });
        expect(plan.beats.map((b) => b.id)).toEqual([
          "intro",
          "pullback",
          "light",
          "rock",
          "handover",
        ]);
        expect(plan.hasNeos).toBe(true);
      }
    }
  });

  it("sets beat 2's timed part to 12 seconds and 0 under reduced motion", () => {
    const normal = planTour({
      neos: FAR_DAY,
      phone: false,
      reducedMotion: false,
      viewport: DESKTOP,
    });
    expect(PULLBACK_DURATION_SEC).toBe(12);
    expect(normal.beats[0].durationSec).toBe(0);
    expect(normal.beats[1].durationSec).toBe(12);
    expect(normal.beats[1].cameraStill).toBe(false);
    expect(normal.beats[2].cameraStill).toBe(true);
    expect(normal.beats[3].cameraStill).toBe(true);

    const reduced = planTour({
      neos: FAR_DAY,
      phone: false,
      reducedMotion: true,
      viewport: DESKTOP,
    });
    for (const beat of reduced.beats) {
      expect(beat.durationSec).toBe(0);
    }
  });

  it("targets the closest NEO in beat 4, breaking ties by id", () => {
    const tied = [
      { ...CLOSE_PASS_DAY[0], id: "neo-b", name: "B", missDistanceLunar: 2.5 },
      { ...CLOSE_PASS_DAY[0], id: "neo-a", name: "A", missDistanceLunar: 2.5 },
      { ...CLOSE_PASS_DAY[1], id: "neo-c", name: "C", missDistanceLunar: 5.0 },
    ];
    const plan = planTour({
      neos: tied,
      phone: false,
      reducedMotion: false,
      viewport: DESKTOP,
    });
    expect(plan.closestNeo?.id).toBe("neo-a");
    const rock = plan.beats.find((b) => b.id === "rock")!;
    expect(rock.cameraTarget).toEqual({ kind: "neo", neoId: "neo-a" });
  });

  it("handles a one-NEO day with all five beats", () => {
    const plan = planTour({
      neos: [CLOSE_PASS_DAY[0]],
      phone: false,
      reducedMotion: false,
      viewport: DESKTOP,
    });
    expect(plan.beats.map((b) => b.id)).toEqual([
      "intro",
      "pullback",
      "light",
      "rock",
      "handover",
    ]);
  });

  it("omits beat 4 on a zero-NEO day and sends beats 2 and 3 to the Moon's orbit", () => {
    const plan = planTour({
      neos: [],
      phone: false,
      reducedMotion: false,
      viewport: DESKTOP,
    });
    expect(plan.hasNeos).toBe(false);
    expect(plan.closestNeo).toBeNull();
    expect(plan.beats.map((b) => b.id)).toEqual([
      "intro",
      "pullback",
      "light",
      "handover",
    ]);
    expect(plan.beats[1].cameraTarget).toEqual({ kind: "stop", stopKind: "moon" });
    expect(plan.beats[2].cameraTarget).toEqual({ kind: "stop", stopKind: "moon" });
    expect(plan.beats[2].durationSec).toBe(LIGHT_MOON_ONLY_DURATION_SEC);
    expect(plan.beats[2].layout).toBe("true");
  });

  it("applies the 40 px Moon-orbit rule for beat 3's layout", () => {
    expect(MOON_ORBIT_MIN_RADIUS_PX).toBe(40);
    expect(LIGHT_BEAT_DURATION_SEC).toBe(12);
    // Far day at desktop: Moon's orbit is ~2.6 px radius -> compressed, labeled.
    const far = planTour({
      neos: FAR_DAY,
      phone: false,
      reducedMotion: false,
      viewport: DESKTOP,
    });
    const farLight = far.beats.find((b) => b.id === "light")!;
    expect(farLight.layout).toBe("compressed");
    expect(farLight.layoutLabeled).toBe(true);
    expect(farLight.durationSec).toBe(LIGHT_BEAT_DURATION_SEC);

    // CLOSE_PASS_DAY (closest 0.3 LD, inside the Moon's orbit; max 8.2 LD) at 1280x800: the
    // Moon's orbit is ~39.2 px, about 40 px -> a close-pass day stays in true proportion
    // (guided-tour 04; spec: "true proportion otherwise, as on a close-pass day").
    const closeDesktop = planTour({
      neos: CLOSE_PASS_DAY,
      phone: false,
      reducedMotion: false,
      viewport: DESKTOP,
    });
    const closeDesktopLight = closeDesktop.beats.find((b) => b.id === "light")!;
    expect(closeDesktopLight.layout).toBe("true");
    expect(closeDesktopLight.layoutLabeled).toBe(false);

    // A day with no NEO inside the Moon's orbit keeps the 40 px rule at ~39 px: compressed.
    const noClosePass = planTour({
      neos: CLOSE_PASS_DAY.map((n, i) => (i === 0 ? { ...n, missDistanceLunar: 1.5, missDistanceKm: 576_600 } : n)),
      phone: false,
      reducedMotion: false,
      viewport: DESKTOP,
    });
    expect(noClosePass.beats.find((b) => b.id === "light")!.layout).toBe("compressed");

    // A close pass on a day that also has a far NEO: the Moon's orbit is a few px, nowhere near
    // 40 -> compressed, labeled, as on a far day.
    const closeAndFar = planTour({
      neos: [CLOSE_PASS_DAY[0], ...FAR_DAY],
      phone: false,
      reducedMotion: false,
      viewport: DESKTOP,
    });
    expect(closeAndFar.beats.find((b) => b.id === "light")!.layout).toBe("compressed");

    // Close-pass day on a taller viewport (Moon's orbit > 40 px) -> true proportion.
    const closeTall = planTour({
      neos: CLOSE_PASS_DAY,
      phone: false,
      reducedMotion: false,
      viewport: { width: 1280, height: 900 },
    });
    const closeTallLight = closeTall.beats.find((b) => b.id === "light")!;
    expect(closeTallLight.layout).toBe("true");
    expect(closeTallLight.layoutLabeled).toBe(false);

    // Close-pass day with farthest NEO at 4.4 LD at 1280x800 (Moon's orbit ~73 px) -> true proportion.
    const veryClose = planTour({
      neos: CLOSE_PASS_DAY.slice(0, 3),
      phone: false,
      reducedMotion: false,
      viewport: DESKTOP,
    });
    const veryCloseLight = veryClose.beats.find((b) => b.id === "light")!;
    expect(veryCloseLight.layout).toBe("true");
    expect(veryCloseLight.layoutLabeled).toBe(false);

    // Phone always uses compressed labeled for beat 3.
    const phoneClose = planTour({
      neos: CLOSE_PASS_DAY.slice(0, 3),
      phone: true,
      reducedMotion: false,
      viewport: PHONE,
    });
    const phoneLight = phoneClose.beats.find((b) => b.id === "light")!;
    expect(phoneLight.layout).toBe("compressed");
    expect(phoneLight.layoutLabeled).toBe(true);
  });

  it("reads nothing stored and always starts at beat 1 (intro)", () => {
    const throwingStorage = {
      getItem: () => {
        throw new Error("storage must not be read");
      },
      setItem: () => {
        throw new Error("storage must not be written");
      },
    };
    const origSession = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
    const origLocal = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    Object.defineProperty(globalThis, "sessionStorage", {
      value: throwingStorage,
      configurable: true,
    });
    Object.defineProperty(globalThis, "localStorage", {
      value: throwingStorage,
      configurable: true,
    });
    try {
      const plan1 = planTour({
        neos: FAR_DAY,
        phone: false,
        reducedMotion: false,
        viewport: DESKTOP,
      });
      const plan2 = planTour({
        neos: FAR_DAY,
        phone: false,
        reducedMotion: false,
        viewport: DESKTOP,
      });
      expect(plan1.beats[0].id).toBe("intro");
      expect(plan2.beats[0].id).toBe("intro");
      expect(plan1.beats).toEqual(plan2.beats);
    } finally {
      if (origSession) Object.defineProperty(globalThis, "sessionStorage", origSession);
      else delete (globalThis as Record<string, unknown>).sessionStorage;
      if (origLocal) Object.defineProperty(globalThis, "localStorage", origLocal);
      else delete (globalThis as Record<string, unknown>).localStorage;
    }
  });
});
