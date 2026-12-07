import { describe, expect, it } from "vitest";
import { mapNeosToSpace } from "@/lib/scene/space";
import { CLOSE_PASS_DAY, FAR_DAY } from "@/lib/scene/space.fixtures";
import { createCameraTrack } from "@/lib/scene/track";
import { toTrackInput } from "@/lib/scene/trackAdapter";
import {
  PULLBACK_SEEN_KEY,
  captionAt,
  hasSeenPullback,
  markPullbackSeen,
  planOpening,
} from "@/lib/scene/opening";

const track = createCameraTrack(toTrackInput(mapNeosToSpace(FAR_DAY), 1.6));
const closest = { name: "(2024 XY)", lunarDistances: 104.59 };

describe("planOpening: once per session", () => {
  it("first visit: opens on Earth and plays the pull-back", () => {
    const plan = planOpening(track, { reducedMotion: false, seenThisSession: false });
    expect(plan.startStop.kind).toBe("earth");
    expect(plan.playPullback).toBe(true);
  });

  it("a reload in the same session: opens on Today, no pull-back", () => {
    const plan = planOpening(track, { reducedMotion: false, seenThisSession: true });
    expect(plan.startStop.kind).toBe("today");
    expect(plan.playPullback).toBe(false);
  });

  it("reduced motion: opens on Today, still, first visit or not", () => {
    for (const seenThisSession of [false, true]) {
      const plan = planOpening(track, { reducedMotion: true, seenThisSession });
      expect(plan.startStop.kind).toBe("today");
      expect(plan.playPullback).toBe(false);
    }
  });
});

describe("the session flag", () => {
  function fakeStorage(initial: Record<string, string> = {}) {
    const data = { ...initial };
    return {
      getItem: (key: string) => (key in data ? data[key] : null),
      setItem: (key: string, value: string) => {
        data[key] = value;
      },
    };
  }

  it("is unseen at first, seen once marked", () => {
    const storage = fakeStorage();
    expect(hasSeenPullback(storage)).toBe(false);
    markPullbackSeen(storage);
    expect(hasSeenPullback(storage)).toBe(true);
    expect(storage.getItem(PULLBACK_SEEN_KEY)).not.toBeNull();
  });

  it("does not throw when storage is missing or refuses (private mode)", () => {
    const refusing = {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("denied");
      },
    };
    expect(hasSeenPullback(refusing)).toBe(false);
    expect(() => markPullbackSeen(refusing)).not.toThrow();
    expect(hasSeenPullback(null)).toBe(false);
    expect(() => markPullbackSeen(null)).not.toThrow();
  });
});

describe("captionAt", () => {
  it("shows the Earth caption at the Earth stop, tagged NASA", () => {
    const earth = track.trackStops.find((s) => s.kind === "earth")!;
    const caption = captionAt(track, earth.trackPosition, closest);
    expect(caption.text).toBe("Earth, 12,742 km across");
    expect(caption.tag).toBe("NASA");
  });

  it("shows the Moon caption at the Moon stop, noting the derived lunar count", () => {
    const moon = track.trackStops.find((s) => s.kind === "moon")!;
    const caption = captionAt(track, moon.trackPosition, closest);
    expect(caption.text).toBe("The Moon's orbit: 384,400 km, 1 lunar distance");
    expect(caption.tag).toBe("NASA");
    expect(caption.note).toBe("worked from NASA's Miss distance");
  });

  it("shows the Today caption with the closest NEO's name and distance", () => {
    const today = track.trackStops.find((s) => s.kind === "today")!;
    const caption = captionAt(track, today.trackPosition, closest);
    expect(caption.text).toBe(
      "Today's NEOs: closest (2024 XY) at 105 lunar distances",
    );
    expect(caption.tag).toBe("NASA");
  });

  it("labels an empty stretch between stops and keeps it calm", () => {
    const earth = track.trackStops[0];
    const next = track.trackStops[1];
    const mid = (earth.trackPosition + next.trackPosition) / 2;
    const caption = captionAt(track, mid, closest);
    expect(caption.text).toBe(`Empty space between ${earth.name} and ${next.name}`);
    expect(caption.tag).toBeNull();
    expect(caption.note).toBeNull();
  });

  it("never emits an alarm word, on either fixture day", () => {
    const alarm = /\b(danger|dangerous|threat|threats|hazardous)\b/i;
    for (const day of [FAR_DAY, CLOSE_PASS_DAY]) {
      const dayTrack = createCameraTrack(toTrackInput(mapNeosToSpace(day), 1.6));
      for (let i = 0; i <= 100; i++) {
        const caption = captionAt(dayTrack, i / 100, closest);
        expect(caption.text).not.toMatch(alarm);
      }
    }
  });

  it("with no closest NEO (an empty day) never names one", () => {
    const empty = createCameraTrack(toTrackInput([], 1.6));
    for (let i = 0; i <= 20; i++) {
      const caption = captionAt(empty, i / 20, null);
      expect(caption.text).not.toMatch(/closest/);
    }
  });
});
