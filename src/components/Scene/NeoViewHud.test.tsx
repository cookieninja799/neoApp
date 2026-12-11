import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  captionHasMoreBelow,
  NeoViewCaptionFrame,
  NeoViewCard,
  TwoDiscs,
} from "@/components/Scene/NeoViewHud";
import { TWO_DISCS_LARGER_PX } from "@/lib/scene/neoView";
import { WORKED_FROM_NOTE } from "@/lib/scene/copy";
import {
  CAPTION_MORE_LABEL,
  classificationLine,
  DISC_EARTH_LABEL,
  DISC_MOON_LABEL,
  NASA_WATCH_LABEL,
  NASA_WATCH_URL,
  passLine,
  PHA_BADGE_LABEL,
  twoDiscsDescription,
} from "@/lib/scene/copy.tourRock";
import { WHAT_IS_DRAWN_LABEL, viewingScaleNote } from "@/lib/scene/copy.view";
import { registerNeos } from "@/lib/scene/neoViewControl";
import {
  apparentRatioToFullMoon,
  EARTH_RADII_PER_LUNAR_DISTANCE,
  mapNeosToSpace,
} from "@/lib/scene/space";
import { FAR_DAY } from "@/lib/scene/space.fixtures";
import { createCameraTrack, NEO_VIEW_CAPTION_LAYOUT, neoViewCaptionCss } from "@/lib/scene/track";
import { toTrackInput } from "@/lib/scene/trackAdapter";

// The card tags a number NASA's only when the day is known; register it before anything renders.
registerNeos(FAR_DAY);

const track = createCameraTrack(toTrackInput(mapNeosToSpace(FAR_DAY), 390 / 844));
const stop = track.neoStops[0];

function render(initialOpen: boolean): string {
  return renderToStaticMarkup(
    <NeoViewCard track={track} stop={stop} initialOpen={initialOpen} />,
  ).replaceAll("&#x27;", "'");
}

const count = (html: string, text: string) => html.split(`>${text}<`).length - 1;

describe("the NEO view card, closed (ticket 18)", () => {
  const html = render(false);

  it("shows the name, Miss distance and speed with their NASA tags", () => {
    expect(html).toContain("Miss distance:");
    expect(html).toContain("Speed:");
    // The caption, the Miss distance and the speed each carry one.
    expect(count(html, "NASA")).toBe(3);
  });

  it("shows every drawn tag: the view's shape and spin, the rock's size, and the drawn line", () => {
    expect(html).toContain("View, shape and spin:");
    expect(count(html, "drawn")).toBe(3);
    expect(html).toContain('data-testid="neo-view-scale"');
  });

  it("has one toggle, a button, saying what opens, closed", () => {
    const toggle = html.match(/<button[^>]*data-testid="neo-view-toggle"[^>]*>[^<]*/);
    expect(toggle).not.toBeNull();
    expect(toggle![0]).toContain('aria-expanded="false"');
    expect(toggle![0]).toContain('type="button"');
    expect(toggle![0]).toContain(WHAT_IS_DRAWN_LABEL);
  });

  // Changed in guided tour 05: the drawn line moved out of the fold (the ticket shows it beside the
  // rock, tagged `drawn`); the Earth sentence and the working note stay behind the toggle.
  it("does not show the Earth sentence or the working note, shows the drawn line, and leaves the step buttons", () => {
    expect(html).not.toContain("neo-view-earth-direction");
    expect(html).toContain("neo-view-drawn-note");
    expect(html.split(viewingScaleNote(stop.viewingScale)).length - 1).toBe(1);
    expect(html).not.toContain(WORKED_FROM_NOTE);
    expect(html).toContain('data-testid="neo-view-prev"');
    expect(html).toContain('data-testid="neo-view-next"');
    expect(html).toContain('data-testid="neo-view-back"');
  });

  // Changed in guided tour 05: the card no longer has the fixed budget height (ticket 18); it fills
  // at most the caption's box, which the pose keeps clear of the rock.
  it("caps the card at the caption's box and scrolls inside it", () => {
    expect(html).toContain("max-h-full");
    expect(html).toContain("overflow-y-auto");
    expect(html).toContain(`data-caption-side="${stop.layout.captionSide}"`);
  });
});

describe("the caption beside the rock (guided tour 05)", () => {
  const html = render(false);
  const moonRatio = apparentRatioToFullMoon(stop.earthAngularDiameterRad);

  it("places the caption in the pose's box: the bottom edge on a phone, a column beside the rock on a desktop", () => {
    const phone = renderToStaticMarkup(<NeoViewCaptionFrame side="bottom">x</NeoViewCaptionFrame>);
    expect(phone).toContain(`top:${NEO_VIEW_CAPTION_LAYOUT.phone.topFraction * 100}%`);
    expect(phone).toContain(`bottom:${NEO_VIEW_CAPTION_LAYOUT.phone.bottomPx}px`);
    const left = renderToStaticMarkup(<NeoViewCaptionFrame side="left">x</NeoViewCaptionFrame>);
    expect(left).toContain(`left:${NEO_VIEW_CAPTION_LAYOUT.desktop.insetX * 100}%`);
    expect(left).toContain(`width:${NEO_VIEW_CAPTION_LAYOUT.desktop.width * 100}%`);
    const right = renderToStaticMarkup(<NeoViewCaptionFrame side="right">x</NeoViewCaptionFrame>);
    expect(right).toContain(`right:${NEO_VIEW_CAPTION_LAYOUT.desktop.insetX * 100}%`);
  });

  it("renders exactly the place the pose is solved against, for every side", () => {
    for (const side of ["left", "right", "bottom"] as const) {
      const markup = renderToStaticMarkup(<NeoViewCaptionFrame side={side}>x</NeoViewCaptionFrame>);
      const style = markup.match(/style="([^"]*)"/)![1];
      const rendered = Object.fromEntries(
        style.split(";").filter(Boolean).map((pair) => pair.split(":") as [string, string])
      );
      expect(rendered, side).toEqual(neoViewCaptionCss(side));
    }
  });

  // Fix round 1: the list of today's NEOs (z-20) and the NEO panel (z-30) open over the caption.
  it("sits under the list of today's NEOs and the NEO panel", () => {
    const markup = renderToStaticMarkup(<NeoViewCaptionFrame side="right">x</NeoViewCaptionFrame>);
    expect(markup).toMatch(/class="[^"]*\bz-10\b/);
  });

  it("rings a disc under 2 px on the size where it is under 2 px", () => {
    // At a ratio of 0.06 Earth's disc is 2.4 px on a desktop (no ring) and 1.68 px on a phone (ring).
    const markup = renderToStaticMarkup(<TwoDiscs moonRatio={0.06} />);
    const ring = markup.match(/data-testid="neo-view-disc-earth-ring" class="([^"]*)"/);
    expect(ring).not.toBeNull();
    expect(ring![1].split(" ")).toEqual(expect.arrayContaining(["block", "sm:hidden"]));
    expect(markup).not.toContain("neo-view-disc-moon-ring");
    // Below 2 px on both: ringed on both.
    const tiny = renderToStaticMarkup(<TwoDiscs moonRatio={0.01} />);
    const both = tiny.match(/data-testid="neo-view-disc-earth-ring" class="([^"]*)"/);
    expect(both![1].split(" ")).toEqual(expect.arrayContaining(["block", "sm:block"]));
    // The rendered sizes: the larger fixed, the smaller at the ratio.
    expect(markup).toContain(`--d-phone:${TWO_DISCS_LARGER_PX.phone * 0.06}px`);
    expect(markup).toContain(`--d-desktop:${TWO_DISCS_LARGER_PX.desktop * 0.06}px`);
    expect(markup).toContain(`--d-desktop:${TWO_DISCS_LARGER_PX.desktop}px`);
  });

  it("shows a cue while there is more of the caption below, until the visitor scrolls to its end", () => {
    expect(captionHasMoreBelow({ scrollTop: 0, scrollHeight: 400, clientHeight: 250 })).toBe(true);
    expect(captionHasMoreBelow({ scrollTop: 146, scrollHeight: 400, clientHeight: 250 })).toBe(true);
    expect(captionHasMoreBelow({ scrollTop: 150, scrollHeight: 400, clientHeight: 250 })).toBe(false);
    expect(captionHasMoreBelow({ scrollTop: 0, scrollHeight: 250, clientHeight: 250 })).toBe(false);
    // Rendered, hidden until a measure on the client finds more below.
    expect(html).toMatch(/data-testid="neo-view-caption-more" hidden=""/);
    expect(count(html, CAPTION_MORE_LABEL)).toBe(1);
  });

  it("draws the two discs as one image with a text equivalent, their labels not read twice", () => {
    const figure = html.match(/<div role="img" aria-label="([^"]*)" data-testid="neo-view-two-discs"/);
    expect(figure).not.toBeNull();
    expect(figure![1]).toBe(twoDiscsDescription(moonRatio).replaceAll("'", "'"));
    expect(html).toMatch(/data-testid="neo-view-two-discs"[^>]*><span aria-hidden="true"/);
    expect(count(html, DISC_MOON_LABEL)).toBe(1);
    expect(count(html, DISC_EARTH_LABEL)).toBe(1);
  });

  it("states how far it passes against the Moon's distance, NASA's classification, and the link out, each once", () => {
    const lunar = stop.neoDistance / EARTH_RADII_PER_LUNAR_DISTANCE;
    expect(count(html, passLine(lunar))).toBe(1);
    expect(html.split(classificationLine(false)).length - 1).toBe(1);
    expect(html).toContain(`href="${NASA_WATCH_URL}"`);
    expect(html).toContain('rel="noopener noreferrer"');
    expect(count(html, NASA_WATCH_LABEL)).toBe(1);
    expect(html).not.toContain("neo-view-pha-badge");
  });

  it("shows the gold badge and the classification's meaning for a Potentially hazardous rock", () => {
    const hazardous = track.neoStops.find((s) => s.neoId === "fx-far-2")!;
    const markup = renderToStaticMarkup(<NeoViewCard track={track} stop={hazardous} />).replaceAll(
      "&#x27;",
      "'"
    );
    expect(markup).toContain('data-testid="neo-view-pha-badge"');
    expect(markup).toContain(classificationLine(true));
    const badge = markup.match(/data-testid="neo-view-pha-badge"[^>]*class="([^"]*)"[^>]*>([^<]*)</)
      ?? markup.match(/class="([^"]*)"[^>]*data-testid="neo-view-pha-badge"[^>]*>([^<]*)</);
    expect(badge).not.toBeNull();
    expect(badge![2]).toBe(PHA_BADGE_LABEL);
    expect(badge![1]).toMatch(/\bamber-/);
  });

  it("opens NASA's page in a new tab", () => {
    expect(html).toMatch(new RegExp(`href="${NASA_WATCH_URL}"[^>]*target="_blank"`));
  });
});

describe("the NEO view card, open", () => {
  const html = render(true);

  it("sets aria-expanded true and shows the Earth sentence, the prose and the working note", () => {
    expect(html).toMatch(/<button[^>]*data-testid="neo-view-toggle"[^>]*aria-expanded="true"/);
    expect(html).toContain("neo-view-earth-direction");
    expect(html).toContain(viewingScaleNote(stop.viewingScale));
    expect(html).toContain(WORKED_FROM_NOTE);
  });

  it("puts the opened text at the card's top, where it shows without scrolling (fix round 2)", () => {
    const fold = html.indexOf('data-testid="neo-view-fold"');
    expect(fold).toBeGreaterThan(-1);
    expect(fold).toBeLessThan(html.indexOf('data-testid="neo-view-caption"'));
    expect(fold).toBeLessThan(html.indexOf('data-testid="neo-view-buttons"'));
  });

  it("keeps the toggle and the step buttons in view while the open text scrolls (fix round 1)", () => {
    const row = html.match(/<div[^>]*data-testid="neo-view-buttons"[^>]*>/);
    expect(row).not.toBeNull();
    expect(row![0]).toContain("sticky");
    // Down over the card's bottom padding, so no text shows below the buttons.
    expect(row![0]).toContain("-bottom-1.5");
    expect(row![0]).toContain("sm:-bottom-2");
  });

  it("keeps the same drawn tags in the same place", () => {
    expect(count(html, "drawn")).toBeGreaterThanOrEqual(2);
    expect(html).toContain('data-testid="neo-view-scale"');
  });
});
