import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * What only runs in the component, read with no DOM library. React's layout effects are recorded
 * (their function, its name and dependencies) instead of run, and a test commits them as React
 * would: each one with no dependencies after every render, the others when a dependency changed.
 * Refs live from one render to the next (a mount, then re-renders); a test may set the value a
 * state shows and records every set (and whether it came inside `flushSync`). External stores read
 * their client snapshot. The measuring then runs against a small fake DOM.
 */
const rt = vi.hoisted(() => ({
  effects: [] as { name: string; fn: () => void | (() => void); deps: readonly unknown[] | undefined }[],
  refs: [] as { init: unknown; ref: { current: unknown } }[],
  refIndex: 0,
  keepRefs: false,
  stateIndex: 0,
  /** The value a state shows, by its place in the render (DimLine's own come first). */
  shown: new Map<number, unknown>(),
  sets: [] as { index: number; value: unknown; inFlush: boolean }[],
  flushDepth: 0,
}));

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useLayoutEffect: (fn: () => void | (() => void), deps?: readonly unknown[]) => {
      rt.effects.push({ name: fn.name, fn, deps });
    },
    useSyncExternalStore: <T,>(_subscribe: unknown, getSnapshot: () => T) => getSnapshot(),
    useRef: <T,>(init: T) => {
      const index = rt.refIndex++;
      if (rt.keepRefs && rt.refs[index]) return rt.refs[index].ref;
      const ref = actual.useRef(init);
      rt.refs[index] = { init, ref };
      return ref;
    },
    useState: <T,>(init: T | (() => T)) => {
      const index = rt.stateIndex++;
      const [value] = actual.useState(init);
      const shown = rt.shown.has(index) ? (rt.shown.get(index) as T) : value;
      return [shown, (next: unknown) => rt.sets.push({ index, value: next, inFlush: rt.flushDepth > 0 })];
    },
  };
});

vi.mock("react-dom", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-dom")>();
  return {
    ...actual,
    flushSync: (fn: () => void) => {
      rt.flushDepth += 1;
      try {
        fn();
      } finally {
        rt.flushDepth -= 1;
      }
    },
  };
});

const { renderToStaticMarkup } = await import("react-dom/server");
const { DimLine } = await import("@/components/Scene/DimLine");
const { sceneStore } = await import("@/lib/scene/sceneState");
const { tourController } = await import("@/lib/scene/tourController");
const { createCameraTrack } = await import("@/lib/scene/track");
const { toTrackInput } = await import("@/lib/scene/trackAdapter");
const { mapNeosToSpace } = await import("@/lib/scene/space");
const { FAR_DAY } = await import("@/lib/scene/space.fixtures");

/** DimLine's own states and refs, by their place in its render (checked against the markup). */
const FOLD_STATE = 0;
const FIT_STATE = 2;
const ROW_REF = 0;

function stubWindow(coarse: boolean) {
  vi.stubGlobal("window", {
    matchMedia: (query: string) => ({
      matches: query === "(pointer: coarse)" ? coarse : false,
      addEventListener() {},
      removeEventListener() {},
    }),
    requestAnimationFrame: () => 0,
    cancelAnimationFrame() {},
    getComputedStyle: () => ({ position: "static", paddingLeft: "12px", paddingRight: "12px" }),
  });
}

interface Rendered {
  readonly markup: string;
  readonly measure: (typeof rt.effects)[number];
  readonly keep: (typeof rt.effects)[number];
  readonly measureDeps: readonly unknown[] | undefined;
}

/** One render of `DimLine`: a mount, or (`again`) a re-render keeping its refs. */
function render(
  phone: boolean,
  { again = false, fold, fit }: { again?: boolean; fold?: string | null; fit?: { room: number; need: number } } = {},
): Rendered {
  rt.effects.length = 0;
  rt.refIndex = 0;
  rt.stateIndex = 0;
  rt.keepRefs = again;
  if (!again) rt.refs.length = 0;
  rt.shown.clear();
  if (fold !== undefined) rt.shown.set(FOLD_STATE, fold);
  if (fit !== undefined) rt.shown.set(FIT_STATE, fit);
  const markup = renderToStaticMarkup(<DimLine phone={phone} />);
  rt.shown.clear();
  const measure = rt.effects.filter((e) => e.name === "measureLineFit");
  const keep = rt.effects.filter((e) => e.name === "keepLineFitLive");
  expect(measure, "the measuring effect").toHaveLength(1);
  expect(keep, "the effect that keeps the measuring's view current").toHaveLength(1);
  expect(keep[0].deps, "it runs after every render").toBeUndefined();
  return { markup, measure: measure[0], keep: keep[0], measureDeps: measure[0].deps };
}

/** Just enough of the DOM for the line's measuring. */
class El {
  attrs: Record<string, string>;
  children: El[] = [];
  parent: El | null = null;
  classes: Set<string>;
  style: Record<string, string> = {};
  hidden = false;
  inert = false;
  clientWidth = 0;
  constructor(attrs: Record<string, string> = {}, classes: string[] = [], kids: El[] = []) {
    this.attrs = { ...attrs };
    this.classes = new Set(classes);
    for (const k of kids) this.append(k);
  }
  getAttribute(k: string) {
    return k in this.attrs ? this.attrs[k] : null;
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
  get classList() {
    return { remove: (c: string) => this.classes.delete(c) };
  }
  cloneNode(): El {
    const copy = new El(this.attrs, [...this.classes], this.children.map((c) => c.cloneNode()));
    copy.hidden = this.hidden;
    return copy;
  }
  get descendants(): El[] {
    return this.children.flatMap((c) => [c, ...c.descendants]);
  }
  querySelectorAll() {
    return this.descendants;
  }
  /** Attribute selectors only: `[name]` or `[name="value"]`. */
  matches(selector: string): boolean {
    const m = selector.match(/^\[([\w-]+)(?:="([^"]*)")?\]$/);
    if (!m) throw new Error(`selector ${selector}`);
    return m[1] in this.attrs && (m[2] === undefined || this.attrs[m[1]] === m[2]);
  }
  querySelector(selector: string): El | null {
    return this.descendants.find((d) => d.matches(selector)) ?? null;
  }
  closest(selector: string): El | null {
    for (let at: El | null = this; at; at = at.parent) if (at.matches(selector)) return at;
    return null;
  }
  contains(other: unknown): boolean {
    for (let at = other instanceof El ? other : null; at; at = at.parent) if (at === this) return true;
    return false;
  }
  append(child: El) {
    child.parent = this;
    this.children.push(child);
  }
  remove() {
    if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this);
    this.parent = null;
  }
  /** Each control 30 px, or 44 px while it keeps its 44 px tap area (`min-w-11`). */
  getBoundingClientRect() {
    const leaves = this.descendants.filter((d) => d.children.length === 0);
    return { width: leaves.reduce((w, d) => w + (d.classes.has("min-w-11") ? 44 : 30), 0) };
  }
  focus() {
    (globalThis.document as unknown as { activeElement: unknown }).activeElement = this;
  }
}

/** A line like the real one: three stops, five pieces, the readout's slider, More. 240 px full, 352 px with 44 px tap areas. */
function fakeLine() {
  const stops = new El({ "data-testid": "track-stops" }, [], ["earth", "moon", "today"].map((id) => new El({ "data-testid": `stop-${id}` }, ["min-w-11"])));
  const restart = new El({ "data-testid": "tour-restart" }, ["min-w-11"]);
  const pieces = new El({ "data-dim-line-pieces": "" }, [], [...[1, 2, 3, 4].map(() => new El({}, ["min-w-11"])), restart]);
  const slider = new El({ "data-testid": "track-slider" });
  const more = new El({ "data-testid": "dim-line-more" });
  const row = new El({ "data-testid": "dim-line-row" }, [], [stops, more, new El({ "data-numbers-part": "readout" }, [], [slider]), pieces]);
  const wrapper = new El({ "data-dim-line": "" }, [], [row]);
  return { wrapper, row, slider, restart, stop: stops.children[0], more };
}

/**
 * The line in a page: the fake DOM in place, the row in DimLine's ref, a fake observer. `commit`
 * runs a render's layout effects as React would; `report` is the observer's report.
 */
function page(active: (line: ReturnType<typeof fakeLine>) => El) {
  const line = fakeLine();
  line.wrapper.clientWidth = 1024;
  vi.stubGlobal("HTMLElement", El);
  vi.stubGlobal("document", { createElement: () => new El(), activeElement: active(line) });
  let report = () => {};
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        report = callback;
      }
      observe() {}
      disconnect() {}
    },
  );
  let last: Rendered | null = null;
  let cleanup: void | (() => void);
  return {
    line,
    report: () => report(),
    /** Returns whether the measuring was attached (again): a new observer, which reports at once. */
    commit(r: Rendered): boolean {
      expect(rt.refs[ROW_REF].init, "DimLine's first ref is its row's").toBeNull();
      rt.refs[ROW_REF].ref.current = line.row;
      r.keep.fn();
      const changed =
        !last || r.measureDeps === undefined || r.measureDeps.some((d, i) => !Object.is(d, last!.measureDeps![i]));
      if (changed) {
        if (typeof cleanup === "function") cleanup();
        cleanup = r.measure.fn();
      }
      last = r;
      return changed;
    },
  };
}

/** What the measuring set: the fit (its room and need) and the fold, each inside flushSync or not. */
function sets() {
  return rt.sets.map((s) => {
    if (s.index === FOLD_STATE) return `fold ${String(s.value)}${s.inFlush ? " (in the commit)" : ""}`;
    if (s.index === FIT_STATE) {
      const fit = typeof s.value === "function" ? s.value({ room: -1, need: -1 }) : s.value;
      return `fit ${fit.room}/${fit.need}${s.inFlush ? " (in the commit)" : ""}`;
    }
    return `state ${s.index}`;
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  rt.sets.length = 0;
  rt.keepRefs = false;
  tourController.restart();
  sceneStore.setTrack(null);
});

describe("DimLine's measuring and pointer, in the component", () => {
  it("the measuring runs again whenever what the line holds changes (its dependencies follow the content)", () => {
    stubWindow(false);
    const mouse = render(false);
    expect(mouse.measureDeps).toBeDefined();
    expect(mouse.measureDeps!.length).toBeGreaterThan(0);
    // The same pointer, other content (the day's stops): a new measure.
    sceneStore.setTrack(createCameraTrack(toTrackInput(mapNeosToSpace(FAR_DAY), 1.6)));
    const withStops = render(false);
    expect(withStops.measureDeps).not.toEqual(mouse.measureDeps);
    // A different pointer (the touch layout): a new measure too.
    expect(render(true).measureDeps).not.toEqual(withStops.measureDeps);
    // The same content, the same dependencies: no measuring for nothing.
    expect(render(false).measureDeps).toEqual(withStops.measureDeps);
  });

  it("a coarse pointer at any width gives the full line 44 px tap areas; a mouse keeps its own", () => {
    stubWindow(true);
    const coarse = render(false).markup;
    expect(coarse).toContain('data-layout="full"');
    const restart = (markup: string) => markup.match(/<button[^>]*data-testid="tour-restart"[^>]*>/)?.[0] ?? "";
    expect(restart(coarse)).toContain("min-h-11 min-w-11");
    // And the folds' controls under it (the slider, Closest today).
    expect(coarse).toContain("[&amp;_input[type=range]]:h-11");
    stubWindow(false);
    const mouse = render(false).markup;
    expect(restart(mouse)).toContain("min-h-9");
    expect(restart(mouse)).not.toContain("min-h-11");
  });

  it("wired: the slider held in Distance from Earth, the line folds at the second report: More opens around it, in flushSync's commit", () => {
    stubWindow(false);
    const p = page((line) => line.slider);
    const r = render(false, { fold: "readout" });
    expect(r.markup, "the fold shown is the one the test set").toContain('data-testid="dim-line-readout-fold"');
    p.commit(r);
    // The first report: the full line fits (240 px in 1000). It finds the layout.
    p.report();
    // The window narrows: 176 px of room.
    p.line.wrapper.clientWidth = 200;
    p.report();
    expect(sets()).toEqual(["fit 1000/240 (in the commit)", "fit 176/240 (in the commit)", "fold more (in the commit)"]);
  });

  it("wired: the fold read at the commit is the one last drawn (the light strip, opened after the measuring was attached, stays open)", () => {
    stubWindow(false);
    const p = page((line) => line.stop);
    p.commit(render(false, { fold: null }));
    p.report();
    // The light strip opened: a re-render; the measuring is not attached again (nothing it
    // depends on changed), so it reads the fold through what the component keeps current.
    p.commit(render(false, { again: true, fold: "light" }));
    p.line.wrapper.clientWidth = 200;
    p.report();
    expect(sets()).toEqual(["fit 1000/240 (in the commit)", "fit 176/240 (in the commit)", "fold light (in the commit)"]);
  });

  it("wired: under a coarse pointer the full line's width is measured with its 44 px tap areas; with a mouse, without", () => {
    stubWindow(true);
    const coarse = page((line) => line.slider);
    coarse.commit(render(false));
    coarse.report();
    expect(sets()).toEqual(["fit 1000/352 (in the commit)"]);
    rt.sets.length = 0;
    stubWindow(false);
    const mouse = page((line) => line.slider);
    mouse.commit(render(false));
    mouse.report();
    expect(sets()).toEqual(["fit 1000/240 (in the commit)"]);
  });

  it("wired: after Skip, while the tour's end settles and at the first report after, the line finds its layout and opens nothing; then a crossing is the visitor's", () => {
    stubWindow(false);
    tourController.skip();
    expect(tourController.getState().layoutSettling).toBe(true);
    // Focus on Start the tour again, as after Skip.
    const p = page((line) => line.restart);
    p.commit(render(false));
    p.report();
    p.line.wrapper.clientWidth = 200;
    p.report();
    expect(sets(), "while settling, a measurement only finds the layout: is `measured` kept false while settling?").toEqual(["fit 1000/240 (in the commit)", "fit 176/240 (in the commit)"]);
    // Settled: the measuring is attached again, so it measures at once, even with what the line
    // holds unchanged (no day's stops here, no distance control). The full line, as drawn, no
    // longer fits: it opens nothing.
    tourController.layoutSettled();
    expect(p.commit(render(false, { again: true })), "measured again once settled: is `settling` in the measuring effect's dependencies?").toBe(true);
    p.report();
    expect(sets(), "the first measurement after settling only finds the layout: was `measured` set while settling?").toEqual(["fit 1000/240 (in the commit)", "fit 176/240 (in the commit)", "fit 176/240 (in the commit)"]);
    // Drawn compact, the window widens: the visitor's crossing, the line full again.
    p.commit(render(false, { again: true, fit: { room: 176, need: 240 } }));
    p.line.wrapper.clientWidth = 1024;
    p.report();
    expect(sets().slice(3), "once settled and measured, a crossing is the visitor's again: does `live.settling` follow the tour back to false?").toEqual(["fit 1000/240 (in the commit)", "fold null (in the commit)"]);
  });
});
