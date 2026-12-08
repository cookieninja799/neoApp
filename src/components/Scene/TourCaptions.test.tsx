import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { READOUT_HEADING } from "@/lib/scene/copy.opening";
import { mapNeosToSpace } from "@/lib/scene/space";
import { FAR_DAY } from "@/lib/scene/space.fixtures";
import { createCameraTrack } from "@/lib/scene/track";
import { toTrackInput } from "@/lib/scene/trackAdapter";
import {
  bottomEdgeBox,
  liveCaptionText,
  pullbackDistanceLine,
  pullbackStillLines,
} from "@/lib/scene/tourCaptions";
import { TourCaptions, TourCaptionsView } from "@/components/Scene/TourCaptions";

const track = createCameraTrack(toTrackInput(mapNeosToSpace(FAR_DAY), 1.6));
const closest = { name: "(fixture far 1)", lunarDistances: 104.59 };
const words = pullbackStillLines(track, closest);
const earthU = track.trackStops[0].trackPosition;

function render(props: Partial<React.ComponentProps<typeof TourCaptionsView>> = {}): string {
  return renderToStaticMarkup(
    <TourCaptionsView
      phone={false}
      captions={words}
      shownIds={["earth"]}
      still={false}
      distance={pullbackDistanceLine(track, earthU, false)}
      liveText={liveCaptionText([words[0]])}
      {...props}
    />,
  );
}

function liveRegions(html: string): string[] {
  return [...html.matchAll(/<div[^>]*aria-live="polite"[^>]*>(.*?)<\/div>/g)].map((m) => m[1]);
}

describe("TourCaptionsView", () => {
  it("reads the caption on screen once, in one polite live region", () => {
    const html = render();
    const regions = liveRegions(html);
    expect(regions).toEqual(["Earth, 12,742 km across (NASA)"]);
    expect(html).toMatch(/role="status"[^>]*aria-live="polite"|aria-live="polite"[^>]*role="status"/);
    // The visible captions are hidden from the screen reader: the live region reads them, once.
    const visible = [...html.matchAll(/<p[^>]*data-testid="tour-caption-(earth|moon|today)"[^>]*>/g)];
    expect(visible).toHaveLength(3);
    for (const match of visible) expect(match[0]).toContain('aria-hidden="true"');
  });

  it("shows only the current caption; the others are faded out", () => {
    const html = render({ shownIds: ["moon"], liveText: liveCaptionText([words[1]]) });
    const shown = (id: string) =>
      new RegExp(`data-testid="tour-caption-${id}"[^>]*data-shown="true"`).test(html);
    expect(shown("earth")).toBe(false);
    expect(shown("moon")).toBe(true);
    expect(shown("today")).toBe(false);
    expect(liveRegions(html)).toEqual([
      "The Moon&#x27;s orbit: 384,400 km, 1 lunar distance (NASA, worked from NASA&#x27;s Miss distance)",
    ]);
  });

  it("fades a caption out only into an empty stretch: once the next shows, the old one is gone at once", () => {
    const slot = (html: string, id: string) =>
      html.match(new RegExp(`<p[^>]*data-testid="tour-caption-${id}"[^>]*>`))![0];
    const moonShown = render({ shownIds: ["moon"] });
    expect(slot(moonShown, "moon")).toContain("transition-opacity");
    expect(slot(moonShown, "earth")).not.toContain("transition-opacity");
    expect(slot(moonShown, "today")).not.toContain("transition-opacity");
    const noneShown = render({ shownIds: [] });
    for (const id of ["earth", "moon", "today"]) {
      expect(slot(noneShown, id)).toContain("transition-opacity");
    }
  });

  it("tags each caption as the opening module tags it", () => {
    const html = render();
    expect(html).toMatch(/data-testid="tour-caption-earth"[^>]*>.*?Earth, 12,742 km across.*?NASA/);
    expect(html).toMatch(
      /data-testid="tour-caption-moon"[^>]*>.*?NASA.*?worked from NASA&#x27;s Miss distance/,
    );
  });

  it("names the distance line by its heading, and keeps it out of the live region", () => {
    const html = render();
    const group = html.match(/<div[^>]*role="group"[^>]*aria-labelledby="([^"]+)"[^>]*data-testid="tour-distance-line"/)
      ?? html.match(/<div[^>]*data-testid="tour-distance-line"[^>]*role="group"[^>]*aria-labelledby="([^"]+)"/);
    expect(group).not.toBeNull();
    const headingId = group![1];
    expect(html).toContain(`id="${headingId}"`);
    expect(html).toMatch(new RegExp(`id="${headingId}"[^>]*>${READOUT_HEADING}<`));
    expect(html).toMatch(/data-testid="tour-distance-amount"[^>]*>[\d,.]+ km · [\d.]+ lunar distances?</);
    expect(liveRegions(html).join(" ")).not.toContain(READOUT_HEADING);
  });

  it("puts the captions on the bottom edge on a phone, above Skip and Next", () => {
    const html = render({ phone: true });
    expect(html).toContain('data-placement="bottom-edge"');
    expect(html).not.toContain('data-placement="beside"');
  });

  it("under reduced motion shows the three still lines at once, with no fade", () => {
    const html = render({
      still: true,
      shownIds: ["earth", "moon", "today"],
      liveText: liveCaptionText(words),
    });
    for (const id of ["earth", "moon", "today"]) {
      expect(html).toMatch(new RegExp(`data-testid="tour-caption-${id}"[^>]*data-shown="true"`));
    }
    expect(html).not.toContain("transition-opacity");
    expect(liveRegions(html)).toHaveLength(1);
  });

  it("outside beat 2 draws only the empty live region, mounted ahead so the first caption is read", () => {
    const html = render({ captions: [], shownIds: [], distance: null, liveText: "" });
    expect(liveRegions(html)).toEqual([""]);
    expect(html).not.toContain("tour-caption-");
    expect(html).not.toContain("tour-distance-line");
  });
});

describe("TourCaptions (the host)", () => {
  it("outside beat 2 draws only the empty live region (the server render, before the Scene has a track)", () => {
    const html = renderToStaticMarkup(<TourCaptions />);
    expect(liveRegions(html)).toEqual([""]);
    expect(html).not.toContain("tour-caption-");
  });
});

describe("bottomEdgeBox", () => {
  it("centers a desktop caption that has no clear place beside its thing just above Skip and Next", () => {
    const box = bottomEdgeBox({ width: 1280, height: 800 }, { width: 240, height: 40 });
    expect((box.x0 + box.x1) / 2).toBeCloseTo(640, 6);
    expect(box.y1).toBeLessThanOrEqual(800 - 60);
  });
});
