import React, { type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  ClosestTodayButton,
  ReadoutPanel,
  StopsList,
} from "@/components/Scene/TrackReadout";
import {
  MORE_LABEL,
  READOUT_HEADING,
  closestTodayLine,
} from "@/lib/scene/copy.opening";
import { cameraReadout, distanceAtTrackPosition } from "@/lib/scene/readout";
import { mapNeosToSpace } from "@/lib/scene/space";
import { CLOSE_PASS_DAY, FAR_DAY } from "@/lib/scene/space.fixtures";
import { createCameraTrack } from "@/lib/scene/track";
import { toTrackInput } from "@/lib/scene/trackAdapter";

const track = createCameraTrack(toTrackInput(mapNeosToSpace(FAR_DAY), 1.6));
const today = track.trackStops.find((s) => s.kind === "today")!;
const closest = { name: "(2024 XY)", lunarDistances: 0.3 };
const readout = cameraReadout(distanceAtTrackPosition(track, today.trackPosition));

function render(phone: boolean, initialMoreOpen = false): string {
  return renderToStaticMarkup(
    <ReadoutPanel
      track={track}
      trackPosition={today.trackPosition}
      closestNeo={closest}
      pullbackActive={false}
      compressed={false}
      phone={phone}
      onSelectClosest={() => {}}
      initialMoreOpen={initialMoreOpen}
    />,
  ).replaceAll("&#x27;", "'");
}

const moreButton = (html: string) =>
  html.match(/<button[^>]*data-testid="readout-more"[^>]*>/)?.[0] ?? null;

describe("the readout (ticket 16)", () => {
  it("has a visible heading saying whose distance it is", () => {
    for (const phone of [false, true]) {
      const html = render(phone);
      const heading = html.match(/<h2[^>]*>([^<]*)<\/h2>/);
      expect(heading, `phone=${phone}`).not.toBeNull();
      expect(heading![1]).toBe(READOUT_HEADING);
      expect(heading![0]).not.toContain("sr-only");
    }
  });

  it("shows the kilometers, the lunar distances and the stretch line", () => {
    for (const phone of [false, true]) {
      const html = render(phone);
      expect(html).toContain(readout.kilometersText);
      expect(html).toContain(readout.lunarText);
      expect(html).toContain('data-testid="readout-stretch"');
      expect(html).toContain(">All of today's NEOs<");
    }
  });

  it("shows Closest today as a button from the first frame", () => {
    const html = render(false);
    const button = html.match(/<button[^>]*data-testid="closest-today"[^>]*>[^]*?<\/button>/);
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

  it("on desktop shows the light line and has no More button", () => {
    const html = render(false);
    expect(html).toContain(readout.lightLine);
    expect(html).toContain("Light from Earth");
    expect(html).not.toContain("reach it");
    expect(moreButton(html)).toBeNull();
  });

  it("on a phone drops the light line and keeps the number, the stretch and Closest today", () => {
    const html = render(true);
    expect(html).not.toContain(readout.lightLine);
    expect(html).not.toContain("Light from Earth");
    expect(html).toContain(readout.kilometersText);
    expect(html).toContain('data-testid="readout-stretch"');
    expect(html).toContain('data-testid="closest-today"');
    const more = moreButton(html);
    expect(more).not.toBeNull();
    expect(more).toContain('type="button"');
    expect(more).toContain('aria-expanded="false"');
    expect(html).toContain(`>${MORE_LABEL}<`);
  });

  it("on a phone, More open shows the light line and sets aria-expanded true", () => {
    const html = render(true, true);
    expect(moreButton(html)).toContain('aria-expanded="true"');
    expect(html).toContain(readout.lightLine);
  });

  it("on desktop keeps the slider labeled, with its value text in display names", () => {
    const html = render(false);
    const slider = html.match(/<input[^>]*data-testid="track-slider"[^>]*>/);
    expect(slider).not.toBeNull();
    expect(slider![0]).toContain('aria-label="Camera track"');
    expect(slider![0]).toMatch(/aria-valuetext="All of today's NEOs, /);
  });

  it("on a phone drops the slider and keeps the row of stop buttons", () => {
    const html = render(true);
    expect(html).not.toContain('data-testid="track-slider"');
    expect(html).toContain('data-testid="track-stops"');
    expect(html).toContain(">All of today's NEOs</button>");
  });

  it("on a phone keeps the folded controls mounted but hidden until More opens", () => {
    const withControls = (initialMoreOpen: boolean) =>
      renderToStaticMarkup(
        <ReadoutPanel
          track={track}
          trackPosition={today.trackPosition}
          closestNeo={closest}
          pullbackActive={false}
          compressed={false}
          phone
          initialMoreOpen={initialMoreOpen}
          foldedControls={<span data-testid="folded-control">ruler</span>}
        />,
      );
    const fold = (html: string) =>
      html.match(/<div[^>]*data-testid="readout-more-fold"[^>]*>/)?.[0] ?? null;
    const closed = withControls(false);
    expect(closed).toContain('data-testid="folded-control"');
    expect(fold(closed)).toContain('hidden=""');
    const open = withControls(true);
    expect(open).toContain('data-testid="folded-control"');
    expect(fold(open)).not.toContain("hidden");
  });
});

describe("the readout at a NEO view (fix round 1)", () => {
  const renderView = (phone: boolean) =>
    renderToStaticMarkup(
      <ReadoutPanel
        track={track}
        trackPosition={today.trackPosition}
        closestNeo={closest}
        pullbackActive={false}
        compressed={false}
        phone={phone}
        neoViewName="(fixture close 2)"
      />,
    ).replaceAll("&#x27;", "'");

  it("names the NEO the view is beside, not the stop the track sits at", () => {
    for (const phone of [false, true]) {
      const html = renderView(phone);
      const stretch = html.match(/<p[^>]*data-testid="readout-stretch"[^>]*>([^<]*)</);
      expect(stretch![1]).toBe("Beside (fixture close 2)");
    }
  });

  it("highlights no stop on the phone's row while a NEO view is open", () => {
    expect(renderView(true)).not.toContain('aria-current="true"');
  });

  it("on a phone, puts the stretch line under More, at the panel's full width", () => {
    const html = render(true);
    expect(html.indexOf('data-testid="readout-stretch"')).toBeGreaterThan(
      html.indexOf('data-testid="readout-more"'),
    );
  });

  it("never cuts the stretch line off", () => {
    for (const phone of [false, true]) {
      const tag = render(phone).match(/<p[^>]*data-testid="readout-stretch"[^>]*>/)![0];
      expect(tag).not.toContain("truncate");
    }
  });
});

describe("the stops (ticket 16)", () => {
  it("marks no stop current when told none is (a NEO view)", () => {
    const html = renderToStaticMarkup(
      <StopsList track={track} trackPosition={today.trackPosition} layout="column" offTrack />,
    );
    expect(html).not.toContain('aria-current="true"');
  });

  // The close-pass day has all four stops.
  const closeTrack = createCameraTrack(toTrackInput(mapNeosToSpace(CLOSE_PASS_DAY), 1.6));
  const closeToday = closeTrack.trackStops.find((s) => s.kind === "today")!;
  for (const layout of ["column", "row"] as const) {
    it(`names the stops by their display names (${layout})`, () => {
      const html = renderToStaticMarkup(
        <StopsList track={closeTrack} trackPosition={closeToday.trackPosition} layout={layout} />,
      ).replaceAll("&#x27;", "'");
      for (const name of ["Earth", "Moon's orbit", "Closest NEO", "All of today's NEOs"]) {
        expect(html).toContain(`>${name}<`);
      }
      expect(html).not.toContain(">Nearest<");
      expect(html).not.toContain(">Today<");
      expect(html).not.toContain(">Moon<");
      expect(html).toMatch(/<button[^>]*aria-current="true"[^>]*>All of today's NEOs</);
    });
  }
});
