import React, { type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ClosestTodayButton, ReadoutPanel } from "@/components/Scene/TrackReadout";
import { READOUT_HEADING, closestTodayLine } from "@/lib/scene/copy.opening";
import { cameraReadout, distanceAtTrackPosition } from "@/lib/scene/readout";
import { mapNeosToSpace } from "@/lib/scene/space";
import { FAR_DAY } from "@/lib/scene/space.fixtures";
import { createCameraTrack } from "@/lib/scene/track";
import { toTrackInput } from "@/lib/scene/trackAdapter";

const track = createCameraTrack(toTrackInput(mapNeosToSpace(FAR_DAY), 1.6));
const today = track.trackStops.find((s) => s.kind === "today")!;
const closest = { name: "(2024 XY)", lunarDistances: 0.3 };
const readout = cameraReadout(distanceAtTrackPosition(track, today.trackPosition));

function render(): string {
  return renderToStaticMarkup(
    <ReadoutPanel
      track={track}
      trackPosition={today.trackPosition}
      closestNeo={closest}
      pullbackActive={false}
      compressed={false}
      onSelectClosest={() => {}}
    />,
  ).replaceAll("&#x27;", "'");
}

// Guided-tour 03 summons the readout from the dim line at every size: the phone's own layout of
// it (More, the row of stops) and the desktop stops column are gone (see `DimLine.test.tsx`).
describe("the readout (ticket 16)", () => {
  it("has a visible heading saying whose distance it is", () => {
    const heading = render().match(/<h2[^>]*>([^<]*)<\/h2>/);
    expect(heading).not.toBeNull();
    expect(heading![1]).toBe(READOUT_HEADING);
    expect(heading![0]).not.toContain("sr-only");
  });

  it("shows the kilometers, the lunar distances and the stretch line", () => {
    const html = render();
    expect(html).toContain(readout.kilometersText);
    expect(html).toContain(readout.lunarText);
    expect(html).toContain('data-testid="readout-stretch"');
    expect(html).toContain(">All of today's NEOs<");
  });

  it("shows Closest today as a button from the first frame", () => {
    const button = render().match(/<button[^>]*data-testid="closest-today"[^>]*>[^]*?<\/button>/);
    expect(button).not.toBeNull();
    expect(button![0]).toContain('type="button"');
    expect(button![0]).toContain(closestTodayLine(closest.name, closest.lunarDistances));
  });

  it("the Closest today button calls the handler with the closest NEO", () => {
    const onSelect = vi.fn();
    const element = ClosestTodayButton({ closest, onSelect }) as ReactElement<{
      onClick: () => void;
    }>;
    element.props.onClick();
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(closest);
  });

  it("shows the light line", () => {
    const html = render();
    expect(html).toContain(readout.lightLine);
    expect(html).toContain("Light from Earth");
    expect(html).not.toContain("reach it");
  });

  it("keeps the slider labeled, with its value text in display names", () => {
    const slider = render().match(/<input[^>]*data-testid="track-slider"[^>]*>/);
    expect(slider).not.toBeNull();
    expect(slider![0]).toContain('aria-label="Camera track"');
    expect(slider![0]).toMatch(/aria-valuetext="All of today's NEOs, /);
  });
});

describe("the readout at a NEO view (fix round 1)", () => {
  const renderView = () =>
    renderToStaticMarkup(
      <ReadoutPanel
        track={track}
        trackPosition={today.trackPosition}
        closestNeo={closest}
        pullbackActive={false}
        compressed={false}
        neoViewName="(fixture close 2)"
      />,
    ).replaceAll("&#x27;", "'");

  it("names the NEO the view is beside, not the stop the track sits at", () => {
    const stretch = renderView().match(/<p[^>]*data-testid="readout-stretch"[^>]*>([^<]*)</);
    expect(stretch![1]).toBe("Beside (fixture close 2)");
  });

  it("never cuts the stretch line off", () => {
    const tag = render().match(/<p[^>]*data-testid="readout-stretch"[^>]*>/)![0];
    expect(tag).not.toContain("truncate");
  });
});
