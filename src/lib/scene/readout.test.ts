import { describe, expect, it } from "vitest";
import { mapNeosToSpace } from "@/lib/scene/space";
import { EARTH_RADII_PER_LUNAR_DISTANCE } from "@/lib/scene/space";
import { CLOSE_PASS_DAY, FAR_DAY } from "@/lib/scene/space.fixtures";
import { createCameraTrack } from "@/lib/scene/track";
import { toTrackInput } from "@/lib/scene/trackAdapter";
import {
  cameraReadout,
  currentStopLabel,
  distanceAtTrackPosition,
  sliderText,
} from "@/lib/scene/readout";

const track = createCameraTrack(toTrackInput(mapNeosToSpace(FAR_DAY), 1.6));
// The close-pass day has all four stops: Earth, Closest NEO, the Moon's orbit, Today.
const closeTrack = createCameraTrack(
  toTrackInput(mapNeosToSpace(CLOSE_PASS_DAY), 1.6),
);

describe("cameraReadout", () => {
  it("reads one lunar distance as 384,400 km, 1 lunar distance, light in 1.28 s", () => {
    const readout = cameraReadout(EARTH_RADII_PER_LUNAR_DISTANCE);
    expect(readout.distanceLine).toBe("384,400 km from Earth, 1 lunar distance");
    expect(readout.lightLine).toBe(
      "Light from Earth takes 1.28 s to reach your view",
    );
    expect(readout.kilometersText).toBe("384,400 km");
    expect(readout.lunarText).toBe("1 lunar distance");
    expect(readout.kilometers).toBeCloseTo(384_400, 3);
    expect(readout.lunarDistances).toBeCloseTo(1, 9);
  });

  it("reads a far camera in millions of kilometers and minutes of light", () => {
    const readout = cameraReadout(EARTH_RADII_PER_LUNAR_DISTANCE * 100);
    expect(readout.distanceLine).toBe(
      "38.4 million km from Earth, 100 lunar distances",
    );
    expect(readout.lightLine).toBe(
      "Light from Earth takes 2 min 8 s to reach your view",
    );
    expect(readout.lightLine).not.toContain("reach it");
  });

  it("stays finite and sensible for a zero or broken distance", () => {
    expect(cameraReadout(0).kilometers).toBe(0);
    expect(cameraReadout(Number.NaN).kilometers).toBe(0);
    expect(cameraReadout(-5).kilometers).toBe(0);
  });
});

describe("distanceAtTrackPosition", () => {
  it("is the track's minimum at 0 and maximum at 1, rising between", () => {
    expect(distanceAtTrackPosition(track, 0)).toBeCloseTo(track.minDistance, 9);
    expect(distanceAtTrackPosition(track, 1)).toBeCloseTo(track.maxDistance, 6);
    expect(distanceAtTrackPosition(track, 0.5)).toBeGreaterThan(
      distanceAtTrackPosition(track, 0.4),
    );
  });

  it("agrees with each stop's own distance", () => {
    for (const stop of track.trackStops) {
      expect(distanceAtTrackPosition(track, stop.trackPosition)).toBeCloseTo(
        stop.distance,
        6,
      );
    }
  });
});

describe("currentStopLabel and sliderText", () => {
  const at = (kind: string) => {
    const stop = closeTrack.trackStops.find((s) => s.kind === kind);
    expect(stop, kind).toBeDefined();
    return stop!.trackPosition;
  };

  it("names each stop by its display name, never Nearest or Today alone", () => {
    expect(currentStopLabel(closeTrack, at("earth"))).toBe("Earth");
    expect(currentStopLabel(closeTrack, at("moon"))).toBe("Moon's orbit");
    expect(currentStopLabel(closeTrack, at("nearest"))).toBe("Closest NEO");
    expect(currentStopLabel(closeTrack, at("today"))).toBe("All of today's NEOs");
    for (let u = 0; u <= 1.0001; u += 0.01) {
      expect(currentStopLabel(closeTrack, u)).not.toMatch(/^(Nearest|Today)$/);
      expect(currentStopLabel(closeTrack, u)).not.toMatch(/\b(Nearest|Today)\b/);
    }
  });

  it("says between which two stops, in a sentence, when the position is not at one", () => {
    // On the close-pass day the stops run Earth, Closest NEO, the Moon's orbit, Today.
    const first = (at("earth") + at("nearest")) / 2;
    expect(currentStopLabel(closeTrack, first)).toBe("Between Earth and the closest NEO");
    const second = (at("nearest") + at("moon")) / 2;
    expect(currentStopLabel(closeTrack, second)).toBe(
      "Between the closest NEO and the Moon's orbit",
    );
    const last = (at("moon") + at("today")) / 2;
    expect(currentStopLabel(closeTrack, last)).toBe(
      "Between the Moon's orbit and all of today's NEOs",
    );
    // On the far day there is no Closest NEO stop: Earth, then the Moon's orbit.
    const earth = track.trackStops.find((s) => s.kind === "earth")!;
    const moon = track.trackStops.find((s) => s.kind === "moon")!;
    expect(currentStopLabel(track, (earth.trackPosition + moon.trackPosition) / 2)).toBe(
      "Between Earth and the Moon's orbit",
    );
  });

  it("says close to the first stop before it, and farther out than the last after it", () => {
    // A track whose stops sit inside its ends, so both ends are off any stop.
    const inner = {
      ...closeTrack,
      trackStops: closeTrack.trackStops.map((stop, i, all) => ({
        ...stop,
        trackPosition: 0.1 + (0.8 * i) / (all.length - 1),
      })),
    };
    expect(currentStopLabel(inner, 0)).toBe("Close to Earth");
    expect(currentStopLabel(inner, 1)).toBe("Farther out than all of today's NEOs");
  });

  it("words the slider's value with the display names, kilometers and lunar distances", () => {
    expect(sliderText(closeTrack, at("earth"))).toMatch(
      /^Earth, [\d,.]+ (million )?kilometers, /,
    );
    expect(sliderText(closeTrack, at("moon"))).toMatch(
      /^Moon's orbit, [\d,.]+ (million )?kilometers, [\d.]+ lunar distances?$/,
    );
    expect(sliderText(closeTrack, at("nearest"))).toMatch(/^Closest NEO, /);
    expect(sliderText(closeTrack, at("today"))).toMatch(/^All of today's NEOs, /);
    const mid = (at("earth") + at("nearest")) / 2;
    expect(sliderText(closeTrack, mid)).toMatch(/^Between Earth and the closest NEO, /);
  });
});
