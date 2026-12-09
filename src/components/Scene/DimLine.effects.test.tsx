import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * What only runs in the component, read with no DOM library: React's layout effects are recorded
 * (their function's name and dependencies) instead of run, and external stores read their client
 * snapshot. So a test can see that the measuring re-runs when what the line holds changes, and
 * that a coarse pointer reaches the line.
 */
const effects: { name: string; deps: readonly unknown[] | undefined }[] = [];
vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useLayoutEffect: (fn: () => void, deps?: readonly unknown[]) => {
      effects.push({ name: fn.name, deps });
    },
    useSyncExternalStore: <T,>(_subscribe: unknown, getSnapshot: () => T) => getSnapshot(),
  };
});

const { renderToStaticMarkup } = await import("react-dom/server");
const { DimLine } = await import("@/components/Scene/DimLine");

function stubPointer(coarse: boolean) {
  vi.stubGlobal("window", {
    matchMedia: (query: string) => ({
      matches: query === "(pointer: coarse)" ? coarse : false,
      addEventListener() {},
      removeEventListener() {},
    }),
    requestAnimationFrame: () => 0,
    cancelAnimationFrame() {},
  });
}

function render(phone: boolean): { markup: string; measureDeps: readonly unknown[] | undefined } {
  effects.length = 0;
  const markup = renderToStaticMarkup(<DimLine phone={phone} />);
  const measure = effects.filter((e) => e.name === "measureLineFit");
  expect(measure, "the measuring effect").toHaveLength(1);
  return { markup, measureDeps: measure[0].deps };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("DimLine's measuring and pointer, in the component", () => {
  it("the measuring runs again whenever what the line holds changes (its dependencies follow the content)", () => {
    stubPointer(false);
    const mouse = render(false);
    const phone = render(true);
    expect(mouse.measureDeps).toBeDefined();
    expect(mouse.measureDeps!.length).toBeGreaterThan(0);
    // A different content (here the touch layout) gives different dependencies: a new measure.
    expect(phone.measureDeps).not.toEqual(mouse.measureDeps);
    // The same content, the same dependencies: no measuring for nothing.
    expect(render(false).measureDeps).toEqual(mouse.measureDeps);
  });

  it("a coarse pointer at any width gives the full line 44 px tap areas; a mouse keeps its own", () => {
    stubPointer(true);
    const coarse = render(false).markup;
    expect(coarse).toContain('data-layout="full"');
    const restart = (markup: string) => markup.match(/<button[^>]*data-testid="tour-restart"[^>]*>/)?.[0] ?? "";
    expect(restart(coarse)).toContain("min-h-11 min-w-11");
    // And the folds' controls under it (the slider, Closest today).
    expect(coarse).toContain("[&amp;_input[type=range]]:h-11");
    stubPointer(false);
    const mouse = render(false).markup;
    expect(restart(mouse)).toContain("min-h-9");
    expect(restart(mouse)).not.toContain("min-h-11");
  });
});
