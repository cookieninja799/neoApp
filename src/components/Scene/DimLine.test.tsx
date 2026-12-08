import React, { isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MOON_ORBIT_LABEL } from "@/lib/neo/overlay";
import {
  DIM_LINE_LABEL,
  LIGHT_SPEED_LABEL,
  READOUT_FOLD_LABEL,
} from "@/lib/scene/copy.dimLine";
import { legendLineFor } from "@/lib/scene/copy.mode";
import {
  KEY_LABEL,
  MORE_LABEL,
  READOUT_HEADING,
  closestTodayLine,
  stopDisplayName,
} from "@/lib/scene/copy.opening";
import { TRAILS_LEGEND } from "@/lib/scene/copy.trails";
import { RESTART_TOUR_LABEL } from "@/lib/scene/copy.tour";
import { cameraReadout, distanceAtTrackPosition } from "@/lib/scene/readout";
import { sceneStore } from "@/lib/scene/sceneState";
import { mapNeosToSpace } from "@/lib/scene/space";
import { CLOSE_PASS_DAY, FAR_DAY } from "@/lib/scene/space.fixtures";
import { createCameraTrack } from "@/lib/scene/track";
import { toTrackInput } from "@/lib/scene/trackAdapter";
import { createTourController, tourController } from "@/lib/scene/tourController";
import { planTour } from "@/lib/scene/tourPlan";
import {
  MASTER_HUD_PARTS,
  freeExplorationPlaces,
  tourVisibility,
} from "@/lib/scene/tourVisibility";
import { TERMS } from "@/lib/terms";
import {
  DimLineBar,
  createDimLineActions,
  type DimLineBarProps,
  type DimLineFold,
} from "@/components/Scene/DimLine";
import SceneHud from "@/components/Scene/SceneHud";
import SceneLegend from "@/components/Scene/SceneLegend";
import { ReadoutPanel } from "@/components/Scene/TrackReadout";

const track = createCameraTrack(toTrackInput(mapNeosToSpace(FAR_DAY), 1.6));
const today = track.trackStops.find((s) => s.kind === "today")!;
const earth = track.trackStops.find((s) => s.kind === "earth")!;
const closest = { name: "(fixture far 1)", lunarDistances: FAR_DAY[0].missDistanceLunar };
const closeTrack = createCameraTrack(toTrackInput(mapNeosToSpace(CLOSE_PASS_DAY), 1.6));
const STOP_NAMES = track.trackStops.map((stop) => stopDisplayName(stop.kind));

function visibility(over: { canCompress?: boolean; inNeoView?: boolean } = {}) {
  return tourVisibility({
    phase: "ended",
    beatId: null,
    labelException: "none",
    canCompress: over.canCompress ?? true,
    inNeoView: over.inNeoView ?? false,
  });
}

const SLOTS = {
  distance: <div data-testid="slot-distance" />,
  picker: <select data-testid="slot-picker" />,
  ruler: <div data-testid="slot-ruler" />,
  readout: (
    <ReadoutPanel
      track={track}
      trackPosition={today.trackPosition}
      closestNeo={closest}
      pullbackActive={false}
      compressed={false}
      onSelectClosest={() => {}}
    />
  ),
  legend: <SceneLegend layout={0} />,
  trueOnlyNote: <span data-testid="slot-true-only-note" />,
};

function props(over: Partial<DimLineBarProps> = {}): DimLineBarProps {
  return {
    track,
    trackPosition: today.trackPosition,
    offTrack: false,
    phone: false,
    visibility: visibility(),
    fold: null,
    rulerActive: false,
    appeared: true,
    reducedMotion: false,
    onToggleFold: () => {},
    onGoToStop: () => {},
    onRestart: () => {},
    slots: SLOTS,
    ...over,
  };
}

function html(over: Partial<DimLineBarProps> = {}): string {
  return renderToStaticMarkup(<DimLineBar {...props(over)} />).replaceAll("&#x27;", "'");
}

/** Every element in a React tree, depth first, in document order. */
function walk(node: ReactNode, out: ReactElement<Record<string, unknown>>[] = []) {
  if (Array.isArray(node)) {
    for (const child of node) walk(child, out);
    return out;
  }
  if (!isValidElement(node)) return out;
  out.push(node as ReactElement<Record<string, unknown>>);
  walk((node.props as { children?: ReactNode }).children, out);
  return out;
}

function byTestId(over: Partial<DimLineBarProps>, testId: string) {
  const found = walk(DimLineBar(props(over))).find((el) => el.props["data-testid"] === testId);
  expect(found, testId).toBeDefined();
  return found!;
}

/**
 * The names of the controls on the line itself, in document order: not what a phone folds under
 * More (cut at that fold).
 */
function rowOrder(markup: string): string[] {
  const all = markup.match(/<div[^>]*data-testid="dim-line-row"[^>]*>([\s\S]*)$/)?.[1] ?? "";
  const row = all.split('data-testid="dim-line-more-fold"')[0];
  const names: string[] = [];
  const re =
    /<button[^>]*>([^<]*)<\/button>|data-testid="(slot-distance|slot-picker|slot-true-only-note)"/g;
  for (const m of row.matchAll(re)) names.push(m[1] ?? m[2]);
  return names;
}

afterEach(() => {
  tourController.restart();
  sceneStore.setDistanceMode(0);
  vi.restoreAllMocks();
});

describe("DimLine (guided-tour 03): one dim line of controls on the bottom edge", () => {
  it("is a labeled region of real buttons, in the stated order, every one reached by Tab", () => {
    const markup = html();
    expect(markup).toMatch(new RegExp(`<nav[^>]*aria-label="${DIM_LINE_LABEL}"`));
    // The far day has three stops (no Closest NEO stop short of Today); the close-pass day four.
    expect(STOP_NAMES).toEqual(["Earth", "Moon's orbit", "All of today's NEOs"]);
    expect(rowOrder(html({ track: closeTrack, trackPosition: 1 })).slice(0, 4)).toEqual(
      closeTrack.trackStops.map((stop) => stopDisplayName(stop.kind)),
    );
    expect(closeTrack.trackStops).toHaveLength(4);
    // By display name (moved from the old stops column's test): never "Nearest", "Today", "Moon".
    expect(rowOrder(html({ track: closeTrack, trackPosition: 1 })).slice(0, 4)).toEqual([
      "Earth",
      "Closest NEO",
      "Moon's orbit",
      "All of today's NEOs",
    ]);
    expect(rowOrder(markup)).toEqual([
      ...STOP_NAMES,
      LIGHT_SPEED_LABEL,
      "slot-distance",
      "slot-picker",
      READOUT_FOLD_LABEL,
      KEY_LABEL,
      RESTART_TOUR_LABEL,
    ]);
    // Real buttons: type="button", never taken out of the tab order.
    for (const button of markup.match(/<button[^>]*>/g) ?? []) {
      expect(button).toContain('type="button"');
      expect(button).not.toContain('tabindex="-1"');
      expect(button).not.toMatch(/\sdisabled/);
    }
  });

  it("marks the stop the camera is at, and none at a NEO view", () => {
    const atToday = html();
    expect(atToday).toMatch(/<button[^>]*aria-current="true"[^>]*>All of today's NEOs</);
    const atView = html({ offTrack: true, visibility: visibility({ inNeoView: true, canCompress: false }) });
    expect(atView).not.toContain('aria-current="true"');
  });

  it("the Earth stop button reveals Earth's label while focused (data-reveals)", () => {
    expect(html()).toMatch(/<button[^>]*data-reveals="earth"[^>]*>Earth</);
  });

  it("dims at rest and comes to full brightness on hover or focus; the fade in is off under reduced motion", () => {
    const row = html().match(/<div[^>]*data-testid="dim-line-row"[^>]*>/)![0];
    expect(row).toContain("opacity-60");
    expect(row).toContain("hover:opacity-100");
    expect(row).toContain("focus-within:opacity-100");

    const before = html({ appeared: false }).match(/<div[^>]*data-dim-line=""[^>]*>/)![0];
    expect(before).toContain("opacity-0");
    expect(before).toContain("transition-opacity");
    const reduced = html({ appeared: false, reducedMotion: true }).match(
      /<div[^>]*data-dim-line=""[^>]*>/,
    )![0];
    expect(reduced).not.toContain("opacity-0");
    expect(reduced).not.toContain("transition-opacity");
  });

  it("Start the tour again restarts the tour at beat 1; the stops move the camera", () => {
    const controller = createTourController(
      planTour({
        neos: FAR_DAY,
        phone: false,
        reducedMotion: false,
        viewport: { width: 1280, height: 800 },
      }),
      () => 1000,
    );
    controller.skip();
    expect(controller.getState().phase).toBe("ended");
    const goToStop = vi.fn();
    const focusSkip = vi.fn();
    const actions = createDimLineActions({
      tour: controller,
      track: { goToStop },
      focusSkip,
    });

    const restart = byTestId({ onRestart: actions.restart }, "tour-restart");
    (restart.props.onClick as () => void)();
    expect(controller.getState().phase).toBe("waiting");
    expect(controller.getState().beat?.id).toBe("intro");
    expect(focusSkip).toHaveBeenCalledTimes(1);

    for (const stop of track.trackStops) {
      const button = byTestId({ onGoToStop: actions.goToStop }, `stop-${stop.id}`);
      (button.props.onClick as () => void)();
      expect(goToStop).toHaveBeenLastCalledWith(stop.id);
    }
    expect(goToStop).toHaveBeenCalledTimes(track.trackStops.length);
  });

  it("each fold opens with one press of its button", () => {
    const toggled: DimLineFold[] = [];
    const over = { onToggleFold: (fold: DimLineFold) => toggled.push(fold) };
    for (const [testId, fold] of [
      ["dim-line-light", "light"],
      ["dim-line-readout", "readout"],
      ["dim-line-key", "key"],
    ] as const) {
      const button = byTestId(over, testId);
      expect(button.props["aria-expanded"]).toBe(false);
      (button.props.onClick as () => void)();
      expect(toggled.at(-1)).toBe(fold);
      expect(byTestId({ ...over, fold }, testId).props["aria-expanded"]).toBe(true);
    }
  });

  it("one tap away: the distance from Earth to your view and Closest today (Distance from Earth), each legend line (Key)", () => {
    const closed = html();
    expect(closed).not.toContain(READOUT_HEADING);
    expect(closed).not.toContain(TRAILS_LEGEND);

    const readout = html({ fold: "readout" });
    const numbers = cameraReadout(distanceAtTrackPosition(track, today.trackPosition));
    expect(readout).toContain(READOUT_HEADING);
    expect(readout).toContain(numbers.kilometersText);
    expect(readout).toContain(numbers.lunarText);
    expect(readout).toContain(closestTodayLine(closest.name, closest.lunarDistances));

    const key = html({ fold: "key" });
    expect(key).toContain(legendLineFor(0));
    expect(key).toContain(TRAILS_LEGEND);
    expect(key).toContain(MOON_ORBIT_LABEL);
    expect(key).toContain(TERMS.potentiallyHazardous.label);

    const light = html({ fold: "light" });
    expect(light).toContain('data-testid="slot-ruler"');
  });

  it("keeps the ruler mounted while closed, and shows it while the light run plays or is paused", () => {
    const closed = html();
    // Mounted (its keys and reduced-motion sync keep running), out of sight and out of the tab order.
    expect(closed).toMatch(/<div[^>]*hidden=""[^>]*><div data-testid="slot-ruler"/);
    // A display class (`flex`) outranks the `hidden` attribute in the page's CSS: a closed fold
    // carries Tailwind's `hidden` class too, and no `flex`.
    for (const id of ["dim-line-light-fold", "dim-line-more-fold"]) {
      const closedFold = html({ phone: true }).match(new RegExp(`<div[^>]*data-testid="${id}"[^>]*>`))?.[0] ?? "";
      const classes = (closedFold.match(/class="([^"]*)"/)?.[1] ?? "").split(/\s+/);
      expect(classes).toContain("hidden");
      expect(classes).not.toContain("flex");
    }
    const running = html({ rulerActive: true });
    expect(running).not.toMatch(/hidden=""[^>]*><div data-testid="slot-ruler"/);
    expect(running).toContain('data-testid="slot-ruler"');
  });

  it("controls only where they apply: the distance control at the overview stops, its note elsewhere; no light run or picker at a NEO view", () => {
    const earthStop = html({
      trackPosition: earth.trackPosition,
      visibility: visibility({ canCompress: false }),
    });
    expect(rowOrder(earthStop)).toContain("slot-true-only-note");
    // Still mounted (it holds the session's choice and moves the layout), out of sight.
    expect(earthStop).toMatch(/hidden=""[^>]*><div data-testid="slot-distance"/);

    const neoView = html({
      offTrack: true,
      visibility: visibility({ inNeoView: true, canCompress: false }),
    });
    const names = rowOrder(neoView);
    expect(names).not.toContain(LIGHT_SPEED_LABEL);
    expect(names).not.toContain("slot-picker");
    expect(names).toContain("slot-true-only-note");
    expect(names).toContain(RESTART_TOUR_LABEL);
  });

  it("on a phone the stops stay and the rest folds under More, never shrinks; folded parts stay mounted", () => {
    const closed = html({ phone: true });
    expect(rowOrder(closed)).toEqual([...STOP_NAMES, MORE_LABEL]);
    const closePass = html({ phone: true, track: closeTrack, trackPosition: 1 });
    expect(rowOrder(closePass)).toEqual([
      ...closeTrack.trackStops.map((stop) => stopDisplayName(stop.kind)),
      MORE_LABEL,
    ]);
    expect(closed).toMatch(/hidden=""[^>]*>[\s\S]*data-testid="slot-distance"/);
    // 44 px tap areas on the phone.
    for (const button of closed.match(/<button[^>]*>/g) ?? []) {
      expect(button).toContain("min-h-11");
    }

    const open = html({ phone: true, fold: "more" });
    const more = open.match(/data-testid="dim-line-more-fold"[\s\S]*$/)?.[0] ?? "";
    expect(more).toContain(LIGHT_SPEED_LABEL);
    expect(more).toContain('data-testid="slot-distance"');
    expect(more).toContain('data-testid="slot-picker"');
    expect(more).toContain(READOUT_FOLD_LABEL);
    expect(more).toContain(KEY_LABEL);
    expect(more).toContain(RESTART_TOUR_LABEL);
  });

  it("every part the table puts on the line or behind one of its folds is there", () => {
    for (const phone of [false, true]) {
      const places = freeExplorationPlaces(phone);
      const markup = [
        html({ phone, fold: phone ? "more" : null }),
        html({ phone, fold: "readout" }),
        html({ phone, fold: "key" }),
        html({ phone, fold: "light" }),
      ].join("\n");
      const evidence: Record<(typeof MASTER_HUD_PARTS)[number], string | null> = {
        distanceFromEarth: READOUT_HEADING,
        lightLine: "Light from Earth takes",
        stretchLine: 'data-testid="readout-stretch"',
        stopCaption: 'data-testid="track-readout"', // the readout shows the caption where it adds to "Closest today"
        closestToday: 'data-testid="closest-today"',
        slider: 'data-testid="track-slider"',
        stops: 'data-testid="track-stops"',
        legendLayoutLine: legendLineFor(0),
        legendTrailsLine: TRAILS_LEGEND,
        legendMoonOrbit: MOON_ORBIT_LABEL,
        legendPotentiallyHazardous: TERMS.potentiallyHazardous.label,
        lightRun: 'data-testid="slot-ruler"',
        distanceControl: 'data-testid="slot-distance"',
        neoPicker: 'data-testid="slot-picker"',
        neoViewCard: null,
        restartTour: RESTART_TOUR_LABEL,
        neosList: null,
      };
      for (const part of MASTER_HUD_PARTS) {
        const place = places[part];
        if (place !== "line" && place !== "line-fold") continue;
        expect(markup, `${part} (phone=${phone})`).toContain(evidence[part]!);
      }
    }
  });

  it("is absent while the tour runs and present once it has ended", () => {
    expect(renderToStaticMarkup(<SceneHud escapeEnabled />)).not.toContain('data-testid="dim-line"');
    tourController.stepForward();
    expect(renderToStaticMarkup(<SceneHud escapeEnabled />)).not.toContain('data-testid="dim-line"');
    tourController.skip();
    tourController.layoutSettled();
    const ended = renderToStaticMarkup(<SceneHud escapeEnabled />);
    expect(ended).toContain('data-testid="dim-line"');
    // The cards are gone: no readout, stops column or legend at rest.
    expect(ended).not.toContain('data-testid="track-readout"');
    expect(ended).not.toContain('data-testid="scene-legend"');
    expect(ended).not.toContain('data-testid="hud-stops"');
  });
});
