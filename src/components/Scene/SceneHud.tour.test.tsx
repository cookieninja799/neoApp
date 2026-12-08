import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defaultDistanceMode } from "@/lib/scene/compressedFit";
import { readModeChoice } from "@/lib/scene/distanceMode";
import { browserSessionStorage } from "@/lib/scene/opening";
import { sceneStore } from "@/lib/scene/sceneState";
import { tourController } from "@/lib/scene/tourController";
import {
  IDLE_LAYOUT_TWEEN,
  advanceLayoutTween,
  retargetLayoutTween,
} from "@/components/Scene/TourHud";
import SceneHud from "@/components/Scene/SceneHud";

// On the server render the Scene state has no track, so the real control draws nothing either
// way. A marker in its place shows whether SceneHud mounts it; mounting is what sets the layout.
vi.mock("@/components/Scene/DistanceModeControl", () => ({
  DistanceModeControl: () => <div data-testid="distance-mode-control-mounted" />,
}));

const MOUNTED = 'data-testid="distance-mode-control-mounted"';

afterEach(() => {
  tourController.restart();
  sceneStore.setDistanceMode(0);
});

describe("Skip on the real HUD tree: the Distances control waits for the layout (B3 standards, spec 2 B4)", () => {
  it("is mounted in free exploration once the layout has settled (the marker works)", () => {
    tourController.skip();
    tourController.layoutSettled();
    expect(renderToStaticMarkup(<SceneHud escapeEnabled />)).toContain(MOUNTED);
  });

  it("desktop Skip from compressed beat 3: not mounted on the first ended render, nor while the layout tweens; it then opens on the value reached", () => {
    sceneStore.setDistanceMode(1); // beat 3 on the far desktop day is compressed
    tourController.stepForward();
    tourController.stepForward();
    expect(renderToStaticMarkup(<SceneHud escapeEnabled />)).toBe("");

    tourController.skip();
    // The very first render that says `ended`: master's HUD is back, the control is not.
    const first = renderToStaticMarkup(<SceneHud escapeEnabled />);
    expect(first).toContain('data-testid="scene-hud"');
    expect(first).not.toContain(MOUNTED);

    // The layout tween (TourHud's frame loop), sampled every 100 ms: no jump, no control.
    const exitMode = 0; // desktop, nothing chosen this session
    let tween = retargetLayoutTween(IDLE_LAYOUT_TWEEN, { targetMode: exitMode, delaySec: 0, active: true });
    let previous = sceneStore.getState().distanceMode;
    let frames = 0;
    while (tween.targetMode !== null) {
      const next = advanceLayoutTween(tween, sceneStore.getState().distanceMode, 0.1, false);
      tween = next.tween;
      sceneStore.setDistanceMode(next.mode);
      expect(Math.abs(next.mode - previous)).toBeLessThanOrEqual(0.1 / 0.9 + 1e-9);
      previous = next.mode;
      frames += 1;
      expect(renderToStaticMarkup(<SceneHud escapeEnabled />)).not.toContain(MOUNTED);
    }
    expect(frames).toBeGreaterThan(5);
    tourController.layoutSettled();

    expect(renderToStaticMarkup(<SceneHud escapeEnabled />)).toContain(MOUNTED);
    // The control's mount sets the layout to its opening value: the one the tween reached.
    const opensOn =
      readModeChoice(browserSessionStorage()) ??
      defaultDistanceMode({ phone: false, reducedMotion: false });
    expect(opensOn).toBe(sceneStore.getState().distanceMode);
  });

  it("beat 5's own end settles the same way", () => {
    for (let i = 0; i < 4; i += 1) tourController.stepForward();
    tourController.tick(60);
    expect(tourController.getState().phase).toBe("ended");
    expect(renderToStaticMarkup(<SceneHud escapeEnabled />)).not.toContain(MOUNTED);
    tourController.layoutSettled();
    expect(renderToStaticMarkup(<SceneHud escapeEnabled />)).toContain(MOUNTED);
  });
});
