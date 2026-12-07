import { describe, expect, it } from "vitest";
import { mapNeosToSpace } from "@/lib/scene/space";
import { EARTH_RADII_PER_LUNAR_DISTANCE } from "@/lib/scene/space";
import { FAR_DAY } from "@/lib/scene/space.fixtures";
import { createCameraTrack } from "@/lib/scene/track";
import { toTrackInput } from "@/lib/scene/trackAdapter";
import {
  cameraReadout,
  currentStopLabel,
  distanceAtTrackPosition,
  sliderText,
} from "@/lib/scene/readout";

const track = createCameraTrack(toTrackInput(mapNeosToSpace(FAR_DAY), 1.6));

describe("cameraReadout", () => {
  it("reads one lunar distance as 384,400 km, 1 lunar distance, light in 1.28 s", () => {
    const readout = cameraReadout(EARTH_RADII_PER_LUNAR_DISTANCE);
    expect(readout.distanceLine).toBe("384,400 km from Earth, 1 lunar distance");
    expect(readout.lightLine).toBe("light takes 1.28 s to reach it");
    expect(readout.kilometers).toBeCloseTo(384_400, 3);
    expect(readout.lunarDistances).toBeCloseTo(1, 9);
  });

  it("reads a far camera in millions of kilometers and minutes of light", () => {
    const readout = cameraReadout(EARTH_RADII_PER_LUNAR_DISTANCE * 100);
    expect(readout.distanceLine).toBe(
      "38.4 million km from Earth, 100 lunar distances",
    );
    expect(readout.lightLine).toBe("light takes 2 min 8 s to reach it");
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
  it("names a stop when the position is at it", () => {
    const moon = track.trackStops.find((s) => s.kind === "moon");
    expect(moon).toBeDefined();
    expect(currentStopLabel(track, moon!.trackPosition)).toBe("Moon");
    expect(sliderText(track, moon!.trackPosition)).toMatch(
      /^Moon, 384,\d{3} kilometers, 1 lunar distance$|^Moon, .* kilometers, .* lunar distances?$/,
    );
  });

  it("says between which two stops when the position is not at one", () => {
    const earth = track.trackStops[0];
    const next = track.trackStops[1];
    const mid = (earth.trackPosition + next.trackPosition) / 2;
    expect(currentStopLabel(track, mid)).toBe(
      `Between ${earth.name} and ${next.name}`,
    );
  });

  it("says close to the first stop before it, and farther out than the last after it", () => {
    const first = track.trackStops[0];
    const last = track.trackStops[track.trackStops.length - 1];
    if (first.trackPosition > 0.05) {
      expect(currentStopLabel(track, 0)).toBe(`Close to ${first.name}`);
    }
    if (last.trackPosition < 0.95) {
      expect(currentStopLabel(track, 1)).toBe(`Farther out than ${last.name}`);
    }
  });

  it("words the slider's value as stop name, kilometers, lunar distances", () => {
    const text = sliderText(track, track.trackStops[0].trackPosition);
    expect(text).toMatch(/^Earth, [\d,.]+ (million )?kilometers, /);
  });
});
