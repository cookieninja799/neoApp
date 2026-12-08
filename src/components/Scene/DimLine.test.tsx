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
  DIM_LINE_ACTIONS,
  fitKey,
  focusAfterEscape,
  nextFold,
  shownFold,
  type DimLineBarProps,
  type DimLineFold,
} from "@/components/Scene/DimLine";
import { SCENE_COLORS } from "@/components/Scene/constants";
import { LINE_TEXT, REST_HEX } from "@/components/Scene/dimLineStyle";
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
    compact: false,
    touch: false,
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
 * The names of the controls drawn on the line itself, in document order: not what the compact line
 * folds under More (cut at that fold), nor a piece kept in the page but `hidden` in this layout.
 */
function rowOrder(markup: string): string[] {
  const all = markup.match(/<div[^>]*data-testid="dim-line-row"[^>]*>([\s\S]*)$/)?.[1] ?? "";
  const row = all.split('data-testid="dim-line-more-fold"')[0];
  const names: string[] = [];
  const re =
    /<button(?![^>]*hidden="")[^>]*>([^<]*)<\/button>|data-testid="(slot-distance|slot-picker|slot-true-only-note)"/g;
  for (const m of row.matchAll(re)) names.push(m[1] ?? m[2]);
  return names;
}

/** WCAG 2 contrast ratio of two #rrggbb colors. */
function contrast(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r, g, b2] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b2;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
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

  it("is quiet at rest by color, still WCAG AA, and bright on hover, focus or an open fold; the fade in is off under reduced motion", () => {
    const row = html().match(/<div[^>]*data-testid="dim-line-row"[^>]*>/)![0];
    // No opacity on the row: dimming by opacity took the text under 4.5:1.
    expect(row).not.toMatch(/\bopacity-\d/);
    expect(row).toContain("group/line");
    expect(row).toContain('data-lit="false"');
    expect(html({ fold: "key" })).toMatch(/data-testid="dim-line-row"[^>]*data-lit="true"|data-lit="true"[^>]*data-testid="dim-line-row"/);
    expect(html({ rulerActive: true })).toContain('data-lit="true"');
    for (const button of html().match(/<button[^>]*>/g) ?? []) expect(button).toContain(LINE_TEXT);
    // Every word reads the rest color from one variable, which the line sets from REST_HEX: the
    // color tested here is the color that ships.
    expect(LINE_TEXT).toContain("text-[color:var(--dim-line-rest)]");
    expect(LINE_TEXT).not.toMatch(/#[0-9a-f]{3,6}/i);
    const wrapper = html().match(/<div[^>]*data-dim-line=""[^>]*>/)![0];
    expect(wrapper).toContain(`--dim-line-rest:${REST_HEX}`);
    // Bright on hover, on focus anywhere in the line, and while a fold is open.
    expect(LINE_TEXT).toContain("group-hover/line:text-slate-200");
    expect(LINE_TEXT).toContain("group-focus-within/line:text-slate-200");
    expect(LINE_TEXT).toContain("group-data-[lit=true]/line:text-slate-200");
    // The rest color against the Scene's background (`SCENE_COLORS.background`), at least 4.5:1.
    expect(contrast(REST_HEX, SCENE_COLORS.background)).toBeGreaterThanOrEqual(4.5);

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
      const open = byTestId({ ...over, fold }, testId);
      expect(open.props["aria-expanded"]).toBe(true);
      // aria-controls names a fold that is in the page.
      const controls = open.props["aria-controls"] as string;
      expect(html({ fold })).toContain(`id="${controls}"`);
    }
    // Closed, the readout and Key folds are not in the page, and nothing points at them.
    expect(byTestId({}, "dim-line-readout").props["aria-controls"]).toBeUndefined();
    expect(byTestId({}, "dim-line-key").props["aria-controls"]).toBeUndefined();
    // Light speed tells the truth while the light run holds its strip open.
    expect(byTestId({ rulerActive: true }, "dim-line-light").props["aria-expanded"]).toBe(true);
  });

  it("folding or unfolding never mounts a control again: every control keeps its place in one tree", () => {
    // React keeps a component (its state, its focus) while its element keeps its type and place.
    // The place of every control, as the path of (type, index) from the line's root, must be the
    // same on the full line and the compact line, More open or closed, the light strip held or not.
    const paths = (over: Partial<DimLineBarProps>) => {
      const out = new Map<string, string>();
      const visit = (node: ReactNode, path: string) => {
        if (Array.isArray(node)) {
          node.forEach((child, i) => visit(child, `${path}[${i}]`));
          return;
        }
        if (!isValidElement(node)) return;
        const el = node as ReactElement<Record<string, unknown>>;
        const type = typeof el.type === "string" ? el.type : ((el.type as { name?: string }).name ?? "?");
        const here = `${path}/${type}${el.key !== null ? `#${el.key}` : ""}`;
        const id = el.props["data-testid"];
        if (typeof id === "string") out.set(id, here);
        visit((el.props as { children?: ReactNode }).children, here);
      };
      visit(DimLineBar(props(over)), "");
      return out;
    };
    const controls = [
      "track-stops",
      "stop-today",
      "stop-earth",
      "dim-line-more",
      "dim-line-light",
      "dim-line-light-fold",
      "slot-ruler",
      "slot-distance",
      "slot-picker",
      "dim-line-readout",
      "dim-line-key",
      "tour-restart",
    ];
    const full = paths({});
    for (const over of [
      { compact: true },
      { compact: true, fold: "more" as const },
      { compact: true, fold: "light" as const },
      { compact: true, rulerActive: true },
      { fold: "light" as const },
      { fold: "readout" as const },
      { touch: true },
    ]) {
      const other = paths(over);
      for (const id of controls) {
        expect(other.get(id), `${id} in ${JSON.stringify(over)}`).toBe(full.get(id));
        expect(full.get(id), id).toBeDefined();
      }
    }
    // The true-proportion note, when shown, sits in the same place on both lines too.
    const note = { visibility: visibility({ canCompress: false }) };
    expect(paths({ ...note, compact: true }).get("slot-true-only-note")).toBe(
      paths(note).get("slot-true-only-note"),
    );
  });

  it("which fold is shown: no Distance from Earth or Key fold on the compact line, no More on the full line", () => {
    expect(shownFold("readout", true)).toBeNull();
    expect(shownFold("key", true)).toBeNull();
    expect(shownFold("more", true)).toBe("more");
    expect(shownFold("light", true)).toBe("light");
    expect(shownFold("more", false)).toBeNull();
    expect(shownFold("key", false)).toBe("key");
    expect(shownFold(null, false)).toBeNull();
  });

  it("one panel above the line at a time: while the light run holds its strip, another fold takes the spot and Light speed says so", () => {
    for (const [over, fold] of [
      [{ fold: "key" as const }, "dim-line-key-fold"],
      [{ fold: "readout" as const }, "dim-line-readout-fold"],
      [{ compact: true, fold: "more" as const }, "dim-line-more-fold"],
    ] as const) {
      const markup = html({ rulerActive: true, ...over });
      expect(markup).toMatch(new RegExp(`data-testid="${fold}"`));
      const strip = markup.match(/<div[^>]*data-testid="dim-line-light-fold"[^>]*>/)![0];
      expect(strip).toContain('hidden=""');
      const light = byTestId({ rulerActive: true, ...over }, "dim-line-light");
      expect(light.props["aria-expanded"]).toBe(false);
    }
    // With nothing else open, the strip shows and Light speed is expanded.
    expect(byTestId({ rulerActive: true }, "dim-line-light").props["aria-expanded"]).toBe(true);
  });

  it("Start the tour again's real action restarts the tour and moves focus to Skip", () => {
    tourController.skip();
    const asked: string[] = [];
    const focused: string[] = [];
    vi.stubGlobal("window", { requestAnimationFrame: (cb: FrameRequestCallback) => cb(0) });
    vi.stubGlobal("document", {
      querySelector: (selector: string) => {
        asked.push(selector);
        return { matches: () => true, focus: () => focused.push(selector) };
      },
    });
    try {
      DIM_LINE_ACTIONS.restart();
    } finally {
      vi.unstubAllGlobals();
    }
    expect(tourController.getState().phase).toBe("waiting");
    expect(asked).toEqual(['[data-testid="tour-skip"]']);
    expect(focused).toEqual(['[data-testid="tour-skip"]']);
  });

  it("focus always lands on something visible when a fold opens or closes", () => {
    // Light speed inside More: More closes around it, the strip opens, focus moves into it.
    expect(nextFold("more", "light")).toEqual({ fold: "light", focus: "dim-line-light-fold" });
    // On the full line too: the strip is the line's last piece in the page (one tree for both
    // layouts), so focus goes into it rather than leaving it past every other control.
    expect(nextFold(null, "light")).toEqual({ fold: "light", focus: "dim-line-light-fold" });
    expect(nextFold("light", "light")).toEqual({ fold: null, focus: null });
    expect(nextFold(null, "readout")).toEqual({ fold: "readout", focus: null });
    expect(nextFold("key", "key")).toEqual({ fold: null, focus: null });
    // Esc returns focus to the fold's button, or to More when that button is folded in it.
    expect(focusAfterEscape("readout", false)).toBe("dim-line-readout");
    expect(focusAfterEscape("light", false)).toBe("dim-line-light");
    expect(focusAfterEscape("light", true)).toBe("dim-line-more");
    expect(focusAfterEscape("more", true)).toBe("dim-line-more");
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
      const closedFold = html({ compact: true }).match(new RegExp(`<div[^>]*data-testid="${id}"[^>]*>`))?.[0] ?? "";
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

  it("the compact line (when the full line does not fit): the stops stay, wrap rather than overlap, and the rest is in More; folded parts stay mounted", () => {
    const closed = html({ compact: true });
    expect(rowOrder(closed)).toEqual([...STOP_NAMES, MORE_LABEL]);
    const closePass = html({ compact: true, track: closeTrack, trackPosition: 1 });
    expect(rowOrder(closePass)).toEqual([
      ...closeTrack.trackStops.map((stop) => stopDisplayName(stop.kind)),
      MORE_LABEL,
    ]);
    // Each stop takes an equal share and a long name wraps onto a second line: never printed over
    // its neighbor ("All of today's NEOsMore").
    for (const stop of closePass.match(/<button[^>]*data-testid="stop-[^"]*"[^>]*>/g) ?? []) {
      expect(stop).toContain("whitespace-normal");
      expect(stop).toContain("min-w-0");
      expect(stop).toContain("flex-1");
    }
    expect(closed).toMatch(/hidden=""[^>]*>[\s\S]*data-testid="slot-distance"/);
    // 44 px tap areas on the compact line and in More, whatever the screen.
    const open = html({ compact: true, fold: "more" });
    // The line's own buttons carry it; everything inside More (the readout's Closest today, the
    // slider, the picker, the distance labels) gets it from the panel.
    const row = open.split('data-testid="dim-line-more-fold"')[0];
    for (const button of row.match(/<button[^>]*>/g) ?? []) expect(button).toContain("min-h-11");
    expect(open).toMatch(/data-testid="dim-line-more-fold"[^>]*class="[^"]*\[&amp;_button\]:min-h-11/);
    expect(open).toMatch(/data-testid="dim-line-more-fold"[^>]*class="[^"]*\[&amp;_input\[type=range\]\]:h-11/);
    expect(open).toMatch(/data-testid="dim-line-more-fold"[^>]*class="[^"]*\[&amp;_label\]:min-h-11/);
    expect(open).toMatch(/data-testid="dim-line-more-fold"[^>]*class="[^"]*\[&amp;_select\]:min-h-11/);
    // "True" and "Compressed" are labels: 44 px wide too.
    expect(open).toMatch(/data-testid="dim-line-more-fold"[^>]*class="[^"]*\[&amp;_label\]:min-w-11/);
    // On the full line a touch screen gets 44 px too.
    for (const button of html({ touch: true }).match(/<button[^>]*>/g) ?? []) {
      expect(button).toContain("min-h-11");
    }
  });

  it("one tap: on the compact line, More opens with the distance from Earth, Closest today and every legend line already shown", () => {
    const open = html({ compact: true, fold: "more" });
    const more = open.match(/data-testid="dim-line-more-fold"[\s\S]*$/)?.[0] ?? "";
    const numbers = cameraReadout(distanceAtTrackPosition(track, today.trackPosition));
    // Tap 1 is More: these are in it, not behind a second button.
    expect(more).toContain(READOUT_HEADING);
    expect(more).toContain(numbers.kilometersText);
    expect(more).toContain(numbers.lunarText);
    expect(more).toContain(closestTodayLine(closest.name, closest.lunarDistances));
    for (const line of [legendLineFor(0), TRAILS_LEGEND, MOON_ORBIT_LABEL, TERMS.potentiallyHazardous.label]) {
      expect(more).toContain(line);
    }
    // Their toggles are kept in the page (one tree) but not drawn there: `hidden`.
    expect(more).not.toMatch(/<button(?![^>]*hidden="")[^>]*data-testid="dim-line-readout"/);
    expect(more).not.toMatch(/<button(?![^>]*hidden="")[^>]*data-testid="dim-line-key"/);
    expect(more).toMatch(/<button[^>]*data-testid="dim-line-readout"[^>]*hidden=""/);
    // Then the controls.
    expect(more).toContain(LIGHT_SPEED_LABEL);
    expect(more).toContain('data-testid="slot-distance"');
    expect(more).toContain('data-testid="slot-picker"');
    expect(more).toContain(RESTART_TOUR_LABEL);
  });

  it("every part the table puts on the line or behind one tap is there, on both lines", () => {
    for (const compact of [false, true]) {
      const places = freeExplorationPlaces(compact);
      const markup = compact
        ? [html({ compact, fold: "more" }), html({ compact, fold: "light" })].join("\n")
        : [
            html({ compact }),
            html({ compact, fold: "readout" }),
            html({ compact, fold: "key" }),
            html({ compact, fold: "light" }),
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
        expect(markup, `${part} (compact=${compact})`).toContain(evidence[part]!);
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
