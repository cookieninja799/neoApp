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
  attachLineFit,
  commitLineFit,
  foldAcrossLayout,
  focusPlace,
  fullLineWidth,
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

/** Just enough of the DOM for `fullLineWidth` (no DOM library in this repo). */
class FakeNode {
  static throwOnMeasure = false;
  static created: FakeNode[] = [];
  attrs: Record<string, string>;
  style: Record<string, string> = {};
  classes = new Set<string>(["min-w-11"]);
  children: FakeNode[];
  parent: FakeNode | null = null;
  inert = false;
  hidden: boolean;
  position: string;
  constructor(attrs: Record<string, string> = {}, opts: { hidden?: boolean; position?: string } = {}, kids: FakeNode[] = []) {
    this.attrs = { ...attrs };
    this.hidden = opts.hidden ?? false;
    this.position = opts.position ?? "static";
    this.children = kids;
    for (const k of kids) k.parent = this;
  }
  get classList() {
    return { remove: (c: string) => this.classes.delete(c) };
  }
  setAttribute(k: string, v: string) {
    this.attrs[k] = v;
  }
  removeAttribute(k: string) {
    delete this.attrs[k];
  }
  hasAttribute(k: string) {
    return k in this.attrs;
  }
  cloneNode(): FakeNode {
    const copy = new FakeNode(this.attrs, { hidden: this.hidden, position: this.position }, this.children.map((c) => c.cloneNode()));
    copy.classes = new Set(this.classes);
    return copy;
  }
  get descendants(): FakeNode[] {
    return this.children.flatMap((c) => [c, ...c.descendants]);
  }
  querySelectorAll() {
    return this.descendants;
  }
  querySelector(sel: string): FakeNode | null {
    const key = sel.includes("track-stops") ? "stops" : sel.includes("data-dim-line-pieces") ? "pieces" : null;
    return this.descendants.find((d) => d.attrs["data-label"] === key) ?? null;
  }
  append(child: FakeNode) {
    child.parent = this;
    this.children.push(child);
  }
  remove() {
    if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this);
    this.parent = null;
  }
  getBoundingClientRect() {
    if (FakeNode.throwOnMeasure) throw new Error("measure failed");
    return { width: 321 };
  }
}

/** A row like the line's: the stops, then More's pieces (one hidden for the content, one full-only, one a fold). */
function fakeRow(): FakeNode {
  vi.stubGlobal("HTMLElement", FakeNode);
  vi.stubGlobal("document", {
    createElement: () => {
      const node = new FakeNode();
      FakeNode.created.push(node);
      return node;
    },
  });
  vi.stubGlobal("window", { getComputedStyle: (n: FakeNode) => ({ position: n.position }) });
  const stops = new FakeNode({ "data-testid": "track-stops", "data-label": "stops", id: "x" }, {}, [
    new FakeNode({ "data-testid": "stop-earth", name: "n", id: "y" }),
  ]);
  const pieces = new FakeNode({ "data-label": "pieces" }, {}, [
    new FakeNode({ "data-testid": "dim-line-light", "data-label": "light" }),
    new FakeNode({ "data-label": "distance" }, { hidden: true }),
    new FakeNode({ "data-testid": "dim-line-key", "data-label": "key", "data-full-only": "" }, { hidden: true }),
    new FakeNode({ "data-label": "fold" }, { position: "absolute" }),
  ]);
  return new FakeNode({}, {}, [stops, pieces]);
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
  vi.unstubAllGlobals();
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
        if (typeof el.type === "function") out.set(`type:${(el.type as { name: string }).name}`, here);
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
      { touch: true },
    ]) {
      const other = paths(over);
      for (const id of controls) {
        expect(other.get(id), `${id} in ${JSON.stringify(over)}`).toBe(full.get(id));
        expect(full.get(id), id).toBeDefined();
      }
    }
    // The readout (with its slider) and the legend: the same place in the "Distance from Earth"
    // and Key folds on the full line as in More's numbers on the compact line.
    const readout = (over: Partial<DimLineBarProps>) => paths(over).get("type:ReadoutPanel");
    const legend = (over: Partial<DimLineBarProps>) => paths(over).get("type:SceneLegend");
    expect(readout({ fold: "readout" })).toBeDefined();
    expect(readout({ compact: true, fold: "more" })).toBe(readout({ fold: "readout" }));
    expect(legend({ compact: true, fold: "more" })).toBe(legend({ fold: "key" }));
    // The true-proportion note, when shown, sits in the same place on both lines too.
    const note = { visibility: visibility({ canCompress: false }) };
    expect(paths({ ...note, compact: true }).get("slot-true-only-note")).toBe(
      paths(note).get("slot-true-only-note"),
    );
  });

  it("crossing the fold point under the visitor: the control they hold stays focused, its container open; a fold the layout hides is cleared", () => {
    // 1024 px far: the slider in "Distance from Earth", PageDown to the Earth stop: compact, More open.
    expect(foldAcrossLayout("readout", true, "readout", null)).toEqual({ fold: "more", focus: null, held: null });
    // Compact at the Earth stop, More open, the slider held, PageUp: full, "Distance from Earth" open.
    expect(foldAcrossLayout("more", false, "readout", null)).toEqual({ fold: "readout", focus: null, held: null });
    // A legend line held in More: the Key fold on the full line.
    expect(foldAcrossLayout("more", false, "legend", null).fold).toBe("key");
    expect(foldAcrossLayout("key", true, "legend", null).fold).toBe("more");
    // 1150 px close: Key open, Earth pressed (focus on the stop): compact, and Key is cleared, so
    // back at Today it does not open by itself.
    expect(foldAcrossLayout("key", true, "stop", null)).toEqual({ fold: null, focus: null, held: null });
    expect(foldAcrossLayout(null, false, "stop", null)).toEqual({ fold: null, focus: null, held: null });
    // A compact line's More, left open, is cleared on the full line (it has no More).
    expect(foldAcrossLayout("more", false, "other", null).fold).toBeNull();
    // Resize with a control on the line held (Light speed, the radios, the picker, Start the
    // tour again): compact, More open around it; back, on the line again.
    expect(foldAcrossLayout(null, true, "piece", null)).toEqual({ fold: "more", focus: null, held: null });
    expect(foldAcrossLayout("more", false, "piece", null)).toEqual({ fold: null, focus: null, held: null });
    // "Distance from Earth" or Key held: More (opened) takes focus, and gives it back.
    const away = foldAcrossLayout(null, true, "toggle-key", null);
    expect(away).toEqual({ fold: "more", focus: "dim-line-more", held: "dim-line-key" });
    expect(foldAcrossLayout("more", false, "more", away.held)).toEqual({ fold: null, focus: "dim-line-key", held: null });
    expect(foldAcrossLayout(null, true, "toggle-readout", null).held).toBe("dim-line-readout");
    // The light strip is in both layouts: held, it stays open.
    expect(foldAcrossLayout("light", true, "strip", null).fold).toBe("light");
    expect(foldAcrossLayout("light", false, "strip", null).fold).toBe("light");
    expect(foldAcrossLayout("light", true, "stop", null).fold).toBe("light");
  });

  it("a measurement across the fold point opens the held control's container in the same commit, clears a hidden fold, and moves focus only when it must", () => {
    const run = (live: { compact: boolean; fold: DimLineFold | null; held: string | null; measured?: boolean }, place: Parameters<typeof foldAcrossLayout>[2], fit: { room: number; need: number }) => {
      const log: string[] = [];
      let inFlush = false;
      commitLineFit(fit, {
        live: Object.assign(live, { measured: live.measured ?? true, settling: false }) as typeof live & {
          measured: boolean;
          settling: boolean;
        },
        place: () => place,
        setFit: () => log.push(`fit${inFlush ? " (in the commit)" : ""}`),
        setFold: (f) => log.push(`fold ${f}${inFlush ? " (in the commit)" : ""}`),
        flush: (fn) => {
          inFlush = true;
          fn();
          inFlush = false;
        },
        focus: (id) => log.push(`focus ${id}`),
      });
      return log;
    };
    // The slider held in "Distance from Earth", the line folds: More, in the same commit.
    const held = { compact: false, fold: "readout" as DimLineFold | null, held: null };
    expect(run(held, "readout", { room: 1000, need: 1086 })).toEqual(["fit (in the commit)", "fold more (in the commit)"]);
    // Key open, the Earth stop pressed (focus on the stop): Key is cleared.
    expect(run({ compact: false, fold: "key", held: null }, "stop", { room: 1000, need: 1086 })).toEqual([
      "fit (in the commit)",
      "fold null (in the commit)",
    ]);
    // A full-line toggle held: More opens and takes focus; the toggle is remembered, and gets it back.
    const live = { compact: false, fold: null as DimLineFold | null, held: null as string | null };
    expect(run(live, "toggle-key", { room: 800, need: 990 })).toEqual(["fit (in the commit)", "fold more (in the commit)", "focus dim-line-more"]);
    expect(live.held).toBe("dim-line-key");
    expect(run({ ...live, compact: true, fold: "more" }, "more", { room: 1024, need: 990 })).toEqual([
      "fit (in the commit)",
      "fold null (in the commit)",
      "focus dim-line-key",
    ]);
    // The first measurement is the line finding its layout, not a change under the visitor:
    // after Skip, with focus on Start the tour again, folding at once opens nothing.
    expect(run({ compact: false, fold: null, held: null, measured: false }, "piece", { room: 366, need: 990 })).toEqual(["fit (in the commit)"]);
    // No crossing (the same layout): the fold and focus are left alone.
    expect(run({ compact: false, fold: "readout", held: null }, "readout", { room: 1280, need: 990 })).toEqual(["fit (in the commit)"]);
  });

  it("the line's measurements in a row, on one live object: the first finds the layout, a later one across the fold point is the visitor's", () => {
    const log: string[] = [];
    const live = { compact: false, fold: "readout" as DimLineFold | null, held: null as string | null, measured: false, settling: false };
    const env = {
      live,
      place: () => "readout" as const,
      setFit: () => log.push("fit"),
      setFold: (f: DimLineFold | null) => log.push(`fold ${f}`),
      flush: (fn: () => void) => fn(),
      focus: (id: string) => log.push(`focus ${id}`),
    };
    // The first: the full line fits. It is the line finding its layout, and it says so.
    commitLineFit({ room: 1000, need: 990 }, env);
    expect(live.measured).toBe(true);
    // The second crosses the fold point under the held slider: More opens around it.
    commitLineFit({ room: 1000, need: 1086 }, env);
    expect(log).toEqual(["fit", "fit", "fold more"]);
  });

  it("while the tour's end settles the layout, and at the first measurement after, the line is still finding its layout: More never opens by itself after Skip", () => {
    const log: string[] = [];
    // After Skip at 1024 px on a coarse pointer, close day: focus on Start the tour again.
    const live = { compact: false, fold: null as DimLineFold | null, held: null as string | null, measured: false, settling: true };
    const env = {
      live,
      place: () => "piece" as const,
      setFit: () => log.push("fit"),
      setFold: (f: DimLineFold | null) => log.push(`fold ${f}`),
      flush: (fn: () => void) => fn(),
      focus: (id: string) => log.push(`focus ${id}`),
    };
    commitLineFit({ room: 1000, need: 990 }, env);
    // A resize while it settles crosses, and opens nothing.
    commitLineFit({ room: 900, need: 990 }, env);
    expect(live.measured).toBe(false);
    expect(log).toEqual(["fit", "fit"]);
    // Settled: the distance control is in, and the line no longer fits. That measurement finds
    // the layout too (the tour's end changed what the line holds, not the visitor).
    live.settling = false;
    commitLineFit({ room: 1000, need: 1086 }, env);
    expect(log).toEqual(["fit", "fit", "fit"]);
    expect(live.measured).toBe(true);
    // From then on a crossing is the visitor's (here the window widened, the full line back).
    live.compact = true;
    live.fold = "more";
    commitLineFit({ room: 1200, need: 1086 }, env);
    expect(log).toEqual(["fit", "fit", "fit", "fit", "fold null"]);
  });

  it("where focus is, read from the line's own tree: the readout's and the legend's parts, the stops, the strip, the toggles, More", () => {
    // A small tree of the line's real elements (no DOM library): attribute selectors only.
    type Node = { props: Record<string, unknown>; parent: Node | null };
    const nodes: Node[] = [];
    const build = (node: ReactNode, parent: Node | null) => {
      if (Array.isArray(node)) {
        for (const child of node) build(child, parent);
        return;
      }
      if (!isValidElement(node)) return;
      const me: Node = { props: node.props as Record<string, unknown>, parent };
      nodes.push(me);
      build((node.props as { children?: ReactNode }).children, me);
    };
    const matches = (n: Node, selector: string) => {
      const m = selector.match(/^\[([\w-]+)(?:="([^"]*)")?\]$/);
      if (!m) throw new Error(`selector ${selector}`);
      const value = n.props[m[1]];
      return value !== undefined && (m[2] === undefined || String(value) === m[2]);
    };
    const el = (n: Node | null): Element | null =>
      n &&
      ({
        getAttribute: (k: string) => (n.props[k] === undefined ? null : String(n.props[k])),
        closest: (selector: string) => {
          for (let at: Node | null = n; at; at = at.parent) if (matches(at, selector)) return el(at);
          return null;
        },
        contains: (other: Element & { node?: Node }) => {
          for (let at = other.node ?? null; at; at = at.parent) if (at === n) return true;
          return false;
        },
        node: n,
      } as unknown as Element);
    const placeOf = (over: Partial<DimLineBarProps>, testId: string) => {
      nodes.length = 0;
      build(
        DimLineBar(
          props({
            ...over,
            slots: {
              ...SLOTS,
              readout: <input data-testid="slot-slider" />,
              legend: <button type="button" data-testid="slot-legend-line" />,
              ruler: <button type="button" data-testid="slot-run" />,
            },
          }),
        ),
        null,
      );
      const row = nodes.find((n) => n.props["data-testid"] === "dim-line-row");
      const active = nodes.find((n) => n.props["data-testid"] === testId);
      expect(active, testId).toBeDefined();
      return focusPlace(el(row!)!, el(active!));
    };
    expect(placeOf({ fold: "readout" }, "slot-slider")).toBe("readout");
    expect(placeOf({ compact: true, fold: "more" }, "slot-slider")).toBe("readout");
    expect(placeOf({ fold: "key" }, "slot-legend-line")).toBe("legend");
    expect(placeOf({ compact: true, fold: "more" }, "slot-legend-line")).toBe("legend");
    expect(placeOf({}, "stop-earth")).toBe("stop");
    expect(placeOf({ fold: "light" }, "slot-run")).toBe("strip");
    expect(placeOf({}, "tour-restart")).toBe("piece");
    expect(placeOf({}, "dim-line-readout")).toBe("toggle-readout");
    expect(placeOf({}, "dim-line-key")).toBe("toggle-key");
    expect(placeOf({ compact: true }, "dim-line-more")).toBe("more");
    expect(focusPlace(el(nodes[0])!, null)).toBe("other");
  });

  it("the measuring's wiring: it observes the row and the wrapper, measures at each report, and stops", () => {
    const observed: unknown[] = [];
    let report: () => void = () => {};
    let disconnected = 0;
    class FakeObserver {
      constructor(callback: () => void) {
        report = callback;
      }
      observe(target: unknown) {
        observed.push(target);
      }
      disconnect() {
        disconnected += 1;
      }
    }
    const row = {} as Element;
    const wrapper = {} as Element;
    const commits: { room: number; need: number }[] = [];
    let need = 990;
    const stop = attachLineFit({
      row,
      wrapper,
      ResizeObserver: FakeObserver,
      read: () => ({ room: 1000, need }),
      commit: (fit) => commits.push(fit),
    });
    expect(observed).toEqual([row, wrapper]);
    report();
    need = 1086;
    report();
    expect(commits).toEqual([
      { room: 1000, need: 990 },
      { room: 1000, need: 1086 },
    ]);
    stop();
    expect(disconnected).toBe(1);
  });

  it("the measuring copy: hidden, inert, no ids, names or test ids, laid out as the full line, removed even on a throw", () => {
    const row = fakeRow();
    FakeNode.created = [];
    FakeNode.throwOnMeasure = false;
    const width = fullLineWidth(row as unknown as HTMLElement, false);
    expect(width).toBe(321);
    const copy = FakeNode.created[0];
    expect(copy.attrs["aria-hidden"]).toBe("true");
    expect(copy.inert).toBe(true);
    expect(copy.style.visibility).toBe("hidden");
    expect(copy.style.position).toBe("absolute");
    expect(row.children.includes(copy)).toBe(false);
    // Each clone and everything in it: no id, name or test id; laid out as on the full line.
    const all = copy.descendants;
    expect(all.length).toBeGreaterThan(0);
    for (const node of all) {
      expect(node.attrs.id).toBeUndefined();
      expect(node.attrs.name).toBeUndefined();
      expect(node.attrs["data-testid"]).toBeUndefined();
      expect(node.style.flex).toBe("none");
      // The compact line's 44 px width is not the mouse's full line.
      expect(node.classes.has("min-w-11")).toBe(false);
    }
    // A piece hidden for what the line holds is not measured; a full-only one is; a fold is not.
    expect(copy.children.map((c) => c.attrs["data-label"])).toEqual(["stops", "light", "key"]);
    // A throw while measuring still takes the copy out of the row.
    const broken = fakeRow();
    FakeNode.throwOnMeasure = true;
    try {
      expect(() => fullLineWidth(broken as unknown as HTMLElement, false)).toThrow();
    } finally {
      FakeNode.throwOnMeasure = false;
    }
    expect(broken.children.length).toBe(2);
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
