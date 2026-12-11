import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { READOUT_HEADING } from "@/lib/scene/copy.opening";
import { mapNeosToSpace } from "@/lib/scene/space";
import { FAR_DAY } from "@/lib/scene/space.fixtures";
import { createCameraTrack } from "@/lib/scene/track";
import { toTrackInput } from "@/lib/scene/trackAdapter";
import {
  lightBeatCaption,
  liveCaptionText,
  pullbackDistanceLine,
  pullbackStillLines,
} from "@/lib/scene/tourCaptions";
import { TourCaptions, TourCaptionsView, captionMode } from "@/components/Scene/TourCaptions";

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
    // Dropping the class is not enough: a fade already running toward opacity 0 keeps running
    // while transition-property falls back to `all` (its end value is unchanged). `none` cancels it.
    expect(slot(moonShown, "earth")).toContain("transition-none");
    expect(slot(moonShown, "today")).toContain("transition-none");
    expect(slot(moonShown, "moon")).not.toContain("transition-none");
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

  it("places beat 3's jet line beside the closest NEO in the still frame too, not on the bottom edge over a pill (guided-tour 04, fix 1)", () => {
    // Reduced motion: beat 3's one caption is still placed by the layout on the desktop.
    expect(captionMode({ beat: "light", still: true, phone: false, hasTrack: true })).toEqual({ placing: true, viewStill: false });
    expect(captionMode({ beat: "light", still: false, phone: false, hasTrack: true })).toEqual({ placing: true, viewStill: false });
    // The phone keeps the bottom edge; beat 2's still frame keeps its stacked bottom-edge lines.
    expect(captionMode({ beat: "light", still: true, phone: true, hasTrack: true }).placing).toBe(false);
    expect(captionMode({ beat: "pullback", still: true, phone: false, hasTrack: true })).toEqual({ placing: false, viewStill: true });
    expect(captionMode({ beat: "pullback", still: false, phone: false, hasTrack: true })).toEqual({ placing: true, viewStill: false });
    expect(captionMode({ beat: "light", still: true, phone: false, hasTrack: false }).placing).toBe(false);
  });

  it("gives beat 3's jet line one line on a phone, and reads the whole sentence (guided-tour 04)", () => {
    const light = lightBeatCaption(closest)!;
    const phoneHtml = render({ phone: true, captions: [light], shownIds: ["light"], liveText: liveCaptionText([light]) });
    expect(phoneHtml).toContain("By jet to the closest: about 5.1 years");
    expect(phoneHtml).toMatch(/class="whitespace-nowrap">By jet to the closest/);
    expect(liveRegions(phoneHtml)[0]).toContain("A passenger jet would take about 5.1 years.");
    const desktopHtml = render({ captions: [light], shownIds: ["light"], liveText: liveCaptionText([light]) });
    expect(desktopHtml).toContain("Light takes 2 min 14 s to reach (fixture far 1).");
    expect(desktopHtml).not.toContain("By jet to the closest");
  });

  it("keeps the phone's distance line to one row: heading and number side by side", () => {
    const html = render({ phone: true });
    const line = html.match(/<div[^>]*data-testid="tour-distance-line"[^>]*>/)![0];
    expect(line).not.toContain("flex-col");
    expect(line).toContain("whitespace-nowrap");
  });

  it("prints the next arrival in the clock's own place, on desktop and phone, never read aloud (guided-tour 26)", () => {
    const line = "Next to be reached: (2016 NV), in 13.7 s";
    const clock = { heading: "Light time", amount: "4.6 s · 1x light speed" };
    for (const phone of [false, true]) {
      const html = render({ phone, distance: clock, lineKind: "clock", nextArrival: line });
      // Inside the clock's group, after the amount: no surface of its own.
      expect(html).toMatch(
        /data-testid="tour-light-clock".*?data-testid="tour-light-clock-amount".*?data-testid="tour-next-arrival"[^>]*>Next to be reached: \(2016 NV\), in 13\.7 s<\/span><\/div>/,
      );
      expect(liveRegions(html).join(" ")).not.toContain("Next to be reached");
    }
    expect(render({ distance: clock, lineKind: "clock", nextArrival: null })).not.toContain(
      "tour-next-arrival",
    );
  });

  it("draws no distance line when there is none (the picture drawn compressed)", () => {
    const html = render({ phone: true, distance: null });
    expect(html).not.toContain("tour-distance-line");
    expect(html).not.toContain("Distances compressed");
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
