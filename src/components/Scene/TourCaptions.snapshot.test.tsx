import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// Every server snapshot TourCaptions gives React must be the same value each time it is asked
// (React compares them with ===, and warns "getServerSnapshot should be cached" otherwise: NaN,
// which is never === itself, did that).
const uncached: string[] = [];
vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    default: actual,
    useSyncExternalStore<T>(subscribe: (cb: () => void) => () => void, get: () => T, getServer?: () => T) {
      if (getServer) {
        const a = getServer();
        const b = getServer();
        if (a !== b) uncached.push(String(a));
      }
      return actual.useSyncExternalStore(subscribe, get, getServer);
    },
  };
});

describe("TourCaptions on the server", () => {
  it("gives React server snapshots that are the same each time (no NaN)", async () => {
    const { TourCaptions } = await import("./TourCaptions");
    const { createSceneStore } = await import("@/lib/scene/sceneState");
    const store = createSceneStore();
    const state = { phase: "playing", beatIndex: 1, beat: { id: "pullback", durationSec: 12 }, beatElapsedSec: 0, stepSeq: 1 };
    const controller = { getState: () => state, subscribe: () => () => {} };
    // @ts-expect-error: a fake controller with only what TourCaptions reads
    renderToStaticMarkup(<TourCaptions controller={controller} store={store} forcePhone={false} />);
    expect(uncached).toEqual([]);
  });
});
